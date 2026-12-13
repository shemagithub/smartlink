"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatPrice } from "@/data/products";
import { useCart } from "@/components/CartProvider";
import { cn } from "@/lib/utils";

type OrderItem = {
  id: string;
  productName: string;
  productSlug?: string | null;
  productImage?: string | null;
  unitPrice: number;
  quantity: number;
};

type LiveOrder = {
  id: string;
  paymentStatus: string;
  paymentMethod?: string | null;
  status: string;
  method?: string;
  contactName?: string;
  contactPhone?: string;
  contactEmail?: string | null;
  subtotal?: number;
  shipping?: number;
  total: number;
  paidAt?: string | null;
  createdAt?: string;
  message?: string | null;
  checkoutUrl?: string | null;
  office?: Record<string, unknown> | null;
  address?: Record<string, unknown> | null;
  items?: OrderItem[];
};

function statusLabel(paymentStatus: string) {
  switch (paymentStatus) {
    case "paid":
      return "Paid";
    case "failed":
      return "Failed";
    case "awaiting_payment":
      return "Waiting for confirmation";
    default:
      return paymentStatus.replace(/_/g, " ");
  }
}

function formatPlace(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const parts = [
    record.name,
    record.line1,
    record.line2,
    record.city,
    record.state,
    record.address,
  ]
    .map((part) => (typeof part === "string" ? part.trim() : ""))
    .filter(Boolean);
  return parts.length ? parts.join(", ") : null;
}

