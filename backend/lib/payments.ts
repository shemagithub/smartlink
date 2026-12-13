import "server-only";

import { Prisma } from "@prisma/client";
import { prisma } from "@backend/lib/db";
import { resolveShippingAmount } from "@backend/lib/delivery";
import {
  sendOrderReceivedEmail,
  sendPaymentConfirmedEmail,
} from "@backend/lib/mail";
import { normalizeRwandaPhone } from "@backend/lib/phone";
import {
  createCheckoutSession,
  getCheckoutSessionStatus,
  getCollectionStatus,
  getSiteUrl,
  initiateCollection,
  mapGatewayStatus,
  payCheckoutSession,
  resolvePaymentRef,
  sanitizePaymentDetails,
  type XentriPaymentMethod,
} from "@backend/lib/xentripay";

async function loadOrderReceiptItems(orderId: string) {
  const rows = await prisma.orderItem.findMany({
    where: { orderId },
    select: { productName: true, productSlug: true, quantity: true, unitPrice: true },
  });
  return rows.map((item) => ({
    name: item.productName,
    quantity: item.quantity,
    unitPrice: item.unitPrice,
    note: item.productSlug ? `${item.productName} · SKU: ${item.productSlug}` : undefined,
  }));
}

async function notifyOrderEmails(
  order: {
    id: string;
    contactName: string;
    contactEmail: string | null;
    contactPhone?: string | null;
    method: string;
    paymentMethod?: string | null;
    paymentStatus: string;
    subtotal?: number;
    shipping?: number;
    total: number;
    paidAt?: Date | null;
    items?: Array<{
      productName: string;
      productSlug?: string;
      quantity: number;
      unitPrice: number;
    }>;
  },
  paid: boolean,
) {
  if (!order.contactEmail) return;
  try {
    const items = order.items?.length
      ? order.items.map((item) => ({
          name: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          note:
            "productSlug" in item && typeof item.productSlug === "string" && item.productSlug
              ? `SKU: ${item.productSlug}`
              : undefined,
        }))
      : await loadOrderReceiptItems(order.id);

    await sendOrderReceivedEmail({
      to: order.contactEmail,
      name: order.contactName,
      orderId: order.id,
      total: order.total,
      method: order.method,
      paymentStatus: order.paymentStatus,
      items,
    });

    if (paid) {
      await sendPaymentConfirmedEmail({
        to: order.contactEmail,
        name: order.contactName,
        phone: order.contactPhone || undefined,
        orderId: order.id,
        total: order.total,
        subtotal: order.subtotal ?? order.total,
        shipping: order.shipping ?? 0,
        method: order.method,
        paymentMethod: order.paymentMethod || "online",
        items,
        paidAt: order.paidAt || new Date(),
      });
    }
  } catch (error) {
    console.error("[payments] order email failed", error);
  }
}

async function notifyPaymentConfirmed(
  order: {
    id: string;
    contactName: string;
    contactEmail: string | null;
    contactPhone?: string | null;
    method: string;
    paymentMethod?: string | null;
    subtotal?: number;
    shipping?: number;
    total: number;
    paidAt?: Date | null;
  },
) {
  if (!order.contactEmail) return;
  try {
    const items = await loadOrderReceiptItems(order.id);
    await sendPaymentConfirmedEmail({
      to: order.contactEmail,
      name: order.contactName,
      phone: order.contactPhone || undefined,
      orderId: order.id,
      total: order.total,
      subtotal: order.subtotal ?? order.total,
      shipping: order.shipping ?? 0,
      method: order.method,
      paymentMethod: order.paymentMethod || "online",
      items,
      paidAt: order.paidAt || new Date(),
    });
  } catch (error) {
    console.error("[payments] payment confirmed email failed", error);
  }
}

