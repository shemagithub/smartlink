import type { Metadata } from "next";
import { Suspense } from "react";
import { ProductCatalog } from "@/components/ProductCatalog";
import { SearchBar } from "@/components/SearchBar";
import { searchCatalog } from "@backend/lib/catalog";

type SearchPageProps = {
  searchParams: Promise<{ q?: string }>;
};

export const metadata: Metadata = {
  title: "Search",
  description:
    "Search smartphones, laptops, smart watches, headphones, and accessories at SmartLink Technologies.",
  robots: {
    index: false,
    follow: true,
  },
};

async function SearchResults({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = q?.trim() || "";
  const results = await searchCatalog(query);

  return (
    <>
      <div className="mb-8 max-w-3xl">
        <h1 className="text-3xl font-bold text-brand-deep sm:text-4xl">Search</h1>
        <p className="mt-3 text-muted">
          {query
            ? `Showing ${results.length} result${results.length === 1 ? "" : "s"} for “${query}”.`
            : "Search our full electronics catalog."}
        </p>
        <div className="mt-5 max-w-xl">
          <SearchBar defaultValue={query} size="lg" showButton />
        </div>
      </div>

      <ProductCatalog
        products={results}
        title={query ? "Search results" : "All products"}
      />
    </>
  );
}

function SearchFallback() {
  return (
    <div className="mb-8 max-w-3xl animate-pulse">
      <div className="h-10 w-48 rounded-lg bg-border" />
      <div className="mt-3 h-5 w-80 rounded bg-border" />
      <div className="mt-5 h-12 w-full max-w-xl rounded-full bg-border" />
    </div>
  );
}

export default function SearchPage({ searchParams }: SearchPageProps) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Suspense fallback={<SearchFallback />}>
        <SearchResults searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
