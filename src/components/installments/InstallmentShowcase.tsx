"use client";

import Link from "next/link";
import { useInstallmentPhones } from "@/components/InstallmentCatalogProvider";
import { getRequiredDownPercent } from "@/data/installments";
import { formatPrice } from "@/data/products";

const featuredIds = [
  "iphone-13-pro-max",
  "iphone-14-pro",
  "iphone-15",
  "iphone-16-pro",
  "iphone-17-pro-max",
  "iphone-18-pro",
];

export function InstallmentShowcase() {
  const installmentPhones = useInstallmentPhones();
  const featured = featuredIds
    .map((id) => installmentPhones.find((phone) => phone.id === id))
    .filter(Boolean)
    .slice(0, 6);
  const showcase =
    featured.length > 0
      ? featured
      : installmentPhones.slice(0, 6).map((phone) => phone);

  return (
    <section
      className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
      aria-labelledby="installments-heading"
    >
      <div className="overflow-hidden rounded-[1.75rem] border border-[#ef9a9a]/50 bg-gradient-to-br from-[#fff7f6] via-white to-[#f3f7fb] shadow-[0_16px_40px_rgba(198,40,40,0.08)]">
        <div className="grid gap-6 p-5 sm:p-7 lg:grid-cols-[1.05fr_0.95fr] lg:gap-8 lg:p-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-[#c62828]">
              Most viewed · Easy payments
            </p>
            <h2
              id="installments-heading"
              className="mt-2 text-2xl font-bold text-brand-deep sm:text-3xl"
            >
              iPhone installments
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted sm:text-base">
              Pay a down payment, then finish in B 4–16 weeks or B 1–4 months. Ask the chatbot or
              use the calculator in one tap.
            </p>

            <div className="mt-4 flex flex-wrap gap-2">
              <span className="rounded-full bg-[#fdecea] px-3 py-1.5 text-xs font-semibold text-[#b71c1c]">
                ≤ 13 Pro Max · 40% down
              </span>
              <span className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand-deep">
                14+ · 50% down
              </span>
              <span className="rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-foreground ring-1 ring-border">
                Weekly or monthly plans
              </span>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link
                href="/installments"
                className="inline-flex min-h-11 items-center justify-center rounded-full bg-[#c62828] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#b71c1c]"
              >
                Open installment calculator
              </Link>
              <Link
                href="/installments#top-up"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-[#c62828]/40 bg-white px-5 py-2.5 text-sm font-semibold text-[#c62828] transition hover:bg-[#fdecea]"
              >
                Top-up your iPhone
              </Link>
              <Link
                href="/installments#assistant"
                className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-white px-5 py-2.5 text-sm font-semibold text-brand-deep transition hover:bg-brand-soft"
              >
                Ask the chatbot
              </Link>
            </div>
          </div>

          <div>
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-muted">
              Popular phones for installment
            </p>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
              {showcase.map((phone) => {
                if (!phone) return null;
                const down = getRequiredDownPercent(phone);
                return (
                  <Link
                    key={phone.id}
                    href={`/installments?phone=${phone.id}`}
                    className="rounded-2xl border border-border bg-white p-3 transition hover:-translate-y-0.5 hover:border-[#ef9a9a] hover:shadow-md"
                  >
                    <p className="text-[11px] font-bold uppercase tracking-wide text-[#c62828]">
                      {down}% down
                    </p>
                    <p className="mt-1 line-clamp-2 text-sm font-semibold text-brand-deep">
                      {phone.name}
                    </p>
                    <p className="mt-1 text-xs text-muted">{formatPrice(phone.price)}</p>
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
