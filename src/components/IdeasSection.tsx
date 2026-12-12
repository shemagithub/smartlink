import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import type { Category, Product } from "@/data/products";
import { mediaImageProps } from "@/lib/image";

const fallbackImage =
  "https://images.unsplash.com/photo-1517336714731-489689fd1ca8?auto=format&fit=crop&w=700&q=80";

export function IdeasSection({
  categories,
  products,
}: {
  categories: Category[];
  products: Product[];
}) {
  const ideas =
    categories.length > 0
      ? categories.slice(0, 5).map((category) => {
          const count = products.filter((product) => product.category === category.slug).length;
          const cover =
            products.find((product) => product.category === category.slug)?.image || fallbackImage;
          return {
            title: category.name,
            count: count === 1 ? "1 product" : `${count} products`,
            href: `/category/${category.slug}`,
            image: cover,
          };
        })
      : [
          {
            title: "Browse the shop",
            count: `${products.length} products`,
            href: "/shop",
            image: products[0]?.image || fallbackImage,
          },
        ];

  return (
    <section
      className="mx-auto max-w-7xl px-0 py-6 sm:px-6 sm:py-8 lg:px-8"
      aria-labelledby="ideas-heading"
    >
      <div className="mb-4 flex items-end justify-between gap-3 px-4 sm:mb-5 sm:gap-4 sm:px-0">
        <div className="min-w-0">
          <h2
            id="ideas-heading"
            className="text-xl font-bold text-brand-deep sm:text-2xl lg:text-[1.7rem]"
          >
            Ideas for Your Next Upgrade
          </h2>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Explore categories curated from the live catalog.
          </p>
        </div>
        <Link
          href="/shop"
          className="shrink-0 text-xs font-semibold text-accent hover:underline sm:text-sm"
        >
          Explore
        </Link>
      </div>

      <div className="flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-none snap-x snap-mandatory sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 md:grid-cols-3 lg:grid-cols-5 lg:gap-4">
        {ideas.map((idea) => (
          <Link
            key={idea.href + idea.title}
            href={idea.href}
            className="idea-card group relative min-h-[200px] w-[min(78%,18.75rem)] shrink-0 snap-start overflow-hidden rounded-2xl sm:w-auto sm:max-w-none sm:min-h-[240px] md:min-h-[260px]"
          >
            <Image
              {...mediaImageProps(idea.image)}
              alt={idea.title}
              fill
              sizes="(max-width: 640px) 78vw, (max-width: 1024px) 50vw, 20vw"
              className="idea-image object-cover transition duration-500"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4">
              <div>
                <h3 className="text-base font-semibold text-white">{idea.title}</h3>
                <p className="mt-0.5 text-xs text-white/75">{idea.count}</p>
              </div>
              <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-foreground transition group-hover:bg-accent group-hover:text-white">
                <ArrowRightIcon className="h-4 w-4" />
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
