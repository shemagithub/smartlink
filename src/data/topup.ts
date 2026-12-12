import {
  findInstallmentPhone,
  installmentPhones,
  type InstallmentPhone,
} from "@/data/installments";
import { formatPrice } from "@/data/products";

export type ScratchCondition = "none" | "light" | "heavy";
export type PartsStatus = "genuine" | "unknown" | "replaced";

export type TopUpInput = {
  currentPhoneId: string;
  targetPhoneId: string;
  /** Year the customer bought / has owned the phone. */
  phoneYear: number;
  scratch: ScratchCondition;
  partsStatus: PartsStatus;
  capacityGb?: number | null;
};

export type TopUpAdjustment = {
  id: string;
  label: string;
  percent: number;
  amount: number;
};

export type TopUpQuote = {
  currentPhone: InstallmentPhone;
  targetPhone: InstallmentPhone;
  catalogCurrentPrice: number;
  catalogTargetPrice: number;
  baseTradeIn: number;
  adjustments: TopUpAdjustment[];
  tradeInValue: number;
  topUpCash: number;
  canUpgrade: boolean;
  surplus: number;
  summary: string;
  details: string[];
};

/** Expected release year by series — used to age the trade-in phone. */
export const SERIES_RELEASE_YEAR: Record<number, number> = {
  11: 2019,
  12: 2020,
  13: 2021,
  14: 2022,
  15: 2023,
  16: 2024,
  17: 2025,
  18: 2026,
};

const SCRATCH_PERCENT: Record<ScratchCondition, number> = {
  none: 0,
  light: -10,
  heavy: -22,
};

const PARTS_PERCENT: Record<PartsStatus, number> = {
  genuine: 0,
  unknown: -15,
  replaced: -28,
};

/** Used phones are valued below full catalog sell price before condition cuts. */
export const USED_BASE_PERCENT = 78;

export const CAPACITY_OPTIONS = [64, 128, 256, 512, 1024] as const;

export const CURRENT_YEAR = new Date().getFullYear();

export function scratchLabel(value: ScratchCondition) {
  switch (value) {
    case "none":
      return "No scratches / clean body";
    case "light":
      return "Light scratches";
    case "heavy":
      return "Heavy scratches / dents";
  }
}

export function partsLabel(value: PartsStatus) {
  switch (value) {
    case "genuine":
      return "Genuine Apple parts";
    case "unknown":
      return "Unknown part warning";
    case "replaced":
      return "Replaced / non-genuine part";
  }
}

function roundMoney(value: number) {
  return Math.round(value);
}

function clampNonNegative(value: number) {
  return Math.max(0, roundMoney(value));
}

