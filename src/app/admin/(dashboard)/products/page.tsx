import Image from "next/image";
import Link from "next/link";
import { deleteProductAction } from "@backend/actions/admin";
import {
  AdminButton,
  AdminCard,
  AdminPageHeader,
} from "@/components/admin/AdminShell";
import { prisma } from "@backend/lib/db";
import { formatRwf } from "@backend/lib/format";
import { mediaImageProps } from "@/lib/image";

export default async function AdminProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() || "";

  const products = await prisma.product.findMany({
    where: query
      ? {
          OR: [
            { name: { contains: query } },
            { slug: { contains: query } },
            { brand: { name: { contains: query } } },
          ],
        }
      : undefined,
    include: { category: true, brand: true },
    orderBy: { updatedAt: "desc" },
  });

  return (
    <div>
      <AdminPageHeader
        title="Products"
        subtitle={
          query
            ? `${products.length} result${products.length === 1 ? "" : "s"} for “${query}”`
            : `${products.length} items in the catalog`
        }
        actions={<AdminButton href="/admin/products/new">Add product</AdminButton>}
      />

      <AdminCard className="overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b border-white/8 bg-white/[0.02] text-xs uppercase tracking-wide text-white/40">
              <tr>
                <th className="px-4 py-3 font-semibold">Product</th>
                <th className="px-4 py-3 font-semibold">Brand</th>
                <th className="px-4 py-3 font-semibold">Price</th>
                <th className="px-4 py-3 font-semibold">Flags</th>
                <th className="px-4 py-3 font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody>
              {products.map((product) => (
                <tr key={product.id} className="border-b border-white/6 align-top hover:bg-white/[0.02]">
                  <td className="px-4 py-3">
                    <div className="flex gap-3">
                      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-white/5">
                        <Image
                          {...mediaImageProps(product.image)}
                          alt={product.name}
                          fill
                          className="object-cover"
                          sizes="56px"
                        />
                      </div>
                      <div>
                        <Link
                          href={`/admin/products/${product.id}`}
                          className="font-semibold text-white hover:text-[#8eb6ff]"
                        >
                          {product.name}
                        </Link>
                        <p className="text-xs text-white/40">
                          {product.category.name} · {product.active ? "Active" : "Hidden"}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-white/75">{product.brand.name}</td>
                  <td className="px-4 py-3 text-white/85">{formatRwf(product.price)}</td>
                  <td className="px-4 py-3 text-xs text-white/45">
                    {[product.featured ? "Featured" : null, product.trending ? "Trending" : null]
                      .filter(Boolean)
                      .join(" · ") || "—"}
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex flex-wrap gap-2">
                      <Link
                        href={`/admin/products/${product.id}`}
                        className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-semibold text-white/80 hover:bg-white/5"
                      >
                        Edit
                      </Link>
                      <form action={deleteProductAction}>
                        <input type="hidden" name="id" value={product.id} />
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
          {products.length === 0 ? (
            <p className="px-4 py-8 text-sm text-white/45">No products found.</p>
          ) : null}
        </div>
      </AdminCard>
    </div>
  );
}
