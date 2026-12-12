import Link from "next/link";
import { redirect } from "next/navigation";
import { getAccountSnapshot } from "@backend/actions/customer";
import { AddressForm, DeleteAddressButton } from "@/components/account/AddressForm";
import { formatAddress } from "@/data/checkout";

export default async function AccountAddressesPage({
  searchParams,
}: {
  searchParams: Promise<{ saved?: string; edit?: string }>;
}) {
  const [params, snapshot] = await Promise.all([searchParams, getAccountSnapshot()]);
  if (!snapshot) redirect("/account/login?next=/account/addresses");

  const { customer, addresses } = snapshot;
  const editing = addresses.find((address) => address.id === params.edit) || null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Link href="/account" className="text-sm font-semibold text-brand">
            ← Back to account
          </Link>
          <h1 className="mt-2 font-display text-3xl font-bold text-brand-deep">Addresses</h1>
          <p className="mt-1 text-sm text-muted">
            Saved addresses autofill at checkout for faster delivery.
          </p>
        </div>
      </div>

      {params.saved ? (
        <p className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
          Address saved.
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-border bg-surface p-5 sm:p-6">
          <h2 className="text-lg font-bold text-brand-deep">
            {editing ? "Edit address" : "Add address"}
          </h2>
          <div className="mt-4">
            <AddressForm
              address={
                editing
                  ? {
                      id: editing.id,
                      label: editing.label,
                      fullName: editing.fullName,
                      phone: editing.phone,
                      line1: editing.line1,
                      line2: editing.line2,
                      city: editing.city,
                      state: editing.state,
                      postalCode: editing.postalCode,
                      country: editing.country,
                      isDefault: editing.isDefault,
                    }
                  : null
              }
              defaults={{
                fullName: customer.name,
                phone: customer.phone || "",
              }}
            />
          </div>
          {editing ? (
            <Link
              href="/account/addresses"
              className="mt-4 inline-block text-sm font-semibold text-muted hover:text-brand"
            >
              Cancel edit
            </Link>
          ) : null}
        </section>

        <section className="space-y-3">
          <h2 className="text-lg font-bold text-brand-deep">Saved addresses</h2>
          {addresses.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border px-4 py-8 text-center text-sm text-muted">
              No addresses yet. Add your home or office to speed up checkout.
            </p>
          ) : (
            addresses.map((address) => (
              <article
                key={address.id}
                className="rounded-2xl border border-border bg-surface p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-brand-deep">
                      {address.label}
                      {address.isDefault ? (
                        <span className="ml-2 rounded-full bg-accent/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">
                          Default
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-1 text-sm text-muted">
                      {address.fullName} · {address.phone}
                    </p>
                    <p className="mt-1 text-sm text-brand-deep">
                      {formatAddress({
                        id: address.id,
                        label: address.label,
                        fullName: address.fullName,
                        phone: address.phone,
                        line1: address.line1,
                        line2: address.line2 || "",
                        city: address.city,
                        state: address.state,
                        postalCode: address.postalCode,
                        country: address.country,
                      })}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Link
                      href={`/account/addresses?edit=${address.id}`}
                      className="rounded-full border border-border px-3 py-1.5 text-xs font-semibold text-brand-deep hover:bg-brand-soft"
                    >
                      Edit
                    </Link>
                    <DeleteAddressButton id={address.id} />
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      </div>
    </div>
  );
}
