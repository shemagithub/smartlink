import type { Metadata } from "next";
import Link from "next/link";
import { ProductCatalog } from "@/components/ProductCatalog";
import { SearchBar } from "@/components/SearchBar";
import { getBrands, getCategories, getProducts } from "@backend/lib/catalog";

export const revalidate = 60;

export const metadata: Metadata = {
  title: "All Devices",
  description:
    "Browse all phones, laptops, and accessories by brand — Apple, Samsung, Google, Sony, Dell, HP, and more at Smart Link Technologies.",
  alternates: {
    canonical: "/shop",
  },
};

export default async function ShopPage() {
  const [products, categories, brands] = await Promise.all([
    getProducts(),
    getCategories(),
    getBrands(),
  ]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      <div id="devices" className="scroll-under-header mb-6 max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
          Shop
        </p>
        <h1 className="mt-2 text-2xl font-bold text-brand-deep sm:text-3xl md:text-4xl">
          All devices
        </h1>
        <p className="mt-3 text-sm text-muted sm:text-base">
          {products.length} products available — filter by category or brand. Installment and
          top-up tools stay on the Plans tab.
        </p>
        <div className="mt-5 max-w-xl">
          <SearchBar size="lg" showButton />
        </div>
      </div>

      <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-none">
        <Link
          href="/shop#devices"
          className="shrink-0 rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white"
        >
          All devices
        </Link>
        {categories.map((category) => (
          <Link
            key={category.slug}
            href={`/category/${category.slug}`}
            className="shrink-0 rounded-full border border-border bg-surface px-4 py-2 text-sm font-medium text-foreground transition hover:border-brand hover:text-brand"
          >
            {category.name}
          </Link>
        ))}
      </div>

      <div className="-mx-1 mb-6 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-none">
        {brands.map((brand) => (
          <span
            key={brand.slug}
            className="shrink-0 rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand"
          >
            {brand.name}
          </span>
        ))}
      </div>

      <ProductCatalog
        products={products}
        title="All devices"
        showFinanceExtras={false}
      />
    </div>
  );
}
