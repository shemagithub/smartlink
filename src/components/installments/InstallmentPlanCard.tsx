"use client";

import Link from "next/link";
import { useFindInstallmentPhone } from "@/components/InstallmentCatalogProvider";
import {
  DEFAULT_INSTALLMENT_PERIOD_ID,
  calculateInstallment,
  getRequiredDownPercent,
} from "@/data/installments";
import { formatPrice } from "@/data/products";

export function InstallmentPlanCard({
  productName,
  productPrice,
}: {
  productName: string;
  productPrice: number;
}) {
  const findPhone = useFindInstallmentPhone();
  const matched = findPhone(productName);
  const phone =
    matched ??
    ({
      id: "custom",
      name: productName,
      series: /iphone\s*(1[4-9]|[2-9]\d)/i.test(productName) ? 14 : 13,
      price: productPrice,
    } as const);

  const pricedPhone = {
    ...phone,
    price: productPrice > 0 ? productPrice : phone.price,
  };

  const preview = calculateInstallment({
    phone: pricedPhone,
    downPayment: Math.round((pricedPhone.price * getRequiredDownPercent(pricedPhone)) / 100),
    periodId: DEFAULT_INSTALLMENT_PERIOD_ID,
  });

  const calcHref = matched
    ? `/installments?phone=${encodeURIComponent(matched.id)}&price=${pricedPhone.price}`
    : `/installments?price=${pricedPhone.price}`;

  return (
    <div className="mt-6 space-y-3">
      <div className="rounded-2xl border border-[#ef9a9a]/55 bg-[#fff8f7] p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#c62828]">
          Easy installment
        </p>
        <p className="mt-1 text-sm font-semibold text-brand-deep">
          From {formatPrice(preview.installmentPayment)} / week after{" "}
          {preview.downPercentRequired}% down
        </p>
        <p className="mt-1 text-xs text-muted">
          Example on B 4 weeks · remaining gets the period fee, then splits across the plan.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href={calcHref}
            className="inline-flex rounded-full bg-[#c62828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b71c1c]"
          >
            Calculate my plan
          </Link>
          <Link
            href="/installments#assistant"
            className="inline-flex rounded-full border border-[#ef9a9a] bg-white px-4 py-2 text-xs font-semibold text-[#c62828]"
          >
            Ask chatbot
          </Link>
        </div>
      </div>

      <div className="rounded-2xl border border-border bg-surface p-4 sm:p-5">
        <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">
          Top-up upgrade
        </p>
        <p className="mt-1 text-sm font-semibold text-brand-deep">
          Trade your current iPhone + cash for this model
        </p>
        <p className="mt-1 text-xs text-muted">
          Upload About + Parts & Service screenshots to estimate how much money to add.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <Link
            href={
              matched
                ? `/installments?target=${encodeURIComponent(matched.id)}#top-up`
                : "/installments#top-up"
            }
            className="inline-flex rounded-full bg-brand px-4 py-2 text-xs font-semibold text-white hover:opacity-90"
          >
            Get top-up price
          </Link>
          <Link
            href="/installments#top-up"
            className="inline-flex rounded-full border border-border bg-background px-4 py-2 text-xs font-semibold text-brand-deep"
          >
            How top-up works
          </Link>
        </div>
      </div>
    </div>
  );
}
