import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccountSnapshot } from "@backend/actions/customer";
import { OrderProgress } from "@/components/orders/OrderProgress";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";
import { fulfillmentLabel, paymentTrackLabel } from "@/lib/order-tracking";

function paymentBadge(status: string) {
  if (status === "paid") return "bg-emerald-50 text-emerald-700 border-emerald-200";
  if (status === "failed") return "bg-red-50 text-red-700 border-red-200";
  return "bg-amber-50 text-amber-800 border-amber-200";
}

export default async function AccountOrdersPage() {
  const snapshot = await getAccountSnapshot();
  if (!snapshot) redirect("/account/login?next=/account/orders");

  const { orders } = snapshot;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/account" className="text-sm font-semibold text-brand">
            ← Back to account
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold text-brand-deep">My orders</h1>
          <p className="mt-1 text-sm text-muted">
            Follow payment and delivery/pickup progress. You also get an email when status changes.
          </p>
        </div>
        <Link
          href="/track"
          className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-brand"
        >
          Track with order number
        </Link>
      </div>

      {orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border px-4 py-12 text-center">
          <p className="text-sm text-muted">You have not placed an order yet.</p>
          <Link
            href="/shop"
            className="mt-4 inline-flex rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-white"
          >
            Browse devices
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {orders.map((order) => (
            <li key={order.id} className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Order number
                  </p>
                  <p className="mt-1 font-mono text-base font-bold text-brand-deep sm:text-lg">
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
                  <span
                    className={cn(
                      "mt-2 inline-flex rounded-full border px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide",
                      paymentBadge(order.paymentStatus),
                    )}
                  >
                    {paymentTrackLabel(order.paymentStatus)}
                  </span>
                  <p className="mt-1 text-xs text-muted">
                    {fulfillmentLabel(order.status, order.method)}
                  </p>
                </div>
              </div>

              <div className="mt-4">
                <OrderProgress
                  paymentStatus={order.paymentStatus}
                  status={order.status}
                  method={order.method}
                  compact
                />
              </div>

              <ul className="mt-4 space-y-3 border-t border-border pt-4">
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
                      <p className="truncate font-semibold text-brand-deep">
                        {item.productName}
                      </p>
                      <p className="text-xs text-muted">Qty {item.quantity}</p>
                    </div>
                    <span className="font-medium text-brand-deep">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>

              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={`/account/orders/${encodeURIComponent(order.id)}`}
                  className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white"
                >
                  Follow this order
                </Link>
                <Link
                  href={`/checkout/success?order=${encodeURIComponent(order.id)}`}
                  className="text-sm font-semibold text-brand self-center"
                >
                  {order.paymentStatus === "paid"
                    ? "View confirmation"
                    : order.paymentStatus === "awaiting_payment"
                      ? "Check payment status"
                      : "View payment details"}
                </Link>
                {order.items[0]?.productSlug ? (
                  <Link
                    href={`/product/${order.items[0].productSlug}`}
                    className="text-sm font-semibold text-muted hover:text-brand self-center"
                  >
                    Buy again
                  </Link>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
