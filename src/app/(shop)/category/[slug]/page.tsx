import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProductCatalog } from "@/components/ProductCatalog";
import {
  getCategories,
  getCategoryBySlug,
  getProductsByCategory,
} from "@backend/lib/catalog";
import type { CategorySlug } from "@/data/products";

export const revalidate = 60;

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const categories = await getCategories();
  return categories.map((category) => ({ slug: category.slug }));
}

export async function generateMetadata({
  params,
}: CategoryPageProps): Promise<Metadata> {
  const { slug } = await params;
  const category = await getCategoryBySlug(slug);

  if (!category) {
    return { title: "Category not found" };
  }

  return {
    title: category.name,
    description: `${category.description} Filter by Apple, Samsung, and more.`,
    alternates: {
      canonical: `/category/${category.slug}`,
    },
  };
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [category, items] = await Promise.all([
    getCategoryBySlug(slug),
    getProductsByCategory(slug as CategorySlug),
  ]);

  if (!category) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="mb-8 max-w-3xl">
        <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
          Category
        </p>
        <h1 className="mt-2 text-3xl font-bold text-brand-deep sm:text-4xl">
          {category.name}
        </h1>
        <p className="mt-3 text-muted">{category.description}</p>
      </div>

      <ProductCatalog
        products={items}
        title={`${category.name} collection`}
        basePath={`/category/${category.slug}`}
        showFinanceExtras={false}
      />
    </div>
  );
}
