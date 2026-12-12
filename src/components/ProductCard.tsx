"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import { useState, type MouseEvent } from "react";
import { useCart } from "@/components/CartProvider";
import { CartIcon, HeartIcon } from "@/components/Icons";
import { useLocale } from "@/components/LocaleProvider";
import { useToast } from "@/components/ToastProvider";
import { useFindInstallmentPhone } from "@/components/InstallmentCatalogProvider";
import {
  DEFAULT_INSTALLMENT_PERIOD_ID,
  calculateInstallment,
  getRequiredDownPercent,
  type InstallmentPhone,
} from "@/data/installments";
import { formatPrice, getBrandName, type Product } from "@/data/products";
import { mediaImageProps } from "@/lib/image";
import { cn } from "@/lib/utils";

const ImageLightbox = dynamic(
  () => import("@/components/ImageLightbox").then((mod) => mod.ImageLightbox),
  { ssr: false },
);

type ProductCardProps = {
  product: Product;
  /** When false, hide installment/top-up badges and chips (clean shop catalog). */
  showFinanceExtras?: boolean;
};

function installmentTeaser(
  product: Product,
  findPhone: (query: string) => InstallmentPhone | null,
) {
  const isPhoneLike =
    product.category === "smartphones" ||
    product.brand === "apple" ||
    product.name.toLowerCase().includes("iphone");
  if (!isPhoneLike) return null;

  const matched = findPhone(product.name);
  if (!matched) return null;

  const preview = calculateInstallment({
    phone: matched,
    downPayment: Math.round((matched.price * getRequiredDownPercent(matched)) / 100),
    periodId: DEFAULT_INSTALLMENT_PERIOD_ID,
  });

  return {
    matched,
    weekly: preview.installmentPayment,
  };
}

export function ProductCard({ product, showFinanceExtras = true }: ProductCardProps) {
  const findPhone = useFindInstallmentPhone();
  const plan = showFinanceExtras ? installmentTeaser(product, findPhone) : null;
  const { addItem } = useCart();
  const { t } = useLocale();
  const { pushToast } = useToast();
  const [added, setAdded] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  function handleAddToCart(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    addItem(product, 1);
    setAdded(true);
    pushToast({
      message: `${product.name} — ${t("addedToCart")}`,
      actionHref: "/cart",
      actionLabel: t("viewCart"),
    });
    window.setTimeout(() => setAdded(false), 1600);
  }

  function openLightbox(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault();
    event.stopPropagation();
    setLightboxOpen(true);
  }

  return (
    <article className="product-card group flex h-full flex-col overflow-hidden rounded-2xl bg-surface shadow-[0_8px_24px_rgba(17,17,17,0.05)] transition duration-300 [content-visibility:auto] [contain-intrinsic-size:auto_360px] active:scale-[0.99] hover:-translate-y-1 hover:shadow-[0_14px_30px_rgba(17,17,17,0.1)]">
      <div className="relative overflow-hidden bg-[#f3f3f6]">
        <Link href={`/product/${product.slug}`} className="relative block aspect-square">
          <Image
            {...mediaImageProps(product.image)}
            alt={`${getBrandName(product.brand)} ${product.name}`}
            fill
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, (max-width: 1280px) 25vw, 18vw"
            className="product-image object-cover transition duration-500"
          />
        </Link>
        {product.badge ? (
          <span className="absolute left-1.5 top-1.5 max-w-[70%] truncate rounded-full bg-accent px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white sm:left-3 sm:top-3 sm:px-2.5 sm:py-1 sm:text-[10px]">
            {product.badge}
          </span>
        ) : null}
        {plan ? (
          <span className="absolute bottom-1.5 left-1.5 max-w-[85%] truncate rounded-full bg-[#c62828] px-2 py-0.5 text-[10px] font-bold text-white sm:bottom-3 sm:left-3 sm:px-2.5 sm:text-[10px]">
            From {formatPrice(plan.weekly)}/wk
          </span>
        ) : null}
        <button
          type="button"
          onClick={openLightbox}
          aria-label={`View ${product.name} fullscreen`}
          className="absolute right-2 top-2 inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/95 text-brand-deep shadow-sm transition hover:bg-white sm:right-3 sm:top-3"
        >
          <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M9 4H5v4M15 4h4v4M9 20H5v-4M15 20h4v-4"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-2.5 sm:gap-2 sm:p-3.5">
        <p className="text-[10px] font-semibold uppercase tracking-wide text-accent sm:text-[11px]">
          {getBrandName(product.brand)}
        </p>
        <div className="flex items-start justify-between gap-1.5">
          <Link href={`/product/${product.slug}`} className="block min-w-0">
            <h3 className="line-clamp-2 text-[13px] font-semibold leading-snug text-foreground transition group-hover:text-accent sm:text-sm sm:leading-normal">
              {product.name}
            </h3>
          </Link>
          <span className="inline-flex shrink-0 items-center gap-0.5 text-[10px] text-muted sm:gap-1 sm:text-xs">
            <HeartIcon className="h-3 w-3 text-accent sm:h-3.5 sm:w-3.5" />
            {product.likes}
          </span>
        </div>

        <div className="mt-auto flex items-center justify-between gap-2 pt-1">
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tabular-nums text-foreground sm:text-base">
              {formatPrice(product.price)}
            </p>
            {product.compareAt ? (
              <p className="truncate text-[10px] text-muted line-through sm:text-xs">
                {formatPrice(product.compareAt)}
              </p>
            ) : null}
          </div>

          <button
            type="button"
            onClick={handleAddToCart}
            aria-label={`${t("addToCart")}: ${product.name}`}
            title={added ? t("addedToCart") : t("addToCart")}
            className={cn(
              "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full transition active:scale-95 sm:h-10 sm:w-10",
              added
                ? "bg-emerald-600 text-white"
                : "bg-accent text-white hover:bg-accent-hover",
            )}
          >
            <CartIcon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" />
          </button>
        </div>

        {plan ? (
          <div className="flex flex-wrap gap-1.5 pt-0.5">
            <Link
              href={`/installments?phone=${plan.matched.id}`}
              className="rounded-full bg-[#fdecea] px-2 py-1 text-[10px] font-semibold text-[#c62828] hover:bg-[#f8d7d4]"
            >
              Installment
            </Link>
            <Link
              href={`/installments?target=${plan.matched.id}#top-up`}
              className="hidden rounded-full bg-brand-soft px-2 py-1 text-[10px] font-semibold text-brand hover:opacity-90 min-[380px]:inline-flex"
            >
              Top-up
            </Link>
          </div>
        ) : null}
      </div>

      {lightboxOpen ? (
        <ImageLightbox
          images={[product.image]}
          alt={`${getBrandName(product.brand)} ${product.name}`}
          open={lightboxOpen}
          onClose={() => setLightboxOpen(false)}
        />
      ) : null}
    </article>
  );
}