export type CreatePaidOrderInput = {
  id: string;
  customerId?: string | null;
  method: "pickup" | "delivery";
  contactName: string;
  contactPhone: string;
  contactEmail: string;
  contactNotes?: string;
  office?: Record<string, unknown> | null;
  address?: Record<string, unknown> | null;
  subtotal: number;
  shipping: number;
  total: number;
  paymentMethod: XentriPaymentMethod;
  items: Array<{
    product: {
      id: string;
      name: string;
      slug: string;
      image: string;
      price: number;
    };
    quantity: number;
  }>;
};

export async function createOrderAndStartPayment(input: CreatePaidOrderInput) {
  const phone = normalizeRwandaPhone(input.contactPhone);
  const email = input.contactEmail.trim().toLowerCase();
  if (!email.includes("@")) {
    throw new Error("Enter a valid email address for payment receipts.");
  }

  const customerRef = input.id.trim();
  if (!customerRef) {
    throw new Error("Missing order reference.");
  }

  const subtotal = Math.round(input.subtotal);
  const addressDistrict =
    input.method === "delivery" && input.address && typeof input.address === "object"
      ? String((input.address as { state?: unknown }).state || "")
      : "";
  const shipping = await resolveShippingAmount({
    method: input.method,
    subtotal,
    district: addressDistrict,
  });
  const total = subtotal + shipping;
  if (!Number.isInteger(total) || total < 100) {
    throw new Error("Order total must be a whole number of at least 100 RWF.");
  }

  const slugs = input.items.map((item) => item.product.slug);
  const dbProducts = await prisma.product.findMany({
    where: { slug: { in: slugs } },
    select: { id: true, slug: true },
  });
  const idBySlug = Object.fromEntries(dbProducts.map((row) => [row.slug, row.id]));

  const siteUrl = getSiteUrl();
  const customerFinalUrl = `${siteUrl}/checkout/success?order=${encodeURIComponent(customerRef)}`;
  const gatewayRedirectUrl = `${siteUrl}/checkout/success?order=${encodeURIComponent(customerRef)}`;

  // Step 1 — create fixed-amount checkout session (live Checkout API).
  const session = await createCheckoutSession({
    amount: total,
    customerFinalUrl,
  });

  const order = await prisma.order.create({
    data: {
      id: customerRef,
      customerId: input.customerId || null,
      method: input.method,
      status: "pending",
      contactName: input.contactName.trim(),
      contactPhone: phone.cnumber,
      contactEmail: email,
      contactNotes: input.contactNotes?.trim() || null,
      officeJson: (input.office ?? undefined) as Prisma.InputJsonValue | undefined,
      addressJson: (input.address ?? undefined) as Prisma.InputJsonValue | undefined,
      subtotal,
      shipping,
      total,
      paymentProvider: "xentripay",
      paymentMethod: input.paymentMethod,
      paymentStatus: "awaiting_payment",
      paymentSessionId: session.id,
      paymentCustomerRef: customerRef,
      paymentGatewayUrl: session.checkoutUrl,
      paymentMessage: "Checkout session created. Waiting for payment.",
      items: {
        create: input.items.map((item) => ({
          productId: idBySlug[item.product.slug] ?? null,
          productName: item.product.name,
          productSlug: item.product.slug,
          productImage: item.product.image,
          unitPrice: item.product.price,
          quantity: item.quantity,
        })),
      },
    },
  });

  const details = sanitizePaymentDetails(`Order ${customerRef}`);

  try {
    // Step 2 — pay checkout session (PDF §6.2).
    const payment = await payCheckoutSession(session.id, {
      customerRef,
      email,
      cname: input.contactName.trim(),
      cnumber: phone.cnumber,
      msisdn: phone.msisdn,
      details,
      pmethod: input.paymentMethod,
      gatewayRedirectUrl,
      chargesIncluded: true,
    });

    let refid = payment.refid || payment.rid || null;
    if (!refid) {
      const resolved = await resolvePaymentRef(customerRef);
      refid = resolved.refid;
    }

    const paymentStatus = mapGatewayStatus(payment.status);
    const gatewayUrl =
      input.paymentMethod === "cc"
        ? payment.gatewayUrl || session.checkoutUrl || null
        : payment.gatewayUrl || null;

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus,
        paymentRefid: refid,
        paymentAuthKey: payment.authkey || null,
        paymentGatewayUrl: gatewayUrl || session.checkoutUrl || null,
        paymentMessage:
          payment.reply ||
          (input.paymentMethod === "momo"
            ? "Approve the MoMo prompt on your phone (dial *182*7*1# if needed)."
            : payment.status || "Continue on the secure card page."),
        status: paymentStatus === "paid" ? "confirmed" : "pending",
        paidAt: paymentStatus === "paid" ? new Date() : null,
      },
      include: { items: true },
    });

    void notifyOrderEmails(updated, paymentStatus === "paid");

    return {
      order: updated,
      session,
      payment,
      checkoutUrl: session.checkoutUrl || null,
      gatewayUrl,
      redirectTo: payment.redirectTo || null,
    };
  } catch (checkoutError) {
    // Fallback: direct collection initiate (PDF §3.1).
    try {
      const collection = await initiateCollection({
        email,
        cname: input.contactName.trim(),
        amount: total,
        cnumber: phone.cnumber,
        msisdn: phone.msisdn,
        pmethod: input.paymentMethod,
        customerRef,
        chargesIncluded: true,
        redirecturl: gatewayRedirectUrl,
        returl: customerFinalUrl,
        details,
      });

      const paymentStatus = mapGatewayStatus(
        collection.success === 1 || collection.retcode === 0 ? "PENDING" : "FAILED",
      );
      const gatewayUrl =
        input.paymentMethod === "cc" ? collection.url || session.checkoutUrl || null : null;

      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus,
          paymentRefid: collection.refid || null,
          paymentAuthKey: collection.authkey || null,
          paymentGatewayUrl: gatewayUrl || session.checkoutUrl || null,
          paymentMessage:
            collection.reply ||
            (input.paymentMethod === "momo"
              ? "Approve the MoMo prompt on your phone (dial *182*7*1# if needed)."
              : "Continue on the secure card page."),
          status: "pending",
          paidAt: null,
        },
        include: { items: true },
      });

      void notifyOrderEmails(updated, false);

      return {
        order: updated,
        session,
        payment: collection,
        checkoutUrl: session.checkoutUrl || null,
        gatewayUrl,
        redirectTo: null,
        fallbackCollection: true as const,
      };
    } catch (collectionError) {
      const message =
        collectionError instanceof Error
          ? collectionError.message
          : checkoutError instanceof Error
            ? checkoutError.message
            : "Payment initiation failed.";

      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: "awaiting_payment",
          paymentGatewayUrl: session.checkoutUrl || null,
          paymentMessage: `${message}. You can retry checkout or use the hosted payment page.`,
        },
      });

      const fallbackOrder = await prisma.order.findUniqueOrThrow({
        where: { id: order.id },
        include: { items: true },
      });
      void notifyOrderEmails(fallbackOrder, false);

      if (session.checkoutUrl) {
        return {
          order: fallbackOrder,
          session,
          payment: null,
          checkoutUrl: session.checkoutUrl,
          gatewayUrl: session.checkoutUrl,
          redirectTo: null,
          fallbackHosted: true as const,
          error: message,
        };
      }

      throw new Error(message);
    }
  }
}

