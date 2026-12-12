import { NextResponse } from "next/server";
import { z } from "zod";
import { getCurrentCustomer } from "@backend/lib/customer-auth";
import { createOrderAndStartPayment } from "@backend/lib/payments";
import { isXentriPayConfigured } from "@backend/lib/xentripay";

const orderSchema = z.object({
  id: z.string().min(3),
  method: z.enum(["pickup", "delivery"]),
  contactName: z.string().min(2),
  contactPhone: z.string().min(6),
  contactEmail: z.string().email(),
  contactNotes: z.string().optional().default(""),
  paymentMethod: z.enum(["momo", "cc"]),
  office: z.record(z.string(), z.unknown()).nullable().optional(),
  address: z.record(z.string(), z.unknown()).nullable().optional(),
  subtotal: z.number().int().nonnegative(),
  shipping: z.number().int().nonnegative(),
  total: z.number().int().nonnegative(),
  items: z
    .array(
      z.object({
        product: z.object({
          id: z.string(),
          name: z.string(),
          slug: z.string(),
          image: z.string(),
          price: z.number().int(),
        }),
        quantity: z.number().int().positive(),
      }),
    )
    .min(1),
});

export async function POST(request: Request) {
  try {
    if (!isXentriPayConfigured()) {
      return NextResponse.json(
        {
          error:
            "XentriPay is not configured. Set XENTRIPAY_API_KEY in the server environment.",
        },
        { status: 503 },
      );
    }

    const body = await request.json();
    const parsed = orderSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid order payload." }, { status: 400 });
    }

    const customer = await getCurrentCustomer();
    const result = await createOrderAndStartPayment({
      ...parsed.data,
      customerId: customer?.id ?? null,
    });
    const order = result.order;

    return NextResponse.json({
      ok: true,
      id: order.id,
      paymentMethod: order.paymentMethod,
      paymentStatus: order.paymentStatus,
      checkoutUrl: result.checkoutUrl,
      gatewayUrl: result.gatewayUrl,
      redirectTo: result.redirectTo,
      fallbackHosted: "fallbackHosted" in result ? result.fallbackHosted : false,
      message:
        order.paymentMethod === "momo"
          ? "Approve the MoMo prompt on your phone. Dial *182*7*1# if you need to open pending payments."
          : "Continue on the secure card payment page to finish checkout.",
    });
  } catch (error) {
    console.error("[orders]", error);
    const message =
      error instanceof Error ? error.message : "Could not start payment.";
    const isAuth =
      /xentripay.*auth|api key|allowlist|unauthorized/i.test(message);
    const isValidation =
      /valid rwanda|valid email|order total|missing order/i.test(message);
    return NextResponse.json(
      { error: message },
      { status: isValidation ? 400 : isAuth ? 502 : 500 },
    );
  }
}
