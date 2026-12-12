"use client";

import Link from "next/link";

export function InternationalBanner({
  title,
  hint,
}: {
  title: string;
  hint: string;
}) {
  return (
    <section className="border-b border-border bg-brand-soft">
      <div className="sl-width flex items-center gap-2 py-1.5 sm:gap-3 sm:py-2.5">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-brand-deep sm:text-sm">
            {title}
            <span className="hidden font-normal text-muted sm:inline"> · {hint}</span>
          </p>
          <p className="mt-0.5 truncate text-[11px] text-muted sm:hidden">{hint}</p>
        </div>
        <p className="hidden shrink-0 text-[11px] text-muted md:block">
          Local delivery & office pickup in Kigali
        </p>
        <Link
          href="/installments"
          className="shrink-0 rounded-full bg-[#c62828] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white sm:px-3 sm:text-xs"
        >
          Installments
        </Link>
      </div>
    </section>
  );
}
