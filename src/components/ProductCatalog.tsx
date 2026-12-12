"use client";

import { useMemo, useState } from "react";
import { useLocale } from "@/components/LocaleProvider";
import { ProductGrid } from "@/components/ProductGrid";
import {
  filterAndSortProducts,
  getBrandCounts,
  getBrandName,
  type Product,
  type SortOption,
} from "@/data/products";
import { cn } from "@/lib/utils";

type ProductCatalogProps = {
  products: Product[];
  title?: string;
  basePath?: string;
  showFinanceExtras?: boolean;
};

const sortOptions: { value: SortOption; label: string }[] = [
  { value: "featured", label: "Featured" },
  { value: "brand-asc", label: "Brand A–Z" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name-asc", label: "Name A–Z" },
];

export function ProductCatalog({
  products,
  title = "All Products",
  basePath = "/shop",
  showFinanceExtras = true,
}: ProductCatalogProps) {
  const { t } = useLocale();
  const [brand, setBrand] = useState("all");
  const [sort, setSort] = useState<SortOption>("featured");

  const brandCounts = useMemo(() => getBrandCounts(products), [products]);
  const filtered = useMemo(
    () => filterAndSortProducts({ list: products, brand, sort }),
    [products, brand, sort],
  );

  const activeBrandLabel =
    brand === "all" ? t("allBrands") : getBrandName(brand as Product["brand"]);

  return (
    <div>
      <div className="mb-5 rounded-2xl border border-border bg-surface p-3 sm:p-4">
        <div className="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-sm font-semibold text-brand-deep">{t("filterByCompany")}</p>
            <p className="text-xs text-muted">
              {filtered.length}/{products.length} · {activeBrandLabel}
            </p>
          </div>
          <label className="flex items-center gap-2 text-sm text-muted">
            <span className="shrink-0 font-medium text-foreground">{t("sort")}</span>
            <select
              value={sort}
              onChange={(event) => setSort(event.target.value as SortOption)}
              className="min-h-10 rounded-full border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-accent"
            >
              {sortOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => setBrand("all")}
            className={cn(
              "shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:text-sm",
              brand === "all"
                ? "bg-accent text-white"
                : "bg-brand-soft text-foreground hover:bg-accent/10 hover:text-accent",
            )}
          >
            {t("allBrands")} ({products.length})
          </button>
          {brandCounts.map((item) => (
            <button
              key={item.slug}
              type="button"
              onClick={() => setBrand(item.slug)}
              className={cn(
                "shrink-0 rounded-full px-3.5 py-2 text-xs font-semibold transition sm:text-sm",
                brand === item.slug
                  ? "bg-accent text-white"
                  : "bg-brand-soft text-foreground hover:bg-accent/10 hover:text-accent",
              )}
            >
              {item.name} ({item.count})
            </button>
          ))}
        </div>
      </div>

      <ProductGrid
        products={filtered}
        title={title}
        subtitle={
          brand === "all"
            ? `${filtered.length} devices ready to ship`
            : `${filtered.length} ${activeBrandLabel} products`
        }
        viewAllHref={brand === "all" ? undefined : basePath}
        emptyMessage={`No ${activeBrandLabel} products found. Try another brand.`}
        embedded
        showFinanceExtras={showFinanceExtras}
      />
    </div>
  );
}