export async function syncOrderPaymentStatus(orderId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId } });
  if (!order) return null;
  if (order.paymentStatus === "paid") return order;

  const references = Array.from(
    new Set(
      [order.paymentCustomerRef, order.paymentRefid, order.id, order.paymentSessionId].filter(
        (value): value is string => Boolean(value),
      ),
    ),
  );

  let mapped: "paid" | "failed" | "awaiting_payment" | null = null;
  let rawStatus = "";
  let resolvedRefid = order.paymentRefid;

  for (const reference of references) {
    try {
      // Docs: GET /api/collections/status/{customerRef|refid}
      const collection = await getCollectionStatus(reference);
      rawStatus = collection.status;
      mapped = mapGatewayStatus(collection.status);
      resolvedRefid = collection.rid || collection.refid || resolvedRefid;
      if (mapped === "paid" || mapped === "failed") break;
    } catch {
      // try next reference
    }

    try {
      // Docs: GET /api/checkout/sessions/status/{refid}
      const sessionStatus = await getCheckoutSessionStatus(reference);
      rawStatus = sessionStatus.status;
      mapped = mapGatewayStatus(sessionStatus.status);
      if (!resolvedRefid && sessionStatus.refid) resolvedRefid = sessionStatus.refid;
      if (mapped === "paid" || mapped === "failed") break;
    } catch {
      // ignore and continue
    }
  }

  if (!mapped && !resolvedRefid && order.paymentCustomerRef) {
    const resolved = await resolvePaymentRef(order.paymentCustomerRef);
    if (resolved.refid) resolvedRefid = resolved.refid;
    if (resolved.status) {
      mapped = mapGatewayStatus(resolved.status);
      rawStatus = resolved.status;
    }
  }

  if (!mapped) return order;

  const wasUnpaid = order.paymentStatus !== "paid";
  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      paymentStatus: mapped,
      paymentRefid: resolvedRefid || order.paymentRefid,
      paymentMessage: rawStatus || order.paymentMessage,
      status: mapped === "paid" && order.status === "pending" ? "confirmed" : order.status,
      paidAt: mapped === "paid" ? order.paidAt || new Date() : order.paidAt,
    },
  });

  if (wasUnpaid && mapped === "paid") {
    void notifyPaymentConfirmed(updated);
  }

  return updated;
}

