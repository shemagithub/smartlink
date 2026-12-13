"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatPrice } from "@/data/products";
import { OrderProgress } from "@/components/orders/OrderProgress";
import { OrderTrackSkeleton } from "@/components/ui/Skeleton";

type TrackedOrder = {
  id: string;
  method: string;
  status: string;
  paymentStatus: string;
  paymentMethod?: string | null;
  subtotal: number;
  shipping: number;
  total: number;
  paidAt?: string | null;
  createdAt: string;
  updatedAt: string;
  message?: string | null;
  place?: string | null;
  items: Array<{
    id: string;
    productName: string;
    productSlug?: string | null;
    productImage?: string | null;
    unitPrice: number;
    quantity: number;
  }>;
  checkedAt?: string;
};

export function TrackOrderClient() {
  const searchParams = useSearchParams();
  const [orderId, setOrderId] = useState(searchParams.get("order") || "");
  const [phone, setPhone] = useState(searchParams.get("phone") || "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);

  async function lookup(nextOrder = orderId, nextPhone = phone) {
    const id = nextOrder.trim();
    const tel = nextPhone.trim();
    if (!id || !tel) {
      setError("Enter both your order number and phone.");
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const url = new URL("/api/orders/track", window.location.origin);
      url.searchParams.set("order", id);
      url.searchParams.set("phone", tel);
      const response = await fetch(url.toString(), { cache: "no-store" });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setOrder(null);
        setError(typeof data.error === "string" ? data.error : "Could not find that order.");
        return;
      }
      setOrder(data as TrackedOrder);
    } catch {
      setOrder(null);
      setError("Could not check order status right now.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const presetOrder = searchParams.get("order");
    const presetPhone = searchParams.get("phone");
    if (presetOrder && presetPhone) {
      setOrderId(presetOrder);
      setPhone(presetPhone);
      void lookup(presetOrder, presetPhone);
    }
    // Initial hydrate from URL only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!order?.id) return;
    if (order.paymentStatus === "paid" || order.paymentStatus === "failed") return;
    const trackedId = order.id;
    const trackedPhone = phone;
    const timer = window.setInterval(() => {
      void lookup(trackedId, trackedPhone);
    }, 4000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [order?.id, order?.paymentStatus, phone]);

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    void lookup();
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">
          Order tracking
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold text-brand-deep sm:text-4xl">
          Follow your order
        </h1>
        <p className="mt-2 text-sm text-muted">
          Enter your order number and the phone used at checkout. We show payment and
          delivery/pickup progress, and email you when the status changes.
        </p>
      </div>

      <form
        onSubmit={onSubmit}
        className="rounded-2xl border border-border bg-surface p-4 sm:p-5 space-y-3"
      >
        <label className="block text-sm">
          <span className="font-semibold text-brand-deep">Order number</span>
          <input
            value={orderId}
            onChange={(event) => setOrderId(event.target.value)}
            placeholder="SL-…"
            className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-brand"
            autoComplete="off"
            required
          />
        </label>
        <label className="block text-sm">
          <span className="font-semibold text-brand-deep">Phone on the order</span>
          <input
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="07…"
            className="mt-1.5 w-full rounded-xl border border-border bg-white px-3 py-2.5 text-sm outline-none focus:border-brand"
            autoComplete="tel"
            required
          />
        </label>
        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-accent px-5 py-3 text-sm font-semibold text-white hover:bg-accent-hover disabled:opacity-60"
        >
          {loading ? "Checking…" : "Track order"}
        </button>
        {error ? <p className="text-sm font-medium text-red-600">{error}</p> : null}
      </form>

      {loading && !order ? <OrderTrackSkeleton /> : null}

      {order ? (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                Order number
              </p>
              <p className="mt-1 font-mono text-lg font-bold text-brand-deep">{order.id}</p>
              <p className="mt-1 text-xs text-muted">
                {new Date(order.createdAt).toLocaleString()} ·{" "}
                {order.method === "pickup" ? "Pickup" : "Delivery"} ·{" "}
                {order.paymentMethod === "cc" ? "Card" : "Mobile Money"}
              </p>
              {order.place ? (
                <p className="mt-1 text-sm text-brand-deep/80">{order.place}</p>
              ) : null}
            </div>
            <p className="font-bold text-brand-deep">{formatPrice(order.total)}</p>
          </div>

          <OrderProgress
            paymentStatus={order.paymentStatus}
            status={order.status}
            method={order.method}
          />

          <ul className="space-y-3 border-t border-border pt-4">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center gap-3 text-sm">
                <div className="relative h-12 w-12 overflow-hidden rounded-xl border border-border bg-brand-soft">
                  {item.productImage ? (
                    <Image
                      src={item.productImage}
                      alt={item.productName}
                      fill
                      className="object-cover"
                      sizes="48px"
                      unoptimized={item.productImage.startsWith("/uploads/")}
                    />
                  ) : null}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-brand-deep">{item.productName}</p>
                  <p className="text-xs text-muted">Qty {item.quantity}</p>
                </div>
                <span className="font-medium text-brand-deep">
                  {formatPrice(item.unitPrice * item.quantity)}
                </span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap gap-3 pt-1">
            {order.paymentStatus !== "paid" ? (
              <Link
                href={`/checkout/success?order=${encodeURIComponent(order.id)}`}
                className="text-sm font-semibold text-brand"
              >
                Open live payment check
              </Link>
            ) : null}
            <Link href="/account/orders" className="text-sm font-semibold text-muted hover:text-brand">
              My account orders
            </Link>
            <Link href="/shop" className="text-sm font-semibold text-muted hover:text-brand">
              Continue shopping
            </Link>
          </div>
        </div>
      ) : null}
    </div>
  );
}
