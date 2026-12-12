import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccountSnapshot } from "@backend/actions/customer";
import { formatPrice } from "@/data/products";

export default async function AccountOrdersPage() {
  const snapshot = await getAccountSnapshot();
  if (!snapshot) redirect("/account/login?next=/account/orders");

  const { orders } = snapshot;

  return (
    <div className="space-y-6">
      <div>
        <Link href="/account" className="text-sm font-semibold text-brand">
          ← Back to account
        </Link>
        <h1 className="mt-2 font-display text-3xl font-bold text-brand-deep">Orders</h1>
        <p className="mt-1 text-sm text-muted">Orders placed while signed in appear here.</p>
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
        <ul className="space-y-3">
          {orders.map((order) => (
            <li key={order.id} className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-bold text-brand-deep">{order.id}</p>
                  <p className="mt-1 text-xs text-muted">
                    {new Date(order.createdAt).toLocaleString()} · {order.method}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-bold text-brand-deep">{formatPrice(order.total)}</p>
                  <p className="text-xs capitalize text-muted">
                    {order.paymentStatus} · {order.status}
                  </p>
                </div>
              </div>
              <ul className="mt-3 space-y-1 border-t border-border pt-3">
                {order.items.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3 text-sm">
                    <span className="text-brand-deep">
                      {item.productName} × {item.quantity}
                    </span>
                    <span className="text-muted">
                      {formatPrice(item.unitPrice * item.quantity)}
                    </span>
                  </li>
                ))}
              </ul>
              {order.paymentStatus === "paid" ? (
                <Link
                  href={`/checkout/success?order=${order.id}`}
                  className="mt-3 inline-block text-sm font-semibold text-brand"
                >
                  View receipt
                </Link>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
