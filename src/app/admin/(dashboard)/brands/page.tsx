import Link from "next/link";
import { deleteBrandAction, saveBrandAction } from "@backend/actions/admin";
import {
  AdminCard,
  AdminPageHeader,
  Field,
  SubmitButton,
} from "@/components/admin/AdminShell";
import { prisma } from "@backend/lib/db";

export default async function AdminBrandsPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const brands = await prisma.brand.findMany({
    orderBy: { name: "asc" },
    include: { _count: { select: { products: true } } },
  });
  const editing = edit ? brands.find((brand) => brand.id === edit) : null;

  return (
    <div>
      <AdminPageHeader
        title="Brands"
        subtitle="Filter labels used across the shop. Rename brands here to update the storefront."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_0.8fr]">
        <AdminCard className="overflow-hidden p-0">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-semibold">Brand</th>
                <th className="px-4 py-3 font-semibold">Products</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {brands.map((brand) => (
                <tr key={brand.id} className="border-b border-white/6 hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">{brand.name}</p>
                    <p className="text-xs text-white/40">/{brand.slug}</p>
                  </td>
                  <td className="px-4 py-3 text-white/70">{brand._count.products}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/admin/brands?edit=${brand.id}`}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/5"
                      >
                        Edit
                      </Link>
                      <form action={deleteBrandAction}>
                        <input type="hidden" name="id" value={brand.id} />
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
            </tbody>
          </table>
        </AdminCard>

        <AdminCard>
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-white">
              {editing ? "Edit brand" : "Add brand"}
            </h2>
            {editing ? (
              <Link
                href="/admin/brands"
                className="text-xs font-semibold text-white/50 hover:text-white"
              >
                Cancel
              </Link>
            ) : null}
          </div>
          <form action={saveBrandAction} className="mt-4 space-y-4">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <Field label="Name" name="name" required defaultValue={editing?.name} />
            <Field
              label="Slug"
              name="slug"
              placeholder="auto-from-name"
              defaultValue={editing?.slug}
            />
            <SubmitButton>{editing ? "Save changes" : "Create brand"}</SubmitButton>
          </form>
        </AdminCard>
      </div>
    </div>
  );
}
