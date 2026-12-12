"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useInstallmentPhones } from "@/components/InstallmentCatalogProvider";
import {
  DEFAULT_INSTALLMENT_PERIOD_ID,
  INSTALLMENT_PERIODS,
  calculateInstallment,
  getRequiredDownPayment,
  getRequiredDownPercent,
  groupPhonesBySeries,
  type InstallmentPhone,
} from "@/data/installments";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";

export function InstallmentCalculator({
  initialPhoneId,
  initialPrice,
  onPlanChange,
}: {
  initialPhoneId?: string;
  initialPrice?: number;
  onPlanChange?: (summary: {
    phoneId: string;
    downPayment: number;
    periodId: string;
    text: string;
  }) => void;
}) {
  const installmentPhones = useInstallmentPhones();
  const groups = useMemo(() => groupPhonesBySeries(installmentPhones), [installmentPhones]);
  const resolvedInitialId =
    initialPhoneId && installmentPhones.some((phone) => phone.id === initialPhoneId)
      ? initialPhoneId
      : installmentPhones[0]?.id || "";

  const [phoneId, setPhoneId] = useState(resolvedInitialId);
  const catalogPhone = installmentPhones.find((item) => item.id === phoneId) ?? installmentPhones[0];
  const effectivePrice =
    initialPrice && initialPrice > 0 && phoneId === resolvedInitialId
      ? initialPrice
      : catalogPhone?.price ?? 0;

  const selectedPhone: InstallmentPhone | undefined = catalogPhone
    ? { ...catalogPhone, price: effectivePrice }
    : undefined;

  const requiredDown = selectedPhone ? getRequiredDownPayment(selectedPhone) : 0;
  const [downPayment, setDownPayment] = useState(requiredDown);
  const [periodId, setPeriodId] = useState(DEFAULT_INSTALLMENT_PERIOD_ID);

  useEffect(() => {
    if (!resolvedInitialId) return;
    setPhoneId(resolvedInitialId);
    const next = installmentPhones.find((item) => item.id === resolvedInitialId);
    if (!next) return;
    const priced = {
      ...next,
      price: initialPrice && initialPrice > 0 ? initialPrice : next.price,
    };
    setDownPayment(getRequiredDownPayment(priced));
  }, [resolvedInitialId, initialPrice]);

  const result = useMemo(() => {
    if (!selectedPhone) return null;
    return calculateInstallment({
      phone: selectedPhone,
      downPayment,
      periodId,
      enforceMinimumDown: false,
    });
  }, [selectedPhone, downPayment, periodId]);

  const validResult = useMemo(() => {
    if (!selectedPhone || downPayment < getRequiredDownPayment(selectedPhone)) return null;
    return calculateInstallment({
      phone: selectedPhone,
      downPayment,
      periodId,
      enforceMinimumDown: true,
    });
  }, [selectedPhone, downPayment, periodId]);

  function selectPhone(nextId: string) {
    const next = installmentPhones.find((item) => item.id === nextId);
    if (!next) return;
    setPhoneId(next.id);
    const minDown = getRequiredDownPayment(next);
    setDownPayment(minDown);
    onPlanChange?.({
      phoneId: next.id,
      downPayment: minDown,
      periodId,
      text: `${next.name}: ${getRequiredDownPercent(next)}% down (${formatPrice(minDown)})`,
    });
  }

  if (!selectedPhone || !result) {
    return <p className="text-sm text-muted">No installment phones configured.</p>;
  }

  const downValid = downPayment >= result.downPaymentRequired;
  const weekPeriods = INSTALLMENT_PERIODS.filter((period) => period.unit === "week");
  const monthPeriods = INSTALLMENT_PERIODS.filter((period) => period.unit === "month");
  const periodText = validResult
    ? `${validResult.period.payments} ${validResult.period.unit}${
        validResult.period.payments === 1 ? "" : "s"
      }`
    : "";
  const usingStorePrice = effectivePrice !== catalogPhone?.price;

  return (
    <div className="space-y-5">
      <div>
        <label htmlFor="installment-phone" className="mb-1.5 block text-sm font-medium text-foreground">
          Choose iPhone <span className="text-red-500">*</span>
        </label>
        <select
          id="installment-phone"
          value={phoneId}
          onChange={(event) => selectPhone(event.target.value)}
          className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
        >
          {groups.map(([series, phones]) => (
            <optgroup key={series} label={`iPhone ${series}`}>
              {phones.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {formatPrice(item.price)} · {getRequiredDownPercent(item)}% down
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="product-price" className="mb-1.5 block text-sm font-medium text-foreground">
            Product price <span className="text-red-500">*</span>
          </label>
          <input
            id="product-price"
            readOnly
            value={formatPrice(selectedPhone.price)}
            className="w-full rounded-xl border border-border bg-brand-soft px-3 py-2.5 text-sm font-semibold text-brand-deep outline-none"
          />
          {usingStorePrice ? (
            <p className="mt-1.5 text-xs text-muted">Using product page price for this plan.</p>
          ) : null}
        </div>
        <div>
          <label htmlFor="down-payment" className="mb-1.5 block text-sm font-medium text-foreground">
            Down payment <span className="text-red-500">*</span>
          </label>
          <input
            id="down-payment"
            type="number"
            min={result.downPaymentRequired}
            max={selectedPhone.price}
            step={1000}
            value={downPayment}
            placeholder="Enter down payment"
            onChange={(event) => setDownPayment(Number(event.target.value) || 0)}
            className={cn(
              "w-full rounded-xl border bg-background px-3 py-2.5 text-sm outline-none focus:border-[#c62828]",
              downValid ? "border-border" : "border-red-400",
            )}
          />
          {!downValid ? (
            <p className="mt-1.5 text-xs font-medium text-red-600">
              Minimum down is {formatPrice(result.downPaymentRequired)} (
              {result.downPercentRequired}%).
            </p>
          ) : (
            <p className="mt-1.5 text-xs text-muted">
              Min {result.downPercentRequired}% · you entered{" "}
              {selectedPhone.price > 0
                ? ((downPayment / selectedPhone.price) * 100).toFixed(1)
                : "0"}
              %
            </p>
          )}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-foreground">
          Installment period <span className="text-red-500">*</span>
        </p>
        <div className="space-y-3">
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              Weekly (B weeks)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {weekPeriods.map((period) => (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => setPeriodId(period.id)}
                  className={cn(
                    "rounded-lg border px-2 py-2.5 text-center text-xs font-semibold transition sm:text-sm",
                    periodId === period.id
                      ? "border-[#c62828] bg-[#fdecea] text-[#b71c1c]"
                      : "border-[#ef9a9a] bg-white text-[#c62828] hover:bg-[#fdecea]",
                  )}
                >
                  {period.label}
                  <span className="mt-0.5 block text-[10px] font-medium opacity-80">
                    +{period.markupPercent}%
                  </span>
                </button>
              ))}
            </div>
          </div>
          <div>
            <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
              Monthly (B months)
            </p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {monthPeriods.map((period) => (
                <button
                  key={period.id}
                  type="button"
                  onClick={() => setPeriodId(period.id)}
                  className={cn(
                    "rounded-lg border px-2 py-2.5 text-center text-xs font-semibold transition sm:text-sm",
                    periodId === period.id
                      ? "border-[#c62828] bg-[#fdecea] text-[#b71c1c]"
                      : "border-[#ef9a9a] bg-white text-[#c62828] hover:bg-[#fdecea]",
                  )}
                >
                  {period.label}
                  <span className="mt-0.5 block text-[10px] font-medium opacity-80">
                    +{period.markupPercent}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {downValid && validResult ? (
        <div className="rounded-2xl border border-[#ef9a9a]/60 bg-[#fff8f7] p-4 text-sm leading-relaxed text-foreground sm:p-5">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#c62828]">Your plan</p>
          <p className="mt-2 text-base font-semibold text-brand-deep">
            {selectedPhone.name}: pay {formatPrice(validResult.downPayment)} now, then{" "}
            {formatPrice(validResult.installmentPayment)} {validResult.paymentLabel} for{" "}
            {periodText}
          </p>
          <p className="mt-2 text-sm text-muted">
            Remaining {formatPrice(validResult.remaining)} + {validResult.markupPercent}% period fee
            = {formatPrice(validResult.financedTotal)} financed.
          </p>
          <dl className="mt-4 grid gap-2 border-t border-[#ef9a9a]/50 pt-3 sm:grid-cols-2">
            <div className="flex justify-between gap-2 sm:block">
              <dt className="text-muted">Down payment</dt>
              <dd className="font-semibold">{formatPrice(validResult.downPayment)}</dd>
            </div>
            <div className="flex justify-between gap-2 sm:block">
              <dt className="text-muted">Period markup</dt>
              <dd className="font-semibold text-[#c62828]">{validResult.markupPercent}%</dd>
            </div>
            <div className="flex justify-between gap-2 sm:block">
              <dt className="text-muted capitalize">{validResult.paymentLabel} payment</dt>
              <dd className="text-lg font-bold text-[#c62828]">
                {formatPrice(validResult.installmentPayment)}
              </dd>
            </div>
            <div className="flex justify-between gap-2 sm:block">
              <dt className="text-muted">Total with down</dt>
              <dd className="font-semibold">{formatPrice(validResult.totalPaid)}</dd>
            </div>
          </dl>

          <div className="mt-4 flex flex-wrap gap-2">
            <Link
              href="#assistant"
              className="rounded-full bg-[#c62828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b71c1c]"
            >
              Ask installment chatbot
            </Link>
            <Link
              href="#top-up"
              className="rounded-full border border-border bg-white px-4 py-2 text-xs font-semibold text-brand-deep"
            >
              Switch to Top-up tool
            </Link>
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-red-200 bg-[#fff5f5] p-4 text-sm text-[#8a1c1c]">
          Enter at least {formatPrice(result.downPaymentRequired)} down payment (
          {result.downPercentRequired}%) to unlock a precise installment plan.
        </div>
      )}
    </div>
  );
}
