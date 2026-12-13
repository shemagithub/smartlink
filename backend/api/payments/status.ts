import { NextResponse } from "next/server";
import { prisma } from "@backend/lib/db";
import { syncOrderPaymentStatus } from "@backend/lib/payments";
import { isXentriPayConfigured } from "@backend/lib/xentripay";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("order");

  if (!orderId) {
    return NextResponse.json({ error: "Missing order id." }, { status: 400 });
  }

  try {
    let order =
      (isXentriPayConfigured()
        ? await syncOrderPaymentStatus(orderId)
        : null) ||
      (await prisma.order.findUnique({
        where: { id: orderId },
      }));

    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    const withItems = await prisma.order.findUnique({
      where: { id: order.id },
      include: {
        items: {
          select: {
            id: true,
            productName: true,
            productSlug: true,
            productImage: true,
            unitPrice: true,
            quantity: true,
          },
        },
      },
    });

    if (!withItems) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    // Public poll endpoint: keep status/totals, redact sensitive contact PII.
    const phone = withItems.contactPhone || "";
    const email = withItems.contactEmail || "";
    return NextResponse.json({
      id: withItems.id,
      paymentStatus: withItems.paymentStatus,
      paymentMethod: withItems.paymentMethod,
      status: withItems.status,
      method: withItems.method,
      contactName: withItems.contactName,
      contactPhone: phone
        ? `${phone.slice(0, Math.min(4, phone.length))}***${phone.slice(-2)}`
        : null,
      contactEmail: email
        ? `${email.slice(0, 2)}***@${email.split("@")[1] || ""}`
        : null,
      subtotal: withItems.subtotal,
      shipping: withItems.shipping,
      total: withItems.total,
      paidAt: withItems.paidAt,
      createdAt: withItems.createdAt,
      message: withItems.paymentMessage,
      checkoutUrl: withItems.paymentGatewayUrl,
      office: withItems.officeJson,
      address: withItems.addressJson,
      items: withItems.items,
    });
  } catch (error) {
    console.error("[payments/status]", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error ? error.message : "Could not check payment status.",
      },
      { status: 500 },
    );
  }
}