export function calculateTopUp(
  input: TopUpInput,
  catalog: InstallmentPhone[] = installmentPhones,
): TopUpQuote | null {
  const currentPhone =
    catalog.find((phone) => phone.id === input.currentPhoneId) ?? null;
  const targetPhone =
    catalog.find((phone) => phone.id === input.targetPhoneId) ?? null;
  if (!currentPhone || !targetPhone) return null;

  const catalogCurrentPrice = currentPhone.price;
  const catalogTargetPrice = targetPhone.price;
  const baseTradeIn = clampNonNegative((catalogCurrentPrice * USED_BASE_PERCENT) / 100);

  const adjustments: TopUpAdjustment[] = [];

  const scratchPercent = SCRATCH_PERCENT[input.scratch];
  if (scratchPercent !== 0) {
    adjustments.push({
      id: "scratch",
      label: scratchLabel(input.scratch),
      percent: scratchPercent,
      amount: roundMoney((baseTradeIn * scratchPercent) / 100),
    });
  }

  const partsPercent = PARTS_PERCENT[input.partsStatus];
  if (partsPercent !== 0) {
    adjustments.push({
      id: "parts",
      label: partsLabel(input.partsStatus),
      percent: partsPercent,
      amount: roundMoney((baseTradeIn * partsPercent) / 100),
    });
  }

  const releaseYear = SERIES_RELEASE_YEAR[currentPhone.series] ?? currentPhone.series + 2008;
  const safeYear = Math.min(Math.max(input.phoneYear, releaseYear - 1), CURRENT_YEAR);
  // phoneYear = year bought / owned-from → older ownership year = more age cut.
  const yearsOwned = Math.max(0, CURRENT_YEAR - safeYear);
  const agePercent = -(Math.min(yearsOwned, 6) * 4);
  if (agePercent !== 0) {
    adjustments.push({
      id: "year",
      label: `Owned since ${safeYear} (${yearsOwned} yr age)`,
      percent: agePercent,
      amount: roundMoney((baseTradeIn * agePercent) / 100),
    });
  }

  if (input.capacityGb && input.capacityGb >= 256) {
    const bump = input.capacityGb >= 512 ? 4 : 2;
    adjustments.push({
      id: "capacity",
      label:
        input.capacityGb >= 1024
          ? "1 TB storage bump"
          : `${input.capacityGb} GB storage bump`,
      percent: bump,
      amount: roundMoney((baseTradeIn * bump) / 100),
    });
  }

  const adjustmentTotal = adjustments.reduce((sum, item) => sum + item.amount, 0);
  const tradeInValue = clampNonNegative(baseTradeIn + adjustmentTotal);
  const rawDiff = catalogTargetPrice - tradeInValue;
  const topUpCash = Math.max(0, rawDiff);
  const surplus = Math.max(0, -rawDiff);
  const canUpgrade = catalogTargetPrice > 0;

  const details = [
    `Your ${currentPhone.name} catalog price: ${formatPrice(catalogCurrentPrice)}.`,
    `Used base trade-in (${USED_BASE_PERCENT}%): ${formatPrice(baseTradeIn)}.`,
    ...adjustments.map((item) => {
      const signedAmount =
        item.amount === 0
          ? formatPrice(0)
          : `${item.amount > 0 ? "+" : "-"}${formatPrice(Math.abs(item.amount))}`;
      return `${item.label}: ${item.percent > 0 ? "+" : ""}${item.percent}% (${signedAmount}).`;
    }),
    `Estimated trade-in value: ${formatPrice(tradeInValue)}.`,
    `Wanted phone ${targetPhone.name}: ${formatPrice(catalogTargetPrice)}.`,
  ];

  if (topUpCash > 0) {
    details.push(
      `Cash to add (top-up): ${formatPrice(topUpCash)} to move from ${currentPhone.name} to ${targetPhone.name}.`,
    );
  } else if (surplus > 0) {
    details.push(
      `Your phone covers the upgrade with about ${formatPrice(surplus)} remaining value — confirm final cash with the store.`,
    );
  } else {
    details.push(`Your trade-in roughly matches ${targetPhone.name}. Confirm final amount in store.`);
  }

  const summary =
    topUpCash > 0
      ? `Trade in ${currentPhone.name} (~${formatPrice(tradeInValue)}) and add ${formatPrice(topUpCash)} to get ${targetPhone.name}.`
      : surplus > 0
        ? `Trade in ${currentPhone.name} (~${formatPrice(tradeInValue)}) for ${targetPhone.name} with ~${formatPrice(surplus)} value left.`
        : `Trade in ${currentPhone.name} (~${formatPrice(tradeInValue)}) for ${targetPhone.name} at about even value.`;

  return {
    currentPhone,
    targetPhone,
    catalogCurrentPrice,
    catalogTargetPrice,
    baseTradeIn,
    adjustments,
    tradeInValue,
    topUpCash,
    canUpgrade,
    surplus,
    summary,
    details,
  };
}

export function parseTopUpPhone(query: string) {
  return findInstallmentPhone(query);
}

export function phonesNewerThan(series: number) {
  return installmentPhones.filter((phone) => phone.series > series);
}

export function phonesForSelect() {
  return installmentPhones;
}
