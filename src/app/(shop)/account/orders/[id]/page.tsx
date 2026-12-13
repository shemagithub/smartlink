import Image from "next/image";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getAccountSnapshot } from "@backend/actions/customer";
import { OrderProgress } from "@/components/orders/OrderProgress";
import { formatPrice } from "@/data/products";
import { fulfillmentLabel, paymentTrackLabel } from "@/lib/order-tracking";

function formatPlace(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const parts = [
    record.name,
    record.fullName,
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

export default async function AccountOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const snapshot = await getAccountSnapshot();
  if (!snapshot) redirect(`/account/login?next=${encodeURIComponent(`/account/orders/${id}`)}`);

  const order = snapshot.orders.find((row) => row.id === id);
  if (!order) notFound();

  const place =
    order.method === "pickup"
      ? formatPlace(order.officeJson)
      : formatPlace(order.addressJson);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link href="/account/orders" className="text-sm font-semibold text-brand">
          ← All orders
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold text-brand-deep">Track order</h1>
        <p className="mt-1 text-sm text-muted">
          Follow payment and {order.method === "pickup" ? "pickup" : "delivery"} progress. We also
          email you when SmartLink updates this order.
        </p>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">
              Order number
            </p>
            <p className="mt-1 font-mono text-lg font-bold text-brand-deep sm:text-xl">
              {order.id}
            </p>
            <p className="mt-1 text-xs text-muted">
              {new Date(order.createdAt).toLocaleString()} ·{" "}
              {order.method === "pickup" ? "Pickup" : "Delivery"} ·{" "}
              {order.paymentMethod === "cc" ? "Card" : "Mobile Money"}
            </p>
          </div>
          <div className="text-right">
            <p className="font-bold text-brand-deep">{formatPrice(order.total)}</p>
            <p className="mt-1 text-xs text-muted">
              {paymentTrackLabel(order.paymentStatus)} ·{" "}
              {fulfillmentLabel(order.status, order.method)}
            </p>
          </div>
        </div>

        <div className="mt-5">
          <OrderProgress
            paymentStatus={order.paymentStatus}
            status={order.status}
            method={order.method}
          />
        </div>

        <div className="mt-5 grid gap-3 text-sm sm:grid-cols-2">
          <p>
            <span className="font-semibold text-brand-deep">Contact:</span> {order.contactName}
          </p>
          <p>
            <span className="font-semibold text-brand-deep">Phone:</span> {order.contactPhone}
          </p>
          {order.contactEmail ? (
            <p>
              <span className="font-semibold text-brand-deep">Email:</span> {order.contactEmail}
            </p>
          ) : null}
          {place ? (
            <p className="sm:col-span-2">
              <span className="font-semibold text-brand-deep">
                {order.method === "pickup" ? "Pickup:" : "Deliver to:"}
              </span>{" "}
              {place}
            </p>
          ) : null}
        </div>

        <ul className="mt-5 space-y-3 border-t border-border pt-4">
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

        <div className="mt-5 flex flex-wrap gap-3">
          {order.paymentStatus !== "paid" ? (
            <Link
              href={`/checkout/success?order=${encodeURIComponent(order.id)}`}
              className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white"
            >
              Check payment live
            </Link>
          ) : null}
          <Link
            href={`/track?order=${encodeURIComponent(order.id)}`}
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-brand"
          >
            Public track link
          </Link>
          <Link
            href="/shop"
            className="rounded-full border border-border px-5 py-2.5 text-sm font-semibold text-muted"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    </div>
  );
}
