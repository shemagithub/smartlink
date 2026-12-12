"use client";

import Image from "next/image";
import Link from "next/link";
import { useCart } from "@/components/CartProvider";
import { ImageLightbox } from "@/components/ImageLightbox";
import { useLocale } from "@/components/LocaleProvider";
import { formatPrice } from "@/data/products";
import { mediaImageProps } from "@/lib/image";
import { useState } from "react";

function QuantityStepper({
  value,
  onChange,
  productName,
}: {
  value: number;
  onChange: (next: number) => void;
  productName: string;
}) {
  return (
    <div
      className="inline-flex items-center rounded-full border border-border bg-background p-1"
      role="group"
      aria-label={`Quantity for ${productName}`}
    >
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        disabled={value <= 1}
        aria-label={`Decrease ${productName} quantity`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-lg font-bold text-brand-deep transition hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-35"
      >
        −
      </button>
      <span className="min-w-10 px-1 text-center text-sm font-bold tabular-nums text-foreground">
        {value}
      </span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        disabled={value >= 99}
        aria-label={`Increase ${productName} quantity`}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-lg font-bold text-brand-deep transition hover:bg-brand-soft disabled:cursor-not-allowed disabled:opacity-35"
      >
        +
      </button>
    </div>
  );
}

export default function CartPage() {
  const { items, itemCount, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const { t, regionInfo } = useLocale();
  const [previewImage, setPreviewImage] = useState<{ src: string; alt: string } | null>(
    null,
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-10 lg:px-8">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl font-bold text-brand-deep sm:text-3xl md:text-4xl">Your Cart</h1>
        <p className="mt-2 text-muted">
          {items.length === 0
            ? "Review your electronics before checkout."
            : `${itemCount} item${itemCount === 1 ? "" : "s"} in your cart — use + / − to change quantity.`}
        </p>
      </div>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-surface px-6 py-16 text-center">
          <p className="text-lg font-medium text-foreground">{t("emptyCart")}</p>
          <p className="mt-2 text-muted">{regionInfo.shippingNote}</p>
          <Link
            href="/shop#devices"
            className="mt-6 inline-flex rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white hover:bg-accent-hover"
          >
            {t("continueShopping")}
          </Link>
        </div>
      ) : (
        <>
          <div className="grid gap-6 pb-[calc(var(--cart-cta-h)+1rem)] sm:gap-8 md:pb-0 md:grid-cols-[1.35fr_0.85fr]">
            <div className="space-y-4">
              {items.map((item) => {
                const lineTotal = item.product.price * item.quantity;
                return (
                  <article
                    key={item.product.id}
                    className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-4 sm:flex-row sm:items-center"
                  >
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImage({
                          src: item.product.image,
                          alt: item.product.name,
                        })
                      }
                      className="relative h-28 w-full overflow-hidden rounded-xl bg-[#eef1f7] sm:h-24 sm:w-24"
                      aria-label={`View ${item.product.name}`}
                    >
                      <Image
                        {...mediaImageProps(item.product.image)}
                        alt={item.product.name}
                        fill
                        sizes="96px"
                        className="object-cover"
                      />
                    </button>

                    <div className="min-w-0 flex-1">
                      <Link
                        href={`/product/${item.product.slug}`}
                        className="font-semibold text-foreground hover:text-brand"
                      >
                        {item.product.name}
                      </Link>
                      <p className="mt-1 text-sm text-muted">
                        {formatPrice(item.product.price)} each
                      </p>

                      <div className="mt-3 flex flex-wrap items-center gap-3">
                        <QuantityStepper
                          value={item.quantity}
                          productName={item.product.name}
                          onChange={(next) => updateQuantity(item.product.id, next)}
                        />
                        <button
                          type="button"
                          onClick={() => removeItem(item.product.id)}
                          className="text-sm font-semibold text-[#c62828] hover:underline"
                        >
                          Remove
                        </button>
                      </div>
                    </div>

                    <div className="sm:text-right">
                      <p className="text-xs font-medium uppercase tracking-wide text-muted">
                        Line total
                      </p>
                      <p className="text-lg font-bold text-brand">{formatPrice(lineTotal)}</p>
                    </div>
                  </article>
                );
              })}

              <button
                type="button"
                onClick={clearCart}
                className="text-sm font-medium text-muted hover:text-accent"
              >
                Clear cart
              </button>
            </div>

            <aside className="hidden h-fit rounded-3xl border border-border bg-surface p-5 shadow-sm md:sticky md:top-28 md:block md:p-6">
              <h2 className="text-xl font-bold text-brand-deep">{t("orderSummary")}</h2>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex justify-between text-muted">
                  <span>Items</span>
                  <span>{itemCount}</span>
                </div>
                <div className="flex justify-between text-muted">
                  <span>{t("subtotal")}</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>
                <p className="text-xs text-muted">{regionInfo.deliveryHint}</p>
              </div>
              <div className="mt-4 flex justify-between border-t border-border pt-4 text-lg font-bold">
                <span>{t("total")}</span>
                <span className="text-brand">{formatPrice(subtotal)}</span>
              </div>
              <Link
                href="/checkout"
                className="mt-6 flex w-full items-center justify-center rounded-full bg-accent py-3 text-sm font-semibold text-white transition hover:bg-accent-hover"
              >
                {t("proceedCheckout")}
              </Link>
              <Link
                href="/shop#devices"
                className="mt-3 block text-center text-sm font-medium text-brand hover:underline"
              >
                {t("keepShopping")}
              </Link>
            </aside>
          </div>
        </>
      )}

      <ImageLightbox
        images={previewImage ? [previewImage.src] : []}
        alt={previewImage?.alt ?? "Cart item"}
        open={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
      />
    </div>
  );
}
