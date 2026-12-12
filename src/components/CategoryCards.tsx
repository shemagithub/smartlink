import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon } from "@/components/Icons";
import type { Category } from "@/data/products";
import { mediaImageProps } from "@/lib/image";

const fallbackImage =
  "https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?auto=format&fit=crop&w=300&q=80";

type CategoryCardItem = Category & { image?: string };

export function CategoryCards({
  categories,
}: {
  categories: CategoryCardItem[];
}) {
  const items =
    categories.length > 0
      ? categories.slice(0, 5).map((category) => ({
          title: category.shortName || category.name,
          subtitle: category.description,
          href: `/category/${category.slug}`,
          image: category.image || fallbackImage,
        }))
      : [
          {
            title: "Shop",
            subtitle: "Browse all products",
            href: "/shop",
            image: fallbackImage,
          },
        ];

  return (
    <section
      className="mx-auto max-w-7xl px-0 py-5 sm:px-6 sm:py-8 lg:px-8"
      aria-labelledby="categories-heading"
    >
      <h2 id="categories-heading" className="sr-only">
        Shop by category
      </h2>

      <div className="flex gap-3 overflow-x-auto px-4 pb-1 scrollbar-none snap-x snap-mandatory sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 md:grid-cols-3 lg:grid-cols-5">
        {items.map((item) => (
          <Link
            key={item.href + item.title}
            href={item.href}
            className="group flex w-[min(78%,18rem)] shrink-0 snap-start items-center gap-3 rounded-2xl bg-surface px-3 py-3 shadow-[0_8px_24px_rgba(17,17,17,0.05)] transition active:scale-[0.99] hover:-translate-y-0.5 hover:shadow-[0_12px_28px_rgba(17,17,17,0.08)] sm:w-auto sm:max-w-none"
          >
            <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl bg-[#f0f0f3]">
              <Image
                {...mediaImageProps(item.image)}
                alt={item.title}
                fill
                sizes="56px"
                className="object-cover transition duration-500 group-hover:scale-105"
              />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-sm font-semibold text-foreground">{item.title}</h3>
              <p className="truncate text-xs text-muted">{item.subtitle}</p>
            </div>
            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent text-white transition group-hover:bg-accent-hover">
              <ArrowRightIcon className="h-3.5 w-3.5" />
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
