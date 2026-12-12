import { cache } from "react";
import {
  filterAndSortProducts,
  getBrandName,
  type Brand,
  type Category,
  type Product,
  type SortOption,
} from "@/data/products";
import {
  getCachedBrands,
  getCachedCategories,
  getCachedProductBySlug,
  getCachedProducts,
} from "@backend/lib/catalog-cache";
import { prisma } from "@backend/lib/db";

export const getCategories = cache(async (): Promise<Category[]> => {
  return getCachedCategories();
});

export const getBrands = cache(async (): Promise<Brand[]> => {
  return getCachedBrands();
});

export const getProducts = cache(async (): Promise<Product[]> => {
  return getCachedProducts();
});

export const getAllProductsAdmin = cache(async () => {
  return prisma.product.findMany({
    include: { category: true, brand: true },
    orderBy: { updatedAt: "desc" },
  });
});

export const getProductBySlug = cache(async (slug: string) => {
  return getCachedProductBySlug(slug);
});

export async function getProductsByCategory(category: string) {
  const all = await getProducts();
  return all.filter((product) => product.category === category);
}

export async function getCategoryBySlug(slug: string) {
  const categories = await getCategories();
  return categories.find((category) => category.slug === slug) ?? null;
}

export async function getFeaturedProducts() {
  const all = await getProducts();
  return all.filter((product) => product.featured);
}

export async function getTrendingProducts() {
  const all = await getProducts();
  return all.filter((product) => product.trending);
}

export async function searchCatalog(query: string) {
  const [all, categories, brands] = await Promise.all([
    getProducts(),
    getCategories(),
    getBrands(),
  ]);
  const q = query.trim().toLowerCase();
  if (!q) return all;

  return all.filter((product) => {
    const category = categories.find((item) => item.slug === product.category);
    const brand = brands.find((item) => item.slug === product.brand);
    return (
      product.name.toLowerCase().includes(q) ||
      product.description.toLowerCase().includes(q) ||
      product.category.includes(q) ||
      product.brand.includes(q) ||
      brand?.name.toLowerCase().includes(q) ||
      category?.name.toLowerCase().includes(q) ||
      product.specs.some((spec) => spec.toLowerCase().includes(q))
    );
  });
}

export async function getBrandCounts(list?: Product[]) {
  const products = list ?? (await getProducts());
  const brands = await getBrands();
  const nameBySlug = Object.fromEntries(brands.map((brand) => [brand.slug, brand.name]));

  const counts = new Map<string, { slug: string; name: string; count: number }>();
  for (const product of products) {
    const existing = counts.get(product.brand);
    if (existing) {
      existing.count += 1;
      continue;
    }
    counts.set(product.brand, {
      slug: product.brand,
      name: product.brandName || nameBySlug[product.brand] || getBrandName(product.brand),
      count: 1,
    });
  }

  return Array.from(counts.values()).sort((a, b) => a.name.localeCompare(b.name));
}

export async function listFilteredProducts({
  list,
  brand,
  sort = "featured",
}: {
  list?: Product[];
  brand?: string | null;
  sort?: SortOption;
}) {
  const products = list ?? (await getProducts());
  return filterAndSortProducts({ list: products, brand, sort });
}

export { getBrandName, filterAndSortProducts };
