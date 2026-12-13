"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatPrice } from "@/data/products";
import { useCart } from "@/components/CartProvider";
import { CheckoutSuccessSkeleton } from "@/components/ui/Skeleton";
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
  checkedAt?: string;
  synced?: boolean;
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

function pollDelayMs(tryCount: number) {
  // Fast realtime checks first, then gentle backoff.
  if (tryCount <= 20) return 1500;
  if (tryCount <= 40) return 2500;
  return 4000;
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
  const [checking, setChecking] = useState(Boolean(orderId));
  const [error, setError] = useState<string | null>(null);
  const [elapsed, setElapsed] = useState(0);
  const [timedOut, setTimedOut] = useState(false);
  const [justPaid, setJustPaid] = useState(false);
  const [lastCheckedAt, setLastCheckedAt] = useState<string | null>(null);
  const [watchEpoch, setWatchEpoch] = useState(0);
  const paidHandled = useRef(false);
  const triesRef = useRef(0);

  const persistOrder = useCallback((data: LiveOrder) => {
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
  }, []);

  const refresh = useCallback(
    async (opts?: { force?: boolean }) => {
      if (!orderId) return "stop" as const;
      triesRef.current += 1;
      const tries = triesRef.current;
      setChecking(true);

      try {
        const url = new URL("/api/payments/status", window.location.origin);
        url.searchParams.set("order", orderId);
        if (opts?.force) url.searchParams.set("force", "1");

        const response = await fetch(url.toString(), { cache: "no-store" });
        const data = (await response.json().catch(() => ({}))) as LiveOrder & {
          error?: string;
        };

        if (!response.ok) {
          setError(
            typeof data.error === "string"
              ? data.error
              : "Could not load this order yet.",
          );
          setLoading(false);
          setChecking(false);
          return tries >= 120 ? ("stop" as const) : ("continue" as const);
        }

        setLive(data);
        setError(null);
        setLoading(false);
        setLastCheckedAt(data.checkedAt || new Date().toISOString());

        if (data.paymentStatus === "paid") {
          if (!paidHandled.current) {
            paidHandled.current = true;
            setJustPaid(true);
            clearCart();
            persistOrder(data);
          }
          setChecking(false);
          setTimedOut(false);
          return "stop" as const;
        }

        if (data.paymentStatus === "failed") {
          persistOrder(data);
          setChecking(false);
          return "stop" as const;
        }

        if (tries >= 120) {
          setTimedOut(true);
          setChecking(false);
          return "stop" as const;
        }

        setChecking(false);
        return "continue" as const;
      } catch {
        if (tries > 2) {
          setError("Still checking payment with XentriPay…");
        }
        setChecking(false);
        if (tries >= 120) {
          setTimedOut(true);
          return "stop" as const;
        }
        return "continue" as const;
      }
    },
    [clearCart, orderId, persistOrder],
  );

  useEffect(() => {
    if (!orderId) {
      setLoading(false);
      setChecking(false);
      return;
    }

    let stopped = false;
    let timer: number | null = null;
    let tickTimer: number | null = null;
    const startedAt = Date.now();

    tickTimer = window.setInterval(() => {
      setElapsed(Math.floor((Date.now() - startedAt) / 1000));
    }, 1000);

    async function loop() {
      const next = await refresh();
      if (stopped || next === "stop") return;
      const delay = pollDelayMs(triesRef.current);
      timer = window.setTimeout(() => {
        void loop();
      }, delay);
    }

    void loop();

    function onVisible() {
      if (document.visibilityState === "visible" && !paidHandled.current) {
        void refresh({ force: true });
      }
    }
    function onFocus() {
      if (!paidHandled.current) void refresh({ force: true });
    }

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onFocus);

    return () => {
      stopped = true;
      if (timer) window.clearTimeout(timer);
      if (tickTimer) window.clearInterval(tickTimer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onFocus);
    };
  }, [orderId, refresh, watchEpoch]);

  const checkNow = useCallback(() => {
    setTimedOut(false);
    triesRef.current = 0;
    setWatchEpoch((value) => value + 1);
    void refresh({ force: true });
  }, [refresh]);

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

  const processSteps = useMemo(() => {
    if (paid) {
      return [
        { label: "Payment received", done: true },
        { label: "Order confirmed", done: true },
        { label: "Receipt email queued", done: true },
        {
          label:
            live?.method === "pickup"
              ? "Preparing for store pickup"
              : "Preparing for delivery",
          done: live?.status === "confirmed" || live?.status === "preparing",
        },
      ];
    }
    if (failed) {
      return [
        { label: "Payment started", done: true },
        { label: "Payment failed / cancelled", done: true },
        { label: "No charge completed", done: true },
      ];
    }
    return [
      { label: "Order created", done: Boolean(live) },
      { label: "Waiting for MoMo / card approval", done: false, active: true },
      { label: "Realtime XentriPay check", done: false, active: checking },
      { label: "Confirm paid + send receipt", done: false },
    ];
  }, [checking, failed, live, paid]);

  const nextSteps = useMemo(() => {
    if (paid) {
      return live?.method === "pickup"
        ? [
            "Keep your order number ready at pickup.",
            `Visit ${place || location} during store hours.`,
            "Check your email for the PDF receipt.",
            "We may call the phone on your order when it is ready.",
          ]
        : [
            "We will prepare your order for delivery.",
            "Check your email for the PDF receipt.",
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
      "This page checks XentriPay in realtime — leave it open.",
      "When paid, we confirm the order and email your receipt automatically.",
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

  if (loading && !live) {
    return <CheckoutSuccessSkeleton />;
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
            ? justPaid
              ? "Payment confirmed — thank you"
              : "Payment confirmed"
            : failed
              ? "Payment was not completed"
              : "Waiting for payment confirmation"}
        </h1>
        <p className="mt-3 text-muted">
          {waiting
            ? "Stay on this page. We check XentriPay in realtime and continue the order as soon as payment is paid."
            : paid
              ? "Your order is confirmed. Receipt email and fulfillment continue automatically."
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
            {waiting ? (checking ? "Checking now…" : "Live watch") : statusLabel(paymentStatus)}
          </div>
        </div>

        {waiting ? (
          <div className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 text-left text-sm text-amber-950">
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-block h-4 w-4 shrink-0 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold">Realtime payment check</p>
                <p className="mt-1 text-amber-900/80">
                  {live?.message ||
                    "Approve the prompt on your phone. The moment XentriPay marks this paid, we confirm the order and email your receipt."}
                </p>
                <p className="mt-2 text-xs text-amber-800/70">
                  Watching live · {elapsed}s elapsed
                  {lastCheckedAt
                    ? ` · last check ${new Date(lastCheckedAt).toLocaleTimeString()}`
                    : ""}
                  {timedOut ? " · paused — tap Check now" : ""}
                </p>
              </div>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={checkNow}
                disabled={checking}
                className="rounded-full bg-amber-900 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-950 disabled:opacity-60"
              >
                {checking ? "Checking…" : "Check now"}
              </button>
              {live?.checkoutUrl ? (
                <a
                  href={live.checkoutUrl}
                  className="rounded-full border border-amber-300 bg-white px-4 py-2 text-xs font-semibold text-amber-950"
                >
                  Continue payment page
                </a>
              ) : null}
            </div>
          </div>
        ) : null}

        {paid ? (
          <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-4 text-left text-sm text-emerald-950">
            <p className="font-semibold">
              {justPaid ? "Paid just now — process continuing" : "Payment received"}
            </p>
            <p className="mt-1 text-emerald-900/80">
              Order confirmed. Your PDF receipt is emailed to the address used at checkout.
              Track progress anytime under My orders.
            </p>
          </div>
        ) : null}

        {error && !live ? (
          <p className="mt-5 text-sm font-medium text-red-600">{error}</p>
        ) : null}

        <div className="mt-5 grid gap-2 sm:grid-cols-2">
          {processSteps.map((step) => (
            <div
              key={step.label}
              className={cn(
                "rounded-xl border px-3 py-2 text-left text-sm",
                step.done
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "active" in step && step.active
                    ? "border-amber-200 bg-amber-50 text-amber-950"
                    : "border-border bg-brand-soft/30 text-brand-deep/70",
              )}
            >
              <span className="mr-2 font-bold">{step.done ? "✓" : "active" in step && step.active ? "●" : "○"}</span>
              {step.label}
            </div>
          ))}
        </div>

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
              href={`/account/orders/${encodeURIComponent(orderId)}`}
              className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
            >
              Follow this order
            </Link>
            <Link
              href="/account/orders"
              className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-brand"
            >
              All my orders
            </Link>
            <Link
              href={`/track?order=${encodeURIComponent(orderId)}`}
              className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-brand"
            >
              Public tracker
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
            <button
              type="button"
              onClick={checkNow}
              className={
                live?.checkoutUrl
                  ? "rounded-full border border-border px-6 py-3 text-sm font-semibold text-brand"
                  : "rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
              }
            >
              {checking ? "Checking…" : timedOut ? "Resume live check" : "Check payment now"}
            </button>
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
