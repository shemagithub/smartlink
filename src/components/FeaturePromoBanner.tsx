import Link from "next/link";

export function FeaturePromoBanner({
  compact = false,
}: {
  compact?: boolean;
}) {
  return (
    <section
      className={
        compact
          ? "mb-6 overflow-hidden rounded-2xl border border-[#ef9a9a]/40 bg-gradient-to-r from-[#fff8f7] via-white to-[#f3f7fb]"
          : "mx-auto mb-2 max-w-7xl px-4 sm:px-6 lg:px-8"
      }
      aria-label="SmartLink payment tools"
    >
      <div
        className={
          compact
            ? "grid gap-3 p-4 sm:grid-cols-[1fr_auto] sm:items-center sm:p-5"
            : "overflow-hidden rounded-2xl border border-[#ef9a9a]/40 bg-gradient-to-r from-[#fff8f7] via-white to-[#f3f7fb] p-4 sm:grid sm:grid-cols-[1fr_auto] sm:items-center sm:gap-4 sm:p-5"
        }
      >
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#c62828]">
            Most used tools
          </p>
          <p className="mt-1 text-sm font-semibold text-brand-deep sm:text-base">
            Pay by installment or top-up your old iPhone for a newer one
          </p>
          <p className="mt-1 text-xs text-muted sm:text-sm">
            Calculator · chatbot · trade-in quote with About + Parts screenshots
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href="/installments"
            className="inline-flex rounded-full bg-[#c62828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b71c1c]"
          >
            Installment plans
          </Link>
          <Link
            href="/installments#top-up"
            className="inline-flex rounded-full border border-border bg-white px-4 py-2 text-xs font-semibold text-brand-deep hover:bg-brand-soft"
          >
            Top-up price
          </Link>
        </div>
      </div>
    </section>
  );
}
