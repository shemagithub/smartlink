import Link from "next/link";
import {
  deletePickupOfficeAction,
  savePickupOfficeAction,
} from "@backend/actions/admin";
import {
  AdminCard,
  AdminPageHeader,
  CheckField,
  Field,
  SubmitButton,
  TextArea,
} from "@/components/admin/AdminShell";
import { prisma } from "@backend/lib/db";

export default async function AdminPickupPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const offices = await prisma.pickupOffice.findMany({ orderBy: { sortOrder: "asc" } });
  const editing = edit ? offices.find((office) => office.id === edit) : null;

  return (
    <div>
      <AdminPageHeader
        title="Pickup offices"
        subtitle="Locations customers can choose at checkout. Toggle Active to hide an office."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_0.95fr]">
        <div className="space-y-4">
          {offices.map((office) => (
            <AdminCard key={office.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="font-display text-lg font-bold text-white">{office.name}</h2>
                  <p className="mt-1 text-sm text-white/50">
                    {office.address} · {office.city}
                  </p>
                  <p className="mt-1 text-sm text-white/80">{office.phone}</p>
                  <p className="mt-1 text-sm text-white/45">{office.hours}</p>
                  <p className="mt-2 text-sm text-white/70">{office.note}</p>
                  <p className="mt-2 text-xs uppercase tracking-wide text-white/40">
                    {office.active ? "Active" : "Hidden"} · sort {office.sortOrder}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    href={`/admin/pickup?edit=${office.id}`}
                    className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/5"
                  >
                    Edit
                  </Link>
                  <form action={deletePickupOfficeAction}>
                    <input type="hidden" name="id" value={office.id} />
                    <button
                      type="submit"
                      className="rounded-lg border border-red-400/30 px-3 py-1.5 text-xs font-semibold text-red-300 hover:bg-red-500/10"
                    >
                      Delete
                    </button>
                  </form>
                </div>
              </div>
            </AdminCard>
          ))}
        </div>

        <AdminCard>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-white">
              {editing ? "Edit pickup office" : "Add pickup office"}
            </h2>
            {editing ? (
              <Link
                href="/admin/pickup"
                className="text-xs font-semibold text-white/50 hover:text-white"
              >
                Cancel
              </Link>
            ) : null}
          </div>
          <form action={savePickupOfficeAction} className="mt-4 space-y-4">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <Field label="Name" name="name" required defaultValue={editing?.name} />
            <Field label="Address" name="address" required defaultValue={editing?.address} />
            <Field label="City" name="city" required defaultValue={editing?.city} />
            <Field label="Hours" name="hours" required defaultValue={editing?.hours} />
            <Field label="Phone" name="phone" required defaultValue={editing?.phone} />
            <TextArea
              label="Note"
              name="note"
              required
              rows={3}
              defaultValue={editing?.note}
            />
            <Field
              label="Sort order"
              name="sortOrder"
              type="number"
              defaultValue={editing?.sortOrder ?? 0}
            />
            <CheckField label="Active" name="active" defaultChecked={editing?.active ?? true} />
            <SubmitButton>{editing ? "Save changes" : "Create office"}</SubmitButton>
          </form>
        </AdminCard>
      </div>
    </div>
  );
}
