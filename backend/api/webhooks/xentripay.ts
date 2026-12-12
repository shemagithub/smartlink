import { createHmac, timingSafeEqual } from "crypto";
import { Prisma } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@backend/lib/db";
import { markOrderFromWebhook } from "@backend/lib/payments";

function verifySignature(rawBody: string, secret: string, receivedSignature: string | null) {
  if (!receivedSignature) return false;
  const expected = `sha256=${createHmac("sha256", secret).update(rawBody, "utf8").digest("hex")}`;
  const received = Buffer.from(receivedSignature, "utf8");
  const expectedBuf = Buffer.from(expected, "utf8");
  if (received.length !== expectedBuf.length) return false;
  return timingSafeEqual(received, expectedBuf);
}

function pickReference(data: Record<string, unknown>) {
  const keys = [
    "customerRef",
    "customerReference",
    "reference",
    "refid",
    "rid",
    "sessionId",
    "id",
  ];
  for (const key of keys) {
    const value = data[key];
    if (typeof value === "string" && value.trim()) return value.trim();
    if (typeof value === "number") return String(value);
  }
  return null;
}

export async function POST(request: Request) {
  const secret = process.env.XENTRIPAY_WEBHOOK_SECRET?.trim();
  const rawBody = await request.text();

  if (!secret) {
    console.error("[xentripay webhook] XENTRIPAY_WEBHOOK_SECRET is not set");
    return NextResponse.json({ error: "Webhook secret not configured." }, { status: 503 });
  }

  const signature = request.headers.get("x-xentripay-signature");
  if (!verifySignature(rawBody, secret, signature)) {
    return NextResponse.json({ error: "Invalid signature." }, { status: 401 });
  }

  let payload: {
    event?: string;
    data?: Record<string, unknown>;
    idempotencyKey?: string;
    timestamp?: string;
  };

  try {
    payload = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON." }, { status: 400 });
  }

  const event = String(
    payload.event || request.headers.get("x-xentripay-event") || "UNKNOWN",
  );
  const idempotencyKey =
    payload.idempotencyKey ||
    request.headers.get("x-xentripay-idempotency-key") ||
    `${event}:${createHmac("sha256", secret).update(rawBody).digest("hex").slice(0, 24)}`;

  const existing = await prisma.webhookEvent.findUnique({ where: { id: idempotencyKey } });
  if (existing) {
    return NextResponse.json({ received: true, duplicate: true });
  }

  const data = (payload.data || {}) as Record<string, unknown>;
  const reference = pickReference(data);
  const status = typeof data.status === "string" ? data.status : null;
  const amount = typeof data.amount === "number" ? data.amount : null;

  try {
    await markOrderFromWebhook({ event, reference, status, amount });
    await prisma.webhookEvent.create({
      data: {
        id: idempotencyKey,
        event,
        payload: payload as Prisma.InputJsonValue,
      },
    });
  } catch (error) {
    console.error("[xentripay webhook]", error);
    return NextResponse.json({ error: "Webhook processing failed." }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