export async function markOrderFromWebhook(input: {
  event: string;
  reference?: string | null;
  status?: string | null;
  amount?: number | null;
}) {
  const reference = input.reference?.trim();
  if (!reference) return null;

  const order =
    (await prisma.order.findFirst({
      where: {
        OR: [
          { id: reference },
          { paymentCustomerRef: reference },
          { paymentRefid: reference },
          { paymentSessionId: reference },
        ],
      },
    })) || null;

  if (!order) return null;

  const event = input.event.toUpperCase();
  let paymentStatus = mapGatewayStatus(input.status);

  if (event.includes("SUCCESS")) paymentStatus = "paid";
  if (event.includes("FAIL") || event.includes("REVERS")) paymentStatus = "failed";
  if (event.includes("PENDING") || event.includes("CREATED")) {
    paymentStatus = "awaiting_payment";
  }

  const wasUnpaid = order.paymentStatus !== "paid";

  if (
    typeof input.amount === "number" &&
    Number.isFinite(input.amount) &&
    input.amount > 0 &&
    input.amount !== order.total &&
    paymentStatus === "paid"
  ) {
    // Keep paid, but note mismatch for admin review.
    const updated = await prisma.order.update({
      where: { id: order.id },
      data: {
        paymentStatus,
        paymentMessage: `Paid via webhook (${input.event}). Amount reported: ${input.amount} RWF.`,
        status: order.status === "pending" ? "confirmed" : order.status,
        paidAt: order.paidAt || new Date(),
      },
    });
    if (wasUnpaid) void notifyPaymentConfirmed(updated);
    return updated;
  }

  const updated = await prisma.order.update({
    where: { id: order.id },
    data: {
      paymentStatus,
      paymentMessage: `Webhook ${input.event}`,
      status:
        paymentStatus === "paid" && order.status === "pending" ? "confirmed" : order.status,
      paidAt: paymentStatus === "paid" ? order.paidAt || new Date() : order.paidAt,
    },
  });

  if (wasUnpaid && paymentStatus === "paid") {
    void notifyPaymentConfirmed(updated);
  }

  return updated;
}
