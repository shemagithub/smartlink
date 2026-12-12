export type InstallmentPhone = {
  id: string;
  name: string;
  series: number;
  price: number;
};

/** Prices in RWF (k = 1,000 · M = 1,000,000). */
export const installmentPhones: InstallmentPhone[] = [
  { id: "iphone-11", name: "iPhone 11", series: 11, price: 330_000 },
  { id: "iphone-11-pro", name: "iPhone 11 Pro", series: 11, price: 400_000 },
  { id: "iphone-11-pro-max", name: "iPhone 11 Pro Max", series: 11, price: 450_000 },
  { id: "iphone-12", name: "iPhone 12", series: 12, price: 400_000 },
  { id: "iphone-12-pro", name: "iPhone 12 Pro", series: 12, price: 500_000 },
  { id: "iphone-12-pro-max", name: "iPhone 12 Pro Max", series: 12, price: 650_000 },
  { id: "iphone-13", name: "iPhone 13", series: 13, price: 500_000 },
  { id: "iphone-13-pro", name: "iPhone 13 Pro", series: 13, price: 700_000 },
  { id: "iphone-13-pro-max", name: "iPhone 13 Pro Max", series: 13, price: 850_000 },
  { id: "iphone-14", name: "iPhone 14", series: 14, price: 700_000 },
  { id: "iphone-14-pro", name: "iPhone 14 Pro", series: 14, price: 950_000 },
  { id: "iphone-14-pro-max", name: "iPhone 14 Pro Max", series: 14, price: 1_000_000 },
  { id: "iphone-15", name: "iPhone 15", series: 15, price: 950_000 },
  { id: "iphone-15-pro", name: "iPhone 15 Pro", series: 15, price: 1_200_000 },
  { id: "iphone-15-pro-max", name: "iPhone 15 Pro Max", series: 15, price: 1_300_000 },
  { id: "iphone-16", name: "iPhone 16", series: 16, price: 1_100_000 },
  { id: "iphone-16-pro", name: "iPhone 16 Pro", series: 16, price: 1_300_000 },
  { id: "iphone-16-pro-max", name: "iPhone 16 Pro Max", series: 16, price: 1_500_000 },
  { id: "iphone-17", name: "iPhone 17", series: 17, price: 1_500_000 },
  { id: "iphone-17-pro", name: "iPhone 17 Pro", series: 17, price: 1_900_000 },
  { id: "iphone-17-pro-max", name: "iPhone 17 Pro Max", series: 17, price: 2_500_000 },
  { id: "iphone-18-pro", name: "iPhone 18 Pro", series: 18, price: 3_000_000 },
  { id: "iphone-18-pro-max", name: "iPhone 18 Pro Max", series: 18, price: 3_300_000 },
];

export type InstallmentPeriodUnit = "week" | "month";

export type InstallmentPeriodOption = {
  id: string;
  /** Label shown on calculator chips, matching the store calculator. */
  label: string;
  unit: InstallmentPeriodUnit;
  /** Number of payments in this plan. */
  payments: number;
  /**
   * Flat markup applied to the remaining balance for this period.
   * Verified from store calculator screenshots:
   * 4 weeks / 1 month → 40%
   * 8 weeks / 2 months → 50%
   * 12 weeks / 3 months → 60%
   * 16 weeks / 4 months → 70%
   */
  markupPercent: number;
};

/** Periods + markup rates from the SmartLink installment calculator. */
export const INSTALLMENT_PERIODS: InstallmentPeriodOption[] = [
  { id: "b-4-weeks", label: "B 4 weeks", unit: "week", payments: 4, markupPercent: 40 },
  { id: "b-8-weeks", label: "B 8 weeks", unit: "week", payments: 8, markupPercent: 50 },
  { id: "b-12-weeks", label: "B 12 weeks", unit: "week", payments: 12, markupPercent: 60 },
  { id: "b-16-weeks", label: "B 16 weeks", unit: "week", payments: 16, markupPercent: 70 },
  { id: "b-1-month", label: "B 1 month", unit: "month", payments: 1, markupPercent: 40 },
  { id: "b-2-month", label: "B 2 month", unit: "month", payments: 2, markupPercent: 50 },
  { id: "b-3-month", label: "B 3 month", unit: "month", payments: 3, markupPercent: 60 },
  { id: "b-4-month", label: "B 4 month", unit: "month", payments: 4, markupPercent: 70 },
];

export const DEFAULT_INSTALLMENT_PERIOD_ID = "b-4-weeks";

/**
 * iPhone 13 Pro Max and older → 40% down
 * iPhone 14 and newer → 50% down
 */
export function getRequiredDownPercent(phone: InstallmentPhone) {
  return phone.series >= 14 ? 50 : 40;
}

export function getRequiredDownPayment(phone: InstallmentPhone) {
  return Math.round((phone.price * getRequiredDownPercent(phone)) / 100);
}

export function getPeriodById(periodId: string) {
  return INSTALLMENT_PERIODS.find((period) => period.id === periodId) ?? null;
}

export function findPeriodFromText(input: string) {
  const q = input.trim().toLowerCase().replace(/\s+/g, " ");
  if (!q) return null;

  const exact = INSTALLMENT_PERIODS.find(
    (period) =>
      period.id === q ||
      period.label.toLowerCase() === q ||
      period.label.toLowerCase().replace(/^b\s+/, "") === q.replace(/^b\s+/, ""),
  );
  if (exact) return exact;

  const weeks = q.match(/\b(\d+)\s*weeks?\b/);
  if (weeks) {
    const count = Number(weeks[1]);
    return INSTALLMENT_PERIODS.find((period) => period.unit === "week" && period.payments === count) ?? null;
  }

  const months = q.match(/\b(\d+)\s*months?\b/);
  if (months) {
    const count = Number(months[1]);
    return INSTALLMENT_PERIODS.find((period) => period.unit === "month" && period.payments === count) ?? null;
  }

  return null;
}