export function CheckoutSuccessClient({
  location,
  phones,
}: {
  location: string;
  phones: string[];
}) {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order");
  const { clearCart } = useCart();
  const [live, setLive] = useState<LiveOrder | null>(null);
  const [loading, setLoading] = useState(Boolean(orderId));
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [timedOut, setTimedOut] = useState(false);

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      return;
    }

    let stopped = false;
    let tries = 0;
    let timer: number | null = null;
    const maxTries = 100; // ~5 minutes at 3s interval

    async function refresh() {
      tries += 1;
      try {
        const response = await fetch(
          `/api/payments/status?order=${encodeURIComponent(orderId!)}`,
          { cache: "no-store" },
        );
        const data = await response.json().catch(() => ({}));
        if (stopped) return "stop";

        if (!response.ok) {
          setError(
            typeof data.error === "string"
              ? data.error
              : "Could not load this order yet.",
          );
          setLoading(false);
          return tries >= maxTries ? "stop" : "continue";
        }

        setLive(data as LiveOrder);
        setError(null);
        setLoading(false);

        if (data.paymentStatus === "paid") {
          clearCart();
          try {
            sessionStorage.setItem(
              "smartlink-last-order",
              JSON.stringify({
                id: data.id,
                method: data.method,
                contactName: data.contactName,
                contactPhone: data.contactPhone,
                contactEmail: data.contactEmail,
                total: data.total,
                paymentMethod: data.paymentMethod,
                paymentStatus: data.paymentStatus,
              }),
            );
          } catch {
            // ignore storage errors
          }
          return "stop";
        }

        if (data.paymentStatus === "failed") {
          try {
            sessionStorage.setItem(
              "smartlink-last-order",
              JSON.stringify({
                id: data.id,
                method: data.method,
                total: data.total,
                paymentMethod: data.paymentMethod,
                paymentStatus: data.paymentStatus,
              }),
            );
          } catch {
            // ignore storage errors
          }
          return "stop";
        }

        if (tries >= maxTries) {
          setTimedOut(true);
          return "stop";
        }
      } catch {
        if (!stopped && tries > 2) {
          setError("Still checking payment status…");
        }
        if (tries >= maxTries) {
          setTimedOut(true);
          return "stop";
        }
      }
      return "continue";
    }

    void (async () => {
      const first = await refresh();
      if (stopped || first === "stop") return;
      timer = window.setInterval(() => {
        setElapsed((value) => value + 3);
        void refresh().then((next) => {
          if (next === "stop" && timer) window.clearInterval(timer);
        });
      }, 3000);
    })();

    return () => {
      stopped = true;
      if (timer) window.clearInterval(timer);
    };
  }, [orderId, clearCart]);

  const paymentStatus = live?.paymentStatus || "awaiting_payment";
  const paid = paymentStatus === "paid";
  const failed = paymentStatus === "failed";
  const waiting = Boolean(orderId) && !paid && !failed;
  const phone1 = phones[0] || "";
  const phone2 = phones[1] || phones[0] || "";
  const place =
    live?.method === "pickup"
      ? formatPlace(live?.office) || location
      : formatPlace(live?.address);

  const nextSteps = useMemo(() => {
    if (paid) {
      return live?.method === "pickup"
        ? [
            "Keep your order number ready at pickup.",
            `Visit ${place || location} during store hours.`,
            "We may call the phone on your order when it is ready.",
          ]
        : [
            "We will prepare your order for delivery.",
            "Our team may call to confirm the address and timing.",
            "Keep your phone on for delivery updates.",
          ];
    }
    if (failed) {
      return [
        "No charge was completed for this attempt.",
        "You can place the order again from checkout.",
        `Need help? Call ${phone1}.`,
      ];
    }
    return [
      "Approve the MoMo prompt on your phone if it is still open.",
      "You can dial *182*7*1# to open pending MTN payments.",
      "This page refreshes automatically when XentriPay confirms payment.",
    ];
  }, [failed, live?.method, location, paid, phone1, place]);

  if (!orderId) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 text-center sm:px-6">
        <h1 className="text-3xl font-bold text-brand-deep">No order selected</h1>
        <p className="mt-3 text-muted">
          Open this page from checkout after paying, or view orders in your account.
        </p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link
            href="/account/orders"
            className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            My orders
          </Link>
          <Link
            href="/shop"
            className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-brand"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="text-center">
        <p
          className={cn(
            "text-sm font-semibold uppercase tracking-[0.16em]",
            paid ? "text-emerald-600" : failed ? "text-red-600" : "text-accent",
          )}
        >
          {statusLabel(paymentStatus)}
        </p>
        <h1 className="mt-3 text-3xl font-bold text-brand-deep sm:text-4xl">
          {paid
            ? "Payment confirmed"
            : failed
              ? "Payment was not completed"
              : "Waiting for payment confirmation"}
        </h1>
        <p className="mt-3 text-muted">
          {waiting
            ? "Stay on this page while we confirm your XentriPay payment."
            : paid
              ? "Thank you for shopping with SmartLink. Save your order number below."
              : "You can try again or contact support."}
        </p>
      </div>

      <div className="mt-8 rounded-3xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Order number
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-brand-deep sm:text-xl">
              {orderId}
            </p>
          </div>
          <div
            className={cn(
              "rounded-full px-3 py-1 text-xs font-semibold uppercase tracking-wide",
              paid
                ? "bg-emerald-50 text-emerald-700"
                : failed
                  ? "bg-red-50 text-red-700"
                  : "bg-amber-50 text-amber-800",
            )}
          >
            {waiting ? "Checking…" : statusLabel(paymentStatus)}
          </div>
        </div>

        {waiting ? (
          <div className="mt-5 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-left text-sm text-amber-950">
            <span className="mt-0.5 inline-block h-4 w-4 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
            <div>
              <p className="font-semibold">Confirming your payment</p>
              <p className="mt-1 text-amber-900/80">
                {live?.message ||
                  "Approve the prompt on your phone. We will show the paid receipt as soon as XentriPay confirms it."}
              </p>
              <p className="mt-1 text-xs text-amber-800/70">
                Checking every few seconds{elapsed ? ` · ${elapsed}s elapsed` : ""}.
              </p>
            </div>
          </div>
        ) : null}

        {error && !live ? (
          <p className="mt-5 text-sm font-medium text-red-600">{error}</p>
        ) : null}

        {loading && !live ? (
          <p className="mt-5 text-sm text-muted">Loading order details…</p>
        ) : null}

        {live ? (
          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div className="space-y-2 text-sm">
              <p>
                <span className="font-semibold text-brand-deep">Customer:</span>{" "}
                {live.contactName || "—"}
              </p>
              <p>
                <span className="font-semibold text-brand-deep">Phone:</span>{" "}
                {live.contactPhone || "—"}
              </p>
              {live.contactEmail ? (
                <p>
                  <span className="font-semibold text-brand-deep">Email:</span>{" "}
                  {live.contactEmail}
                </p>
              ) : null}
              <p>
                <span className="font-semibold text-brand-deep">Fulfillment:</span>{" "}
                {live.method === "pickup" ? "Store pickup" : "Delivery"}
              </p>
              {place ? (
                <p>
                  <span className="font-semibold text-brand-deep">
                    {live.method === "pickup" ? "Pickup:" : "Address:"}
                  </span>{" "}
                  {place}
                </p>
              ) : null}
            </div>
            <div className="space-y-2 text-sm">
              <p>
                <span className="font-semibold text-brand-deep">Payment method:</span>{" "}
                {live.paymentMethod === "cc" ? "Card" : "Mobile Money"}
              </p>
              <p>
                <span className="font-semibold text-brand-deep">Order status:</span>{" "}
                <span className="capitalize">{live.status}</span>
              </p>
              {typeof live.subtotal === "number" ? (
                <p>
                  <span className="font-semibold text-brand-deep">Subtotal:</span>{" "}
                  {formatPrice(live.subtotal)}
                </p>
              ) : null}
              {typeof live.shipping === "number" ? (
                <p>
                  <span className="font-semibold text-brand-deep">Shipping:</span>{" "}
                  {live.shipping === 0 ? "Free" : formatPrice(live.shipping)}
                </p>
              ) : null}
              <p className="text-base">
                <span className="font-semibold text-brand-deep">Total:</span>{" "}
                {formatPrice(live.total)}
              </p>
              {paid && live.paidAt ? (
                <p className="text-xs text-muted">
                  Paid {new Date(live.paidAt).toLocaleString()}
                </p>
              ) : null}
            </div>
          </div>
        ) : null}

        {live?.items && live.items.length > 0 ? (
          <ul className="mt-6 space-y-3 border-t border-border pt-5">
            {live.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 text-sm">
                <div className="relative h-14 w-14 overflow-hidden rounded-xl border border-border bg-brand-soft">
                  {item.productImage ? (
                    <Image
                      src={item.productImage}
                      alt={item.productName}
                      fill
                      className="object-cover"
                      sizes="56px"
                      unoptimized={item.productImage.startsWith("/uploads/")}
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-brand-deep">
                    {item.productName}
                  </p>
                  <p className="text-xs text-muted">Qty {item.quantity}</p>
                </div>
                <p className="font-semibold text-brand-deep">
                  {formatPrice(item.unitPrice * item.quantity)}
                </p>
              </li>
            ))}
          </ul>
        ) : null}
      </div>

      <div className="mt-6 rounded-3xl border border-border bg-brand-soft/40 p-5 text-left">
        <h2 className="font-display text-lg font-bold text-brand-deep">What happens next</h2>
        <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-brand-deep/80">
          {nextSteps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <p className="mt-4 text-sm text-muted">
          Support: {phone1}
          {phone2 && phone2 !== phone1 ? ` / ${phone2}` : ""}
        </p>
      </div>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {paid ? (
          <>
            <Link
              href="/account/orders"
              className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              View my orders
            </Link>
            <Link
              href="/shop"
              className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-brand"
            >
              Continue shopping
            </Link>
          </>
        ) : failed ? (
          <>
            <Link
              href="/checkout"
              className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Try checkout again
            </Link>
            <Link
              href="/account/orders"
              className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-brand"
            >
              My orders
            </Link>
          </>
        ) : (
          <>
            {live?.checkoutUrl ? (
              <a
                href={live.checkoutUrl}
                className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
              >
                Continue payment
              </a>
            ) : null}
            <Link
              href={`/checkout/success?order=${encodeURIComponent(orderId)}`}
              className={
                live?.checkoutUrl
                  ? "rounded-full border border-border px-6 py-3 text-sm font-semibold text-brand"
                  : "rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
              }
            >
              {timedOut ? "Refresh status" : "Keep waiting here"}
            </Link>
            <Link
              href="/account/orders"
              className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-brand"
            >
              Check later in My orders
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
