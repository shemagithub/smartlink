import Link from "next/link";
import { ProductCard } from "@/components/ProductCard";
import type { Product } from "@/data/products";
import { cn } from "@/lib/utils";

type ProductGridProps = {
  products: Product[];
  title?: string;
  subtitle?: string;
  viewAllHref?: string;
  emptyMessage?: string;
  embedded?: boolean;
  showFinanceExtras?: boolean;
};

export function ProductGrid({
  products,
  title = "Trending Products",
  subtitle,
  viewAllHref = "/shop",
  emptyMessage = "No products found. Try another search or category.",
  embedded = false,
  showFinanceExtras = true,
}: ProductGridProps) {
  return (
    <section
      className={cn(embedded ? "py-2" : "mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-6 lg:px-8")}
      aria-labelledby="products-heading"
    >
      <div className="mb-4 flex items-end justify-between gap-3 sm:mb-5 sm:gap-4">
        <div className="min-w-0">
          <h2
            id="products-heading"
            className="text-xl font-bold text-brand-deep sm:text-2xl lg:text-[1.7rem]"
          >
            {title}
          </h2>
          {subtitle ? <p className="mt-1 text-xs text-muted sm:text-sm">{subtitle}</p> : null}
        </div>
        {viewAllHref ? (
          <Link
            href={viewAllHref}
            className="shrink-0 text-xs font-semibold text-accent transition hover:underline sm:text-sm"
          >
            View all
          </Link>
        ) : null}
      </div>

      {products.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-border bg-surface px-4 py-12 text-center text-sm text-muted sm:px-6 sm:py-16">
          {emptyMessage}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2.5 min-[420px]:gap-3 sm:grid-cols-3 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 lg:gap-4 xl:grid-cols-5 2xl:grid-cols-6">
          {products.map((product) => (
            <ProductCard
              key={product.id}
              product={product}
              showFinanceExtras={showFinanceExtras}
            />
          ))}
        </div>
      )}
    </section>
  );
}
