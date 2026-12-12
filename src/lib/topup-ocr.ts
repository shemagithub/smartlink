import { findInstallmentPhone, installmentPhones } from "@/data/installments";
import { CAPACITY_OPTIONS, SERIES_RELEASE_YEAR, type PartsStatus } from "@/data/topup";

export type AboutOcrResult = {
  phoneId: string | null;
  phoneName: string | null;
  capacityGb: number | null;
  phoneYear: number | null;
  rawText: string;
  notes: string[];
};

export type PartsOcrResult = {
  partsStatus: PartsStatus | null;
  rawText: string;
  notes: string[];
};

function normalizeOcrText(text: string) {
  return text
    .replace(/\u00a0/g, " ")
    .replace(/[|]/g, "I")
    .replace(/\s+/g, " ")
    .trim();
}

function normalizeModelBlob(text: string) {
  return text
    .toLowerCase()
    .replace(/iph0ne|iphane|iphne/g, "iphone")
    .replace(/pro\s*max|promax|pro-max/g, "pro max")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractCapacityGb(text: string): number | null {
  const lower = text.toLowerCase();

  const capacityLine = lower.match(
    /capacit(?:y|ies)?\s*[:\-]?\s*(\d+(?:\.\d+)?)\s*(t(?:b|era)?|g(?:b)?)\b/,
  );
  if (capacityLine) {
    const n = Number(capacityLine[1]);
    const unit = capacityLine[2];
    if (/^t/.test(unit)) {
      const tb = Math.round(n * 1024);
      return tb >= 1000 ? 1024 : null;
    }
    if (CAPACITY_OPTIONS.includes(n as (typeof CAPACITY_OPTIONS)[number])) return n;
  }

  const tb = lower.match(/\b(\d+(?:\.\d+)?)\s*t(?:b|era)\b/);
  if (tb) {
    const value = Math.round(Number(tb[1]) * 1024);
    if (value >= 1000) return 1024;
  }

  // Require GB/TB unit — bare numbers like 256 from photos count are ignored.
  const gb = lower.match(/\b(64|128|256|512|1024)\s*g(?:b)?\b/);
  if (gb) return Number(gb[1]);

  return null;
}

function extractPhoneId(text: string): { id: string; name: string } | null {
  const blob = normalizeModelBlob(text);

  const ranked = [...installmentPhones].sort((a, b) => b.name.length - a.name.length);
  for (const phone of ranked) {
    const name = normalizeModelBlob(phone.name);
    if (blob.includes(name)) {
      return { id: phone.id, name: phone.name };
    }
  }

  const match = blob.match(/\biphone\s*(1[1-8]|[2-9]\d)\s*(pro\s*max|pro|plus|mini)?\b/);
  if (match) {
    const series = Number(match[1]);
    const tier = (match[2] || "").replace(/\s+/g, " ").trim();
    const guess = ["iphone", String(series), tier].filter(Boolean).join(" ");
    const found = findInstallmentPhone(guess);
    if (found) return { id: found.id, name: found.name };
  }

  const modelName = blob.match(/model\s*name\s+(iphone\s*[a-z0-9\s]{1,30})/);
  if (modelName) {
    const found = findInstallmentPhone(modelName[1]);
    if (found) return { id: found.id, name: found.name };
  }

  return null;
}

function extractYear(text: string, series: number | null): number | null {
  const release = series != null ? SERIES_RELEASE_YEAR[series] : null;
  // Prefer release year for About screens — OCR often picks warranty / iOS years.
  if (release) return release;

  const years = [...text.matchAll(/\b(20(?:1[9]|2[0-9]))\b/g)].map((m) => Number(m[1]));
  const current = new Date().getFullYear();
  const plausible = years.filter((year) => year <= current && year >= 2019);
  if (!plausible.length) return null;
  return Math.min(...plausible);
}

export function parseAboutScreenshotText(raw: string): AboutOcrResult {
  const text = normalizeOcrText(raw);
  const notes: string[] = [];
  const phone = extractPhoneId(text);
  const capacityGb = extractCapacityGb(text);
  const series = phone
    ? installmentPhones.find((item) => item.id === phone.id)?.series ?? null
    : null;
  const phoneYear = extractYear(text, series);

  if (phone) notes.push(`Detected model: ${phone.name}`);
  else notes.push("Could not detect iPhone model — pick it manually.");

  if (capacityGb) {
    notes.push(`Detected capacity: ${capacityGb >= 1024 ? "1 TB" : `${capacityGb} GB`}`);
  } else {
    notes.push("Could not detect capacity — pick it manually.");
  }

  if (phoneYear) {
    notes.push(
      series != null
        ? `Suggested year: ${phoneYear} (model release year — adjust if you bought later)`
        : `Suggested year: ${phoneYear}`,
    );
  }

  return {
    phoneId: phone?.id ?? null,
    phoneName: phone?.name ?? null,
    capacityGb,
    phoneYear,
    rawText: text,
    notes,
  };
}

export function parsePartsScreenshotText(raw: string): PartsOcrResult {
  const text = normalizeOcrText(raw);
  const lower = text.toLowerCase();
  const notes: string[] = [];

  let partsStatus: PartsStatus | null = null;

  if (
    /unknown\s*part/.test(lower) ||
    /part\s*unknown/.test(lower) ||
    (/\bunknown\b/.test(lower) && /display|battery|camera|face\s*id|rear|front/.test(lower))
  ) {
    partsStatus = "unknown";
    notes.push('Detected “Unknown Part” warning.');
  } else if (
    /used\s*part|non[-\s]?genuine|not\s*genuine|third[-\s]?party|replaced\s*part|unverified/.test(
      lower,
    )
  ) {
    partsStatus = "replaced";
    notes.push("Detected replaced / non-genuine part wording.");
  } else if (/genuine\s*apple\s*part|apple\s*genuine\s*part/.test(lower)) {
    partsStatus = "genuine";
    notes.push("Detected Genuine Apple Part.");
  }

  if (!partsStatus) {
    notes.push("Could not read parts status clearly — pick it manually.");
  }

  return { partsStatus, rawText: text, notes };
}

export async function readImageText(file: File): Promise<string> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng");
  try {
    const {
      data: { text },
    } = await worker.recognize(file);
    return text || "";
  } finally {
    await worker.terminate();
  }
}
