import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutCustomerAction, getAccountSnapshot } from "@backend/actions/customer";
import { ProfileForm } from "@/components/account/ProfileForm";
import { formatPrice } from "@/data/products";

export default async function AccountPage({
  searchParams,
}: {
  searchParams: Promise<{ updated?: string }>;
}) {
  const [params, snapshot] = await Promise.all([searchParams, getAccountSnapshot()]);
  if (!snapshot) redirect("/account/login?next=/account");

  const { customer, addresses, orders } = snapshot;
  const defaultAddress = addresses.find((a) => a.isDefault) || addresses[0];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative h-16 w-16 overflow-hidden rounded-full border border-border bg-brand-soft">
            {customer.avatarUrl ? (
              <Image
                src={customer.avatarUrl}
                alt={customer.name}
                fill
                className="object-cover"
                unoptimized={customer.avatarUrl.startsWith("/uploads/")}
              />
            ) : (
              <span className="flex h-full w-full items-center justify-center text-xl font-bold text-brand">
                {customer.name.slice(0, 1).toUpperCase()}
              </span>
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">My account</p>
            <h1 className="font-display text-2xl font-bold text-brand-deep sm:text-3xl">
              {customer.name}
            </h1>
            <p className="text-sm text-muted">{customer.email}</p>
          </div>
        </div>
        <form action={logoutCustomerAction}>
          <button
            type="submit"
            className="rounded-full border border-border px-4 py-2 text-sm font-semibold text-brand-deep transition hover:bg-brand-soft"
          >
            Sign out
          </button>
        </form>
      </div>

      {params.updated ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Profile updated.
        </p>
      ) : null}

      <div className="grid gap-3 min-[420px]:grid-cols-2 lg:grid-cols-3 lg:gap-4">
        <Link
          href="/account/addresses"
          className="rounded-2xl border border-border bg-surface p-4 transition hover:border-accent/40"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Addresses</p>
          <p className="mt-1 text-lg font-bold text-brand-deep">{addresses.length}</p>
          <p className="mt-1 line-clamp-2 text-sm text-muted">
            {defaultAddress
              ? `${defaultAddress.label}: ${defaultAddress.line1}`
              : "Add a delivery address"}
          </p>
        </Link>
        <Link
          href="/account/orders"
          className="rounded-2xl border border-border bg-surface p-4 transition hover:border-accent/40"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Orders</p>
          <p className="mt-1 text-lg font-bold text-brand-deep">{orders.length}</p>
          <p className="mt-1 text-sm text-muted">View recent purchases</p>
        </Link>
        <Link
          href="/checkout"
          className="rounded-2xl border border-border bg-surface p-4 transition hover:border-accent/40"
        >
          <p className="text-xs font-semibold uppercase tracking-wide text-muted">Checkout</p>
          <p className="mt-1 text-lg font-bold text-brand-deep">Ready</p>
          <p className="mt-1 text-sm text-muted">Your details autofill at checkout</p>
        </Link>
      </div>

      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <h2 className="text-lg font-bold text-brand-deep">Edit profile</h2>
        <p className="mt-1 text-sm text-muted">
          Update your name, phone, and profile picture used across SmartLink.
        </p>
        <div className="mt-5">
          <ProfileForm
            customer={{
              id: customer.id,
              email: customer.email,
              name: customer.name,
              phone: customer.phone,
              avatarUrl: customer.avatarUrl,
            }}
          />
        </div>
      </section>

      <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-brand-deep">Your orders</h2>
            <p className="mt-1 text-sm text-muted">
              {orders.length} order{orders.length === 1 ? "" : "s"} on this account
            </p>
          </div>
          <Link href="/account/orders" className="text-sm font-semibold text-brand">
            View all
          </Link>
        </div>
        {orders.length === 0 ? (
          <p className="mt-4 text-sm text-muted">No orders yet. Browse the shop to get started.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border">
            {orders.slice(0, 5).map((order) => (
              <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                <div>
                  <p className="font-mono text-sm font-semibold text-brand-deep">{order.id}</p>
                  <p className="text-xs text-muted">
                    {new Date(order.createdAt).toLocaleString()} · {order.items.length} item
                    {order.items.length === 1 ? "" : "s"} ·{" "}
                    {order.method === "pickup" ? "Pickup" : "Delivery"}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-semibold text-brand-deep">{formatPrice(order.total)}</p>
                  <Link
                    href={`/checkout/success?order=${encodeURIComponent(order.id)}`}
                    className="text-xs font-semibold capitalize text-brand"
                  >
                    {order.paymentStatus === "paid"
                      ? "Paid · view receipt"
                      : order.paymentStatus === "awaiting_payment"
                        ? "Awaiting payment · check status"
                        : `${order.paymentStatus} · details`}
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
