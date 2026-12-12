import Link from "next/link";
import {
  deleteInstallmentPhoneAction,
  saveInstallmentPhoneAction,
} from "@backend/actions/admin";
import {
  AdminCard,
  AdminPageHeader,
  CheckField,
  Field,
  SubmitButton,
} from "@/components/admin/AdminShell";
import { formatPrice } from "@/data/products";
import { prisma } from "@backend/lib/db";

export default async function AdminInstallmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const phones = await prisma.installmentPhone.findMany({
    orderBy: [{ series: "asc" }, { sortOrder: "asc" }, { name: "asc" }],
  });
  const editing = edit ? phones.find((phone) => phone.id === edit) : null;

  return (
    <div>
      <AdminPageHeader
        title="Installment phones"
        subtitle="Prices and models for the storefront calculator, chatbot, showcase, and product teasers."
        actions={
          <Link
            href="/installments"
            className="rounded-xl border border-white/15 px-3 py-2 text-xs font-semibold text-white/70 hover:bg-white/5"
          >
            View storefront tool
          </Link>
        }
      />

      <div className="mb-4 rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3 text-sm text-white/60">
        Down-payment rules stay automatic: series 13 and older = 40%, series 14+ = 50%. Change a
        phone price here and the client calculator updates after refresh.
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
        <AdminCard className="overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-white/40">
                <tr>
                  <th className="px-4 py-3 font-semibold">Phone</th>
                  <th className="px-4 py-3 font-semibold">Series</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody>
                {phones.map((phone) => (
                  <tr key={phone.id} className="border-b border-white/6 hover:bg-white/[0.02]">
                    <td className="px-4 py-3">
                      <p className="font-semibold text-white">{phone.name}</p>
                      <p className="text-xs text-white/40">{phone.slug}</p>
                    </td>
                    <td className="px-4 py-3 text-white/70">{phone.series}</td>
                    <td className="px-4 py-3 font-semibold text-white">
                      {formatPrice(phone.price)}
                    </td>
                    <td className="px-4 py-3 text-xs uppercase tracking-wide text-white/45">
                      {phone.active ? "Active" : "Hidden"}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-2">
                        <Link
                          href={`/admin/installments?edit=${phone.id}`}
                          className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/5"
                        >
                          Edit
                        </Link>
                        <form action={deleteInstallmentPhoneAction}>
                          <input type="hidden" name="id" value={phone.id} />
                          <button
                            type="submit"
                            className="rounded-lg border border-red-400/30 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/10"
                          >
                            Delete
                          </button>
                        </form>
                      </div>
                    </td>
                  </tr>
                ))}
                {phones.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-white/45">
                      No installment phones yet. Add one, or run{" "}
                      <code className="text-white/70">npm run db:seed</code>.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
        </AdminCard>

        <AdminCard>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-white">
              {editing ? "Edit phone" : "Add phone"}
            </h2>
            {editing ? (
              <Link
                href="/admin/installments"
                className="text-xs font-semibold text-white/50 hover:text-white"
              >
                Cancel
              </Link>
            ) : null}
          </div>
          <form action={saveInstallmentPhoneAction} className="mt-4 space-y-4">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <Field label="Name" name="name" required defaultValue={editing?.name} placeholder="iPhone 15 Pro" />
            <Field
              label="Slug / id"
              name="slug"
              placeholder="iphone-15-pro"
              defaultValue={editing?.slug}
            />
            <Field
              label="Series number"
              name="series"
              type="number"
              required
              defaultValue={editing?.series ?? 15}
            />
            <Field
              label="Price (RWF)"
              name="price"
              type="number"
              required
              defaultValue={editing?.price}
            />
            <Field
              label="Sort order"
              name="sortOrder"
              type="number"
              defaultValue={editing?.sortOrder ?? 0}
            />
            <CheckField label="Active on storefront" name="active" defaultChecked={editing?.active ?? true} />
            <SubmitButton>{editing ? "Save changes" : "Create phone"}</SubmitButton>
          </form>
        </AdminCard>
      </div>
    </div>
  );
}
