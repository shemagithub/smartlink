import Link from "next/link";
import {
  deleteCategoryAction,
  saveCategoryAction,
} from "@backend/actions/admin";
import {
  AdminCard,
  AdminPageHeader,
  Field,
  SubmitButton,
  TextArea,
} from "@/components/admin/AdminShell";
import { prisma } from "@backend/lib/db";

export default async function AdminCategoriesPage({
  searchParams,
}: {
  searchParams: Promise<{ edit?: string }>;
}) {
  const { edit } = await searchParams;
  const categories = await prisma.category.findMany({
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { products: true } } },
  });
  const editing = edit ? categories.find((category) => category.id === edit) : null;

  return (
    <div>
      <AdminPageHeader
        title="Categories"
        subtitle="Storefront navigation and product grouping. Edits appear on the shop immediately."
      />

      <div className="grid gap-6 lg:grid-cols-[1fr_0.9fr]">
        <AdminCard className="overflow-hidden p-0">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-semibold">Category</th>
                <th className="px-4 py-3 font-semibold">Products</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {categories.map((category) => (
                <tr
                  key={category.id}
                  className="border-b border-white/6 align-top hover:bg-white/[0.02]"
                >
                  <td className="px-4 py-3">
                    <p className="font-semibold text-white">{category.name}</p>
                    <p className="text-xs text-white/40">
                      /{category.slug} · {category.shortName} · sort {category.sortOrder}
                    </p>
                  </td>
                  <td className="px-4 py-3 text-white/70">{category._count.products}</td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/admin/categories?edit=${category.id}`}
                        className="rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/5"
                      >
                        Edit
                      </Link>
                      <form action={deleteCategoryAction}>
                        <input type="hidden" name="id" value={category.id} />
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
              {editing ? "Edit category" : "Add category"}
            </h2>
            {editing ? (
              <Link
                href="/admin/categories"
                className="text-xs font-semibold text-white/50 hover:text-white"
              >
                Cancel
              </Link>
            ) : null}
          </div>
          <form action={saveCategoryAction} className="mt-4 space-y-4">
            {editing ? <input type="hidden" name="id" value={editing.id} /> : null}
            <Field label="Name" name="name" required defaultValue={editing?.name} />
            <Field
              label="Short name"
              name="shortName"
              required
              defaultValue={editing?.shortName}
            />
            <Field
              label="Slug"
              name="slug"
              placeholder="auto-from-name"
              defaultValue={editing?.slug}
            />
            <Field
              label="Icon key"
              name="icon"
              required
              defaultValue={editing?.icon || "phone"}
            />
            <Field
              label="Sort order"
              name="sortOrder"
              type="number"
              defaultValue={editing?.sortOrder ?? 0}
            />
            <TextArea
              label="Description"
              name="description"
              required
              rows={3}
              defaultValue={editing?.description}
            />
            <SubmitButton>{editing ? "Save changes" : "Create category"}</SubmitButton>
          </form>
        </AdminCard>
      </div>
    </div>
  );
}
