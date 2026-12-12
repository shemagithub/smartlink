"use client";

import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import { useLocale } from "@/components/LocaleProvider";
import { useToast } from "@/components/ToastProvider";
import type { Product } from "@/data/products";
import { cn } from "@/lib/utils";

type AddToCartButtonProps = {
  product: Product;
  className?: string;
  quantity?: number;
};

export function AddToCartButton({
  product,
  className,
  quantity = 1,
}: AddToCartButtonProps) {
  const { addItem } = useCart();
  const { t } = useLocale();
  const { pushToast } = useToast();
  const [added, setAdded] = useState(false);

  function handleClick() {
    addItem(product, quantity);
    setAdded(true);
    pushToast({
      message: `${product.name} — ${t("addedToCart")}`,
      actionHref: "/cart",
      actionLabel: t("viewCart"),
    });
    window.setTimeout(() => setAdded(false), 1600);
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      className={cn(
        "inline-flex items-center justify-center rounded-full bg-accent px-6 py-3 text-sm font-semibold text-white transition hover:bg-accent-hover",
        className,
      )}
    >
      {added ? t("addedToCart") : t("addToCart")}
    </button>
  );
}
