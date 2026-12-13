import { NextResponse } from "next/server";
import { prisma } from "@backend/lib/db";
import { syncOrderPaymentStatus } from "@backend/lib/payments";
import { isXentriPayConfigured } from "@backend/lib/xentripay";

function digits(value: string) {
  return value.replace(/\D/g, "");
}

function phonesMatch(orderPhone: string, provided: string) {
  const a = digits(orderPhone);
  const b = digits(provided);
  if (!a || !b) return false;
  const aTail = a.slice(-9);
  const bTail = b.slice(-9);
  return aTail.length >= 9 && aTail === bTail;
}

function redactPlace(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const parts = [record.city, record.state, record.name]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const orderId = String(searchParams.get("order") || "").trim();
  const phone = String(searchParams.get("phone") || "").trim();

  if (!orderId) {
    return NextResponse.json({ error: "Enter your order number." }, { status: 400 });
  }
  if (!phone || digits(phone).length < 9) {
    return NextResponse.json(
      { error: "Enter the phone number used on the order." },
      { status: 400 },
    );
  }

  try {
    let order = await prisma.order.findUnique({
      where: { id: orderId },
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

    if (!order || !phonesMatch(order.contactPhone, phone)) {
      return NextResponse.json(
        { error: "No order found for that number and phone. Check and try again." },
        { status: 404 },
      );
    }

    if (isXentriPayConfigured() && order.paymentStatus !== "paid") {
      const synced = await syncOrderPaymentStatus(order.id);
      if (synced) {
        order = await prisma.order.findUniqueOrThrow({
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
      }
    }

    return NextResponse.json({
      id: order.id,
      method: order.method,
      status: order.status,
      paymentStatus: order.paymentStatus,
      paymentMethod: order.paymentMethod,
      subtotal: order.subtotal,
      shipping: order.shipping,
      total: order.total,
      paidAt: order.paidAt,
      createdAt: order.createdAt,
      updatedAt: order.updatedAt,
      message: order.paymentMessage,
      place: redactPlace(order.method === "pickup" ? order.officeJson : order.addressJson),
      items: order.items,
      checkedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[orders/track]", error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Could not track that order." },
      { status: 500 },
    );
  }
}
