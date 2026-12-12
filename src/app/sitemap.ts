import type { MetadataRoute } from "next";
import { getCategories, getProducts } from "@backend/lib/catalog";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://smartlink.tech";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [categories, products] = await Promise.all([getCategories(), getProducts()]);

  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: siteUrl,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${siteUrl}/shop`,
      changeFrequency: "daily",
      priority: 0.9,
    },
    {
      url: `${siteUrl}/installments`,
      changeFrequency: "weekly",
      priority: 0.85,
    },
  ];

  const categoryRoutes = categories.map((category) => ({
    url: `${siteUrl}/category/${category.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.8,
  }));

  const productRoutes = products.map((product) => ({
    url: `${siteUrl}/product/${product.slug}`,
    changeFrequency: "weekly" as const,
    priority: 0.7,
  }));

  return [...staticRoutes, ...categoryRoutes, ...productRoutes];
}
