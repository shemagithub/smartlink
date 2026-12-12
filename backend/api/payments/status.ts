import { NextResponse } from "next/server";
import { syncOrderPaymentStatus } from "@backend/lib/payments";
import { isXentriPayConfigured } from "@backend/lib/xentripay";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = searchParams.get("order");

  if (!orderId) {
    return NextResponse.json({ error: "Missing order id." }, { status: 400 });
  }

  try {
    if (!isXentriPayConfigured()) {
      return NextResponse.json({ error: "XentriPay is not configured." }, { status: 503 });
    }

    const order = await syncOrderPaymentStatus(orderId);
    if (!order) {
      return NextResponse.json({ error: "Order not found." }, { status: 404 });
    }

    return NextResponse.json({
      id: order.id,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      status: order.status,
      total: order.total,
      paidAt: order.paidAt,
      message: order.paymentMessage,
      checkoutUrl: order.paymentGatewayUrl,
    });
  } catch (error) {
    console.error("[payments/status]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not check payment status." },
      { status: 500 },
    );
  }
}
