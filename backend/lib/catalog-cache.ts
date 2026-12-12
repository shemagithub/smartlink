import { unstable_cache } from "next/cache";
import {
  mapBrand,
  mapCategory,
  mapProduct,
} from "@backend/lib/mappers";
import { prisma } from "@backend/lib/db";

async function safeQuery<T>(fn: () => Promise<T>, fallback: T): Promise<T> {
  try {
    return await fn();
  } catch (error) {
    console.error("[catalog-cache] database query failed", error);
    return fallback;
  }
}

/** Cross-request cached catalog reads (60s). Invalidated via revalidatePath on admin writes. */
export const getCachedCategories = unstable_cache(
  async () =>
    safeQuery(async () => {
      const rows = await prisma.category.findMany({ orderBy: { sortOrder: "asc" } });
      return rows.map(mapCategory);
    }, []),
  ["catalog-categories"],
  { revalidate: 60, tags: ["catalog"] },
);

export const getCachedBrands = unstable_cache(
  async () =>
    safeQuery(async () => {
      const rows = await prisma.brand.findMany({ orderBy: { name: "asc" } });
      return rows.map(mapBrand);
    }, []),
  ["catalog-brands"],
  { revalidate: 60, tags: ["catalog"] },
);

export const getCachedProducts = unstable_cache(
  async () =>
    safeQuery(async () => {
      const rows = await prisma.product.findMany({
        where: { active: true },
        include: { category: true, brand: true },
        orderBy: [{ featured: "desc" }, { name: "asc" }],
      });
      return rows.map(mapProduct);
    }, []),
  ["catalog-products"],
  { revalidate: 60, tags: ["catalog"] },
);

export async function getCachedProductBySlug(slug: string) {
  return unstable_cache(
    async () =>
      safeQuery(async () => {
        const row = await prisma.product.findFirst({
          where: { slug, active: true },
          include: { category: true, brand: true },
        });
        return row ? mapProduct(row) : null;
      }, null),
    ["catalog-product", slug],
    { revalidate: 60, tags: ["catalog"] },
  )();
}