export type InstallmentBreakdown = {
  phone: InstallmentPhone;
  period: InstallmentPeriodOption;
  downPercentRequired: number;
  downPaymentRequired: number;
  downPayment: number;
  downPaymentRatio: number;
  remaining: number;
  remainingRatio: number;
  financedTotal: number;
  markupPercent: number;
  markupAmount: number;
  installmentPayment: number;
  paymentLabel: string;
  totalPaid: number;
  summary: string;
};

/**
 * Store calculator algorithm:
 * 1. remaining = price - downPayment
 * 2. financedTotal = remaining × (1 + periodMarkup%)
 * 3. installmentPayment = financedTotal / numberOfPayments
 *
 * Pass enforceMinimumDown=true (default) to raise short downs to the required %.
 * Pass false to compute exactly what the user typed (UI can show invalid state).
 */
export function calculateInstallment({
  phone,
  downPayment,
  periodId,
  enforceMinimumDown = true,
}: {
  phone: InstallmentPhone;
  downPayment: number;
  periodId: string;
  enforceMinimumDown?: boolean;
}): InstallmentBreakdown {
  const period = getPeriodById(periodId) ?? getPeriodById(DEFAULT_INSTALLMENT_PERIOD_ID)!;
  const downPercentRequired = getRequiredDownPercent(phone);
  const downPaymentRequired = getRequiredDownPayment(phone);
  const roundedDown = Math.round(downPayment);
  const safeDown = enforceMinimumDown
    ? Math.max(downPaymentRequired, roundedDown)
    : Math.max(0, roundedDown);
  const cappedDown = Math.min(safeDown, phone.price);
  const remaining = Math.max(0, phone.price - cappedDown);
  const downPaymentRatio = phone.price > 0 ? (cappedDown / phone.price) * 100 : 0;
  const remainingRatio = phone.price > 0 ? (remaining / phone.price) * 100 : 0;
  const markupPercent = period.markupPercent;
  const markupAmount = Math.round((remaining * markupPercent) / 100);
  const financedTotal = remaining + markupAmount;
  const installmentPayment =
    period.payments > 0 ? Math.round((financedTotal / period.payments) * 100) / 100 : 0;
  const paymentLabel = period.unit === "week" ? "weekly" : "monthly";
  const periodText = `${period.payments} ${period.unit}${period.payments === 1 ? "" : "s"}`;

  const summary = `With a down payment of ${downPaymentRatio.toFixed(2)}%, remaining ${remainingRatio.toFixed(2)}% (${remaining.toFixed(2)}) is paid over ${periodText} at ${paymentLabel} ${installmentPayment.toFixed(2)}.`;

  return {
    phone,
    period,
    downPercentRequired,
    downPaymentRequired,
    downPayment: cappedDown,
    downPaymentRatio,
    remaining,
    remainingRatio,
    financedTotal,
    markupPercent,
    markupAmount,
    installmentPayment,
    paymentLabel,
    totalPaid: cappedDown + financedTotal,
    summary,
  };
}

export function findInstallmentPhone(
  query: string,
  catalog: InstallmentPhone[] = installmentPhones,
) {
  const q = query.trim().toLowerCase().replace(/\s+/g, " ");
  if (!q) return null;

  const normalized = q
    .replace(/promax|pro-mx|pro mx/g, "pro max")
    .replace(/\s+/g, " ")
    .trim();

  const byId = catalog.find((phone) => phone.id === normalized);
  if (byId) return byId;

  const exact = catalog.find((phone) => phone.name.toLowerCase() === normalized);
  if (exact) return exact;

  // Longest name first so "iPhone 15 Pro Max" wins over "iPhone 15".
  const ranked = [...catalog].sort(
    (a, b) => b.name.length - a.name.length || b.series - a.series,
  );

  for (const phone of ranked) {
    const name = phone.name.toLowerCase();
    if (normalized === name || normalized.includes(name)) return phone;
  }

  const pattern = normalized.match(
    /\biphone\s*(1[1-8]|[2-9]\d)\s*(pro\s*max|pro|plus|mini)?\b/,
  );
  if (pattern) {
    const series = Number(pattern[1]);
    const tier = (pattern[2] || "").replace(/\s+/g, " ").trim();
    const guess = ["iphone", String(series), tier].filter(Boolean).join(" ");
    return (
      catalog.find((phone) => phone.name.toLowerCase() === guess) ??
      catalog.find((phone) => {
        const name = phone.name.toLowerCase();
        return phone.series === series && (!tier || name.endsWith(tier));
      }) ??
      null
    );
  }

  return null;
}

export function groupPhonesBySeries(catalog: InstallmentPhone[] = installmentPhones) {
  const groups = new Map<number, InstallmentPhone[]>();
  for (const phone of catalog) {
    const list = groups.get(phone.series) ?? [];
    list.push(phone);
    groups.set(phone.series, list);
  }
  return Array.from(groups.entries()).sort((a, b) => a[0] - b[0]);
}

export function periodOptionsLabel() {
  return INSTALLMENT_PERIODS.map((period) => period.label).join(", ");
}
