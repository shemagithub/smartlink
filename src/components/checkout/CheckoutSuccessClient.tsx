"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { formatPrice } from "@/data/products";

type StoredOrder = {
  id: string;
  method: "pickup" | "delivery";
  contactName: string;
  contactPhone: string;
  contactEmail?: string;
  total: number;
  paymentMethod?: string;
  paymentStatus?: string;
};

type LiveStatus = {
  paymentStatus: string;
  status: string;
  total: number;
  message?: string | null;
};

export function CheckoutSuccessClient({
  location,
  phones,
}: {
  location: string;
  phones: string[];
}) {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order");
  const [order, setOrder] = useState<StoredOrder | null>(null);
  const [live, setLive] = useState<LiveStatus | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("smartlink-last-order");
      if (!raw) return;
      const parsed = JSON.parse(raw) as StoredOrder;
      if (!orderId || parsed.id === orderId) {
        setOrder(parsed);
      }
    } catch {
      setOrder(null);
    }
  }, [orderId]);

  useEffect(() => {
    if (!orderId) return;
    let stopped = false;

    async function refresh() {
      try {
        const response = await fetch(
          `/api/payments/status?order=${encodeURIComponent(orderId!)}`,
        );
        if (!response.ok) return;
        const data = (await response.json()) as LiveStatus;
        if (!stopped) setLive(data);
      } catch {
        // ignore transient errors
      }
    }

    refresh();
    const timer = window.setInterval(refresh, 4000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [orderId]);

  const paymentStatus = live?.paymentStatus || order?.paymentStatus || "awaiting_payment";
  const paid = paymentStatus === "paid";
  const failed = paymentStatus === "failed";
  const total = live?.total ?? order?.total;
  const phone1 = phones[0] || "";
  const phone2 = phones[1] || phones[0] || "";

  return (
    <div className="mx-auto max-w-2xl px-4 py-14 text-center sm:px-6">
      <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
        {paid ? "Payment confirmed" : failed ? "Payment failed" : "Payment pending"}
      </p>
      <h1 className="mt-3 text-3xl font-bold text-brand-deep sm:text-4xl">
        {paid
          ? "Thank you for shopping with us"
          : failed
            ? "We could not confirm payment"
            : "Waiting for payment confirmation"}
      </h1>
      <p className="mt-3 text-muted">
        {orderId ? `Order ${orderId}. ` : null}
        {paid
          ? order?.method === "pickup"
            ? `Pick up at ${location}.`
            : "We will deliver to your selected address."
          : failed
            ? `Try checkout again or contact ${phone1}.`
            : "If you paid with MoMo, approve the prompt on your phone. This page updates automatically."}
      </p>
      {order || total ? (
        <div className="mt-6 rounded-2xl border border-border bg-surface p-5 text-left text-sm">
          {order ? (
            <>
              <p>
                <span className="font-semibold">Customer:</span> {order.contactName}
              </p>
              <p className="mt-1">
                <span className="font-semibold">Phone:</span> {order.contactPhone}
              </p>
              {order.contactEmail ? (
                <p className="mt-1">
                  <span className="font-semibold">Email:</span> {order.contactEmail}
                </p>
              ) : null}
            </>
          ) : null}
          {typeof total === "number" ? (
            <p className="mt-1">
              <span className="font-semibold">Total:</span> {formatPrice(total)}
            </p>
          ) : null}
          <p className="mt-1">
            <span className="font-semibold">Payment:</span>{" "}
            {paid ? "Paid via XentriPay" : failed ? "Failed" : "Awaiting XentriPay confirmation"}
          </p>
          <p className="mt-1">
            <span className="font-semibold">Support:</span> {phone1}
            {phone2 && phone2 !== phone1 ? ` / ${phone2}` : ""}
          </p>
        </div>
      ) : null}
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link
          href="/shop"
          className="rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
        >
          Continue shopping
        </Link>
        {!paid ? (
          <Link
            href="/checkout"
            className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-brand"
          >
            Back to checkout
          </Link>
        ) : (
          <Link
            href="/"
            className="rounded-full border border-border px-6 py-3 text-sm font-semibold text-brand"
          >
            Back home
          </Link>
        )}
      </div>
    </div>
  );
}
