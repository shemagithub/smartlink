import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AddToCartButton } from "@/components/AddToCartButton";
import { InstallmentPlanCard } from "@/components/installments/InstallmentPlanCard";
import { ProductGallery } from "@/components/ProductGallery";
import { ProductGrid } from "@/components/ProductGrid";
import { StarIcon } from "@/components/Icons";
import { formatPrice, getBrandName, getProductGallery } from "@/data/products";
import {
  getCategoryBySlug,
  getProductBySlug,
  getProducts,
  getProductsByCategory,
} from "@backend/lib/catalog";

export const revalidate = 60;

type ProductPageProps = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((product) => ({ slug: product.slug }));
}

export async function generateMetadata({
  params,
}: ProductPageProps): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    return { title: "Product not found" };
  }

  return {
    title: product.name,
    description: product.description,
    alternates: {
      canonical: `/product/${product.slug}`,
    },
    openGraph: {
      title: `${product.name} | SmartLink Technologies`,
      description: product.description,
      images: [{ url: product.image, alt: product.name }],
    },
  };
}

export default async function ProductPage({ params }: ProductPageProps) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);

  if (!product) {
    notFound();
  }

  const gallery = getProductGallery(product);
  const [category, relatedRaw] = await Promise.all([
    getCategoryBySlug(product.category),
    getProductsByCategory(product.category),
  ]);
  const related = relatedRaw
    .filter((item) => item.id !== product.id)
    .slice(0, 4);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    image: gallery,
    sku: product.id,
    brand: {
      "@type": "Brand",
      name: getBrandName(product.brand),
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "RWF",
      price: product.price.toFixed(0),
      availability: "https://schema.org/InStock",
    },
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: product.rating,
      reviewCount: product.reviews,
    },
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      <nav className="mb-6 text-sm text-muted" aria-label="Breadcrumb">
        <ol className="flex flex-wrap items-center gap-2">
          <li>
            <Link href="/" className="hover:text-brand">
              Home
            </Link>
          </li>
          <li>/</li>
          <li>
            <Link href="/shop" className="hover:text-brand">
              Shop
            </Link>
          </li>
          <li>/</li>
          {category ? (
            <>
              <li>
                <Link href={`/category/${category.slug}`} className="hover:text-brand">
                  {category.name}
                </Link>
              </li>
              <li>/</li>
            </>
          ) : null}
          <li className="text-foreground">{product.name}</li>
        </ol>
      </nav>

      <div className="grid gap-8 lg:grid-cols-2 lg:gap-12">
        <ProductGallery
          images={gallery}
          name={product.name}
          badge={product.badge}
        />

        <div>
          <p className="text-sm font-semibold uppercase tracking-[0.16em] text-accent">
            {getBrandName(product.brand)} · {category?.name ?? "Electronics"}
          </p>
          <h1 className="mt-2 text-3xl font-bold text-brand-deep sm:text-4xl">
            {product.name}
          </h1>
          <p className="mt-2">
            <Link
              href={`/shop`}
              className="text-sm font-medium text-brand hover:underline"
            >
              View more {getBrandName(product.brand)} products
            </Link>
          </p>

          <div className="mt-3 flex items-center gap-2 text-sm text-muted">
            <span className="inline-flex items-center gap-1 text-amber-500">
              <StarIcon className="h-4 w-4" />
              {product.rating.toFixed(1)}
            </span>
            <span>·</span>
            <span>{product.reviews.toLocaleString()} reviews</span>
          </div>

          <div className="mt-5 flex items-end gap-3">
            <p className="text-3xl font-bold text-brand">{formatPrice(product.price)}</p>
            {product.compareAt ? (
              <p className="pb-1 text-base text-muted line-through">
                {formatPrice(product.compareAt)}
              </p>
            ) : null}
          </div>

          <p className="mt-5 text-base leading-relaxed text-muted">{product.description}</p>

          <ul className="mt-6 grid gap-2 sm:grid-cols-2">
            {product.specs.map((spec) => (
              <li
                key={spec}
                className="rounded-xl border border-border bg-surface px-3 py-2 text-sm text-foreground"
              >
                {spec}
              </li>
            ))}
          </ul>

          <div className="mt-8 flex flex-wrap gap-3">
            <AddToCartButton product={product} />
            <Link
              href="/cart"
              className="inline-flex items-center justify-center rounded-full border border-border bg-white px-6 py-3 text-sm font-semibold text-brand transition hover:border-brand hover:bg-brand-soft"
            >
              Go to cart
            </Link>
          </div>

          {(product.category === "smartphones" ||
            product.name.toLowerCase().includes("iphone") ||
            product.brand === "apple") && (
            <InstallmentPlanCard productName={product.name} productPrice={product.price} />
          )}
        </div>
      </div>

      {related.length > 0 ? (
        <div className="mt-16">
          <ProductGrid
            products={related}
            title="Related products"
            subtitle={`More from ${category?.name ?? "this category"}`}
            viewAllHref={category ? `/category/${category.slug}` : "/shop"}
            embedded
          />
        </div>
      ) : null}
    </div>
  );
}
