import type { Metadata } from "next";
import { Suspense } from "react";
import { CategoryCards } from "@/components/CategoryCards";
import { Features } from "@/components/Features";
import { Hero } from "@/components/Hero";
import { IdeasSection } from "@/components/IdeasSection";
import { InstallmentShowcase } from "@/components/installments/InstallmentShowcase";
import { ProductGrid } from "@/components/ProductGrid";
import { LocalAuthority } from "@/components/seo/LocalAuthority";
import { JsonLd } from "@/components/seo/JsonLd";
import { getCategories, getProducts, getTrendingProducts } from "@backend/lib/catalog";
import { getStoreCompany } from "@backend/lib/settings";
import { buildFaqSchema, buildRobotsIndexable, INSTALLMENT_FAQS } from "@/lib/seo";

export const revalidate = 60;

export async function generateMetadata(): Promise<Metadata> {
  const company = await getStoreCompany();
  const title = `Buy Phones, Laptops & Accessories in ${company.city} | ${company.shortName}`;
  const description =
    company.seoDescription ||
    `Shop phones, laptops, and accessories at ${company.name} in ${company.location}. iPhone installments, MoMo checkout in RWF, and local pickup near Makuza Plaza.`;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" },
    robots: buildRobotsIndexable(true),
    openGraph: {
      title,
      description,
      url: "/",
      type: "website",
    },
  };
}

async function HomeBelowFold() {
  const [trending, categories, products, company] = await Promise.all([
    getTrendingProducts(),
    getCategories(),
    getProducts(),
    getStoreCompany(),
  ]);

  const coverByCategory = new Map<string, string>();
  for (const product of products) {
    if (!coverByCategory.has(product.category)) {
      coverByCategory.set(product.category, product.image);
    }
  }

  const categoriesWithCovers = categories.map((category) => ({
    ...category,
    image: coverByCategory.get(category.slug),
  }));

  return (
    <>
      <InstallmentShowcase />
      <CategoryCards categories={categoriesWithCovers} />
      <ProductGrid products={trending.slice(0, 8)} />
      <Features location={company.location} hours={company.hours} />
      <IdeasSection categories={categories} products={products} />
      <LocalAuthority company={company} categories={categories} />
      <JsonLd data={buildFaqSchema([...INSTALLMENT_FAQS])} />
    </>
  );
}

export default async function HomePage() {
  const company = await getStoreCompany();

  return (
    <>
      <Hero
        eyebrow={company.heroEyebrow}
        titleLead={company.heroTitleLead}
        titleAccent={company.heroTitleAccent}
        description={company.heroDescription}
        ctaLabel={company.heroCtaLabel}
        ctaHref={company.heroCtaHref}
        secondaryCtaLabel={company.heroSecondaryCtaLabel}
        secondaryCtaHref={company.heroSecondaryCtaHref}
        badge={company.heroBadge}
        trustText={company.heroTrustText}
        trustLabels={company.heroTrustLabels}
        imageMain={company.heroImage}
        imageLeft={company.heroImageLeft}
        imageWatch={company.heroImageWatch}
        imageEarbuds={company.heroImageEarbuds}
      />
      <Suspense
        fallback={
          <div className="sl-width py-10" aria-hidden>
            <div className="h-40 animate-pulse rounded-3xl bg-surface" />
          </div>
        }
      >
        <HomeBelowFold />
      </Suspense>
    </>
  );
}
