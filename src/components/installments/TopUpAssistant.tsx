"use client";

import Link from "next/link";
import { FormEvent, useMemo, useState } from "react";
import {
  CAPACITY_OPTIONS,
  CURRENT_YEAR,
  SERIES_RELEASE_YEAR,
  calculateTopUp,
  partsLabel,
  scratchLabel,
  type PartsStatus,
  type ScratchCondition,
} from "@/data/topup";
import { useInstallmentPhones } from "@/components/InstallmentCatalogProvider";
import { formatPrice } from "@/data/products";
import {
  parseAboutScreenshotText,
  parsePartsScreenshotText,
  readImageText,
} from "@/lib/topup-ocr";
import { cn } from "@/lib/utils";

const scratchOptions: { value: ScratchCondition; hint: string }[] = [
  { value: "none", hint: "Looks clean, no visible marks" },
  { value: "light", hint: "Small marks on body or screen edges" },
  { value: "heavy", hint: "Deep scratches, cracks, or dents" },
];

const partsOptions: { value: PartsStatus; hint: string }[] = [
  { value: "genuine", hint: "No warnings — Genuine Apple Part" },
  { value: "unknown", hint: 'Shows “Unknown Part” like the Display example' },
  { value: "replaced", hint: "Part replaced / not Apple genuine" },
];

function ScreenshotRow({
  title,
  pathHint,
  referenceSrc,
  referenceLabel,
  file,
  scanning,
  onFile,
}: {
  title: string;
  pathHint: string;
  referenceSrc: string;
  referenceLabel: string;
  file: File | null;
  scanning?: boolean;
  onFile: (file: File | null) => void;
}) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border bg-background px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <p className="text-sm font-semibold text-brand-deep">{title}</p>
          <span
            className={cn(
              "rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide",
              scanning
                ? "bg-amber-100 text-amber-900"
                : file
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-brand-soft text-brand",
            )}
          >
            {scanning ? "Reading…" : file ? "Added" : "Optional"}
          </span>
        </div>
        <p className="mt-0.5 text-xs text-muted">{pathHint}</p>
        <a
          href={referenceSrc}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-1 inline-flex text-xs font-semibold text-accent underline-offset-2 hover:underline"
        >
          {referenceLabel}
        </a>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {file ? (
          <span className="max-w-[160px] truncate text-xs text-muted" title={file.name}>
            {file.name}
          </span>
        ) : null}
        <label
          className={cn(
            "cursor-pointer rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-brand-deep transition hover:border-accent hover:bg-brand-soft",
            scanning && "pointer-events-none opacity-60",
          )}
        >
          {scanning ? "Reading…" : file ? "Change file" : "Upload"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={scanning}
            onChange={(event) => onFile(event.target.files?.[0] ?? null)}
          />
        </label>
        {file && !scanning ? (
          <button
            type="button"
            onClick={() => onFile(null)}
            className="text-xs font-semibold text-[#c62828] hover:underline"
          >
            Remove
          </button>
        ) : null}
      </div>
    </div>
  );
}

function whatsappLink(phone: string, message: string) {
  const digits = phone.replace(/\D/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function TopUpAssistant({
  initialTargetPhoneId,
  whatsappPhone,
  hideOuterIntro = false,
}: {
  initialTargetPhoneId?: string;
  whatsappPhone?: string;
  hideOuterIntro?: boolean;
}) {
  const installmentPhones = useInstallmentPhones();
  const [aboutShot, setAboutShot] = useState<File | null>(null);
  const [partsShot, setPartsShot] = useState<File | null>(null);
  const [scanningAbout, setScanningAbout] = useState(false);
  const [scanningParts, setScanningParts] = useState(false);
  const [ocrNotes, setOcrNotes] = useState<string[]>([]);
  const [currentPhoneId, setCurrentPhoneId] = useState(
    () => installmentPhones[5]?.id ?? installmentPhones[0]?.id ?? "iphone-12-pro-max",
  );
  const [targetPhoneId, setTargetPhoneId] = useState(() => {
    if (
      initialTargetPhoneId &&
      installmentPhones.some((phone) => phone.id === initialTargetPhoneId)
    ) {
      return initialTargetPhoneId;
    }
    return installmentPhones[10]?.id ?? installmentPhones[0]?.id ?? "iphone-14-pro";
  });
  const [capacityGb, setCapacityGb] = useState<number>(256);
  const [phoneYear, setPhoneYear] = useState(CURRENT_YEAR - 2);
  const [scratch, setScratch] = useState<ScratchCondition>("none");
  const [partsStatus, setPartsStatus] = useState<PartsStatus>("genuine");
  const [submitted, setSubmitted] = useState(false);
  const [stepError, setStepError] = useState<string | null>(null);

  const currentPhone = installmentPhones.find((phone) => phone.id === currentPhoneId);
  const releaseYear = currentPhone
    ? (SERIES_RELEASE_YEAR[currentPhone.series] ?? currentPhone.series + 2008)
    : 2020;

  const quote = useMemo(() => {
    if (!submitted) return null;
    return calculateTopUp(
      {
        currentPhoneId,
        targetPhoneId,
        phoneYear,
        scratch,
        partsStatus,
        capacityGb,
      },
      installmentPhones,
    );
  }, [
    submitted,
    currentPhoneId,
    targetPhoneId,
    phoneYear,
    scratch,
    partsStatus,
    capacityGb,
    installmentPhones,
  ]);

  function onCalculate(event: FormEvent) {
    event.preventDefault();
    setStepError(null);

    if (currentPhoneId === targetPhoneId) {
      setStepError("Choose a different iPhone you want to upgrade to.");
      setSubmitted(false);
      return;
    }

    setSubmitted(true);
  }

  function resetQuote() {
    setSubmitted(false);
    setStepError(null);
  }

  async function handleAboutUpload(file: File | null) {
    setAboutShot(file);
    resetQuote();
    if (!file) {
      setOcrNotes((notes) => notes.filter((note) => !note.startsWith("About:")));
      return;
    }

    setScanningAbout(true);
    try {
      const text = await readImageText(file);
      const parsed = parseAboutScreenshotText(text);
      if (parsed.phoneId) {
        setCurrentPhoneId(parsed.phoneId);
        const next = installmentPhones.find((phone) => phone.id === parsed.phoneId);
        if (next && !parsed.phoneYear) {
          setPhoneYear(SERIES_RELEASE_YEAR[next.series] ?? CURRENT_YEAR - 2);
        }
      }
      if (parsed.capacityGb) setCapacityGb(parsed.capacityGb);
      if (parsed.phoneYear) setPhoneYear(parsed.phoneYear);

      setOcrNotes((notes) => [
        ...notes.filter((note) => !note.startsWith("About:")),
        ...parsed.notes.map((note) => `About: ${note}`),
      ]);
    } catch {
      setOcrNotes((notes) => [
        ...notes.filter((note) => !note.startsWith("About:")),
        "About: Could not read this image. Fill the form manually.",
      ]);
    } finally {
      setScanningAbout(false);
    }
  }

  async function handlePartsUpload(file: File | null) {
    setPartsShot(file);
    resetQuote();
    if (!file) {
      setOcrNotes((notes) => notes.filter((note) => !note.startsWith("Parts:")));
      return;
    }

    setScanningParts(true);
    try {
      const text = await readImageText(file);
      const parsed = parsePartsScreenshotText(text);
      if (parsed.partsStatus) setPartsStatus(parsed.partsStatus);

      setOcrNotes((notes) => [
        ...notes.filter((note) => !note.startsWith("Parts:")),
        ...parsed.notes.map((note) => `Parts: ${note}`),
      ]);
    } catch {
      setOcrNotes((notes) => [
        ...notes.filter((note) => !note.startsWith("Parts:")),
        "Parts: Could not read this image. Choose parts status manually.",
      ]);
    } finally {
      setScanningParts(false);
    }
  }

  return (
    <div
      id={hideOuterIntro ? undefined : "top-up"}
      className="scroll-mt-28 overflow-hidden rounded-3xl border border-border bg-surface shadow-sm"
    >
      {!hideOuterIntro ? (
        <div className="border-b border-border bg-[linear-gradient(135deg,#06192d_0%,#0d3a66_55%,#c62828_140%)] px-5 py-5 text-white sm:px-6">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-white/70">
            Top-up assistant
          </p>
          <h2 className="mt-1 text-xl font-bold sm:text-2xl">Trade your iPhone + cash for a newer one</h2>
          <p className="mt-2 max-w-2xl text-sm text-white/85">
            Example: give your iPhone 12 Pro Max, add some money, and get an iPhone 14 Pro. Upload the
            same screenshots as the references below, answer a few questions, and we estimate how much
            cash you need to add.
          </p>
        </div>
      ) : null}

      <form onSubmit={onCalculate} className="space-y-6 p-5 sm:p-6">
        <section className="space-y-3">
          <div>
            <h3 className="text-base font-bold text-brand-deep">1. Screenshots (auto-fill)</h3>
            <p className="mt-1 text-sm text-muted">
              Upload <strong className="font-semibold text-foreground">Settings → General → About</strong> and{" "}
              <strong className="font-semibold text-foreground">Parts & Service History</strong>. We read the image and fill
              model, capacity, year, and parts status below. You can still edit anything.
            </p>
          </div>

          <div className="space-y-2">
            <ScreenshotRow
              title="Settings → General → About"
              pathHint="Auto-fills model, capacity, and year"
              referenceSrc="/topup/about-reference.png"
              referenceLabel="View About reference image"
              file={aboutShot}
              scanning={scanningAbout}
              onFile={handleAboutUpload}
            />
            <ScreenshotRow
              title="Parts & Service History"
              pathHint="Auto-fills Genuine / Unknown / Replaced status"
              referenceSrc="/topup/parts-service-reference.png"
              referenceLabel="View Parts & Service reference image"
              file={partsShot}
              scanning={scanningParts}
              onFile={handlePartsUpload}
            />
          </div>

          {scanningAbout || scanningParts ? (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Reading screenshot text… first scan may take a few seconds.
            </p>
          ) : null}

          {ocrNotes.length > 0 ? (
            <div className="rounded-xl border border-border bg-brand-soft px-3 py-2">
              <p className="text-xs font-semibold text-brand-deep">Auto-fill result</p>
              <ul className="mt-1 space-y-0.5 text-xs text-muted">
                {ocrNotes.map((note) => (
                  <li key={note}>• {note}</li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>

        <section className="space-y-4">
          <div>
            <h3 className="text-base font-bold text-brand-deep">2. Confirm form details</h3>
            <p className="mt-1 text-sm text-muted">
              Check the auto-filled fields, then set scratches and the iPhone you want.
            </p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-semibold text-brand-deep">Your current iPhone (top-up phone)</span>
              <select
                value={currentPhoneId}
                onChange={(event) => {
                  setCurrentPhoneId(event.target.value);
                  const next = installmentPhones.find((phone) => phone.id === event.target.value);
                  if (next) {
                    const year = SERIES_RELEASE_YEAR[next.series] ?? CURRENT_YEAR - 2;
                    setPhoneYear(year);
                  }
                  resetQuote();
                }}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 outline-none focus:border-accent"
              >
                {installmentPhones.map((phone) => (
                  <option key={phone.id} value={phone.id}>
                    {phone.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              <span className="font-semibold text-brand-deep">iPhone you want</span>
              <select
                value={targetPhoneId}
                onChange={(event) => {
                  setTargetPhoneId(event.target.value);
                  resetQuote();
                }}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 outline-none focus:border-accent"
              >
                {installmentPhones.map((phone) => (
                  <option key={phone.id} value={phone.id}>
                    {phone.name}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              <span className="font-semibold text-brand-deep">Capacity (from About)</span>
              <select
                value={capacityGb}
                onChange={(event) => {
                  setCapacityGb(Number(event.target.value));
                  resetQuote();
                }}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 outline-none focus:border-accent"
              >
                {CAPACITY_OPTIONS.map((size) => (
                  <option key={size} value={size}>
                    {size >= 1024 ? "1 TB" : `${size} GB`}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              <span className="font-semibold text-brand-deep">Year of the phone</span>
              <select
                value={phoneYear}
                onChange={(event) => {
                  setPhoneYear(Number(event.target.value));
                  resetQuote();
                }}
                className="mt-1.5 w-full rounded-xl border border-border bg-background px-3 py-2.5 outline-none focus:border-accent"
              >
                {Array.from(
                  { length: Math.max(1, CURRENT_YEAR - (releaseYear - 1) + 1) },
                  (_, index) => CURRENT_YEAR - index,
                )
                  .filter((year) => year >= releaseYear - 1)
                  .map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
              </select>
              <span className="mt-1 block text-[11px] text-muted">
                Model released around {releaseYear}. Pick the year you bought / own it from.
              </span>
            </label>
          </div>

          <fieldset>
            <legend className="text-sm font-semibold text-brand-deep">Is the phone scratched?</legend>
            <div className="mt-2 grid gap-2 md:grid-cols-3">
              {scratchOptions.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "cursor-pointer rounded-xl border px-3 py-3 transition",
                    scratch === option.value
                      ? "border-accent bg-brand-soft ring-1 ring-accent"
                      : "border-border bg-background hover:border-accent/50",
                  )}
                >
                  <input
                    type="radio"
                    name="scratch"
                    value={option.value}
                    checked={scratch === option.value}
                    onChange={() => {
                      setScratch(option.value);
                      resetQuote();
                    }}
                    className="sr-only"
                  />
                  <span className="block text-sm font-semibold text-brand-deep">
                    {scratchLabel(option.value)}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted">{option.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="text-sm font-semibold text-brand-deep">
              Parts & Service History status
            </legend>
            <div className="mt-2 grid gap-2 md:grid-cols-3">
              {partsOptions.map((option) => (
                <label
                  key={option.value}
                  className={cn(
                    "cursor-pointer rounded-xl border px-3 py-3 transition",
                    partsStatus === option.value
                      ? "border-accent bg-brand-soft ring-1 ring-accent"
                      : "border-border bg-background hover:border-accent/50",
                  )}
                >
                  <input
                    type="radio"
                    name="parts"
                    value={option.value}
                    checked={partsStatus === option.value}
                    onChange={() => {
                      setPartsStatus(option.value);
                      resetQuote();
                    }}
                    className="sr-only"
                  />
                  <span className="block text-sm font-semibold text-brand-deep">
                    {partsLabel(option.value)}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-muted">{option.hint}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </section>

        {stepError ? (
          <p className="rounded-xl border border-[#f5c2c0] bg-[#fdecea] px-3 py-2 text-sm text-[#8a1c1c]">
            {stepError}
          </p>
        ) : null}

        <button
          type="submit"
          className="w-full rounded-full bg-[#c62828] px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#b71c1c] sm:w-auto sm:min-w-[220px]"
        >
          Generate top-up price
        </button>

        {quote ? (
          <section className="animate-fade-up rounded-2xl border border-border bg-[linear-gradient(180deg,#fff_0%,#f4f8fc_100%)] p-4 sm:p-5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#c62828]">
              Estimated quote
            </p>
            <p className="mt-2 text-lg font-bold text-brand-deep">{quote.summary}</p>

            <div className="mt-4 grid gap-3 md:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface p-3">
                <p className="text-xs text-muted">Your phone trade-in</p>
                <p className="mt-1 text-xl font-bold text-brand-deep">
                  {formatPrice(quote.tradeInValue)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">{quote.currentPhone.name}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-3">
                <p className="text-xs text-muted">Wanted phone price</p>
                <p className="mt-1 text-xl font-bold text-brand-deep">
                  {formatPrice(quote.catalogTargetPrice)}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">{quote.targetPhone.name}</p>
              </div>
              <div className="rounded-xl border border-[#c62828]/30 bg-[#fdecea] p-3">
                <p className="text-xs text-[#8a1c1c]">Cash you must add</p>
                <p className="mt-1 text-xl font-bold text-[#c62828]">
                  {quote.topUpCash > 0 ? formatPrice(quote.topUpCash) : formatPrice(0)}
                </p>
                {quote.surplus > 0 ? (
                  <p className="mt-0.5 text-[11px] text-[#8a1c1c]">
                    ~{formatPrice(quote.surplus)} leftover value
                  </p>
                ) : (
                  <p className="mt-0.5 text-[11px] text-[#8a1c1c]">Top-up to complete upgrade</p>
                )}
              </div>
            </div>

            <ul className="mt-4 space-y-1.5 text-sm text-muted">
              {quote.details.map((line) => (
                <li key={line} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
                  <span>{line}</span>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex flex-wrap gap-2">
              <Link
                href={`/installments?phone=${encodeURIComponent(quote.targetPhone.id)}#calculator`}
                className="rounded-full bg-[#c62828] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b71c1c]"
              >
                Open installment plan for {quote.targetPhone.name}
              </Link>
              <Link
                href="#calculator"
                className="rounded-full border border-border bg-white px-4 py-2 text-xs font-semibold text-brand-deep hover:bg-brand-soft"
              >
                Switch to Installment tool
              </Link>
              {whatsappPhone ? (
                <a
                  href={whatsappLink(
                    whatsappPhone,
                    `Hello SmartLink, top-up quote: ${quote.summary}`,
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full bg-[#25D366] px-4 py-2 text-xs font-semibold text-white"
                >
                  Send quote on WhatsApp
                </a>
              ) : null}
            </div>

            {!aboutShot || !partsShot ? (
              <p className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                Add both screenshots above so the store can confirm this estimate faster.
              </p>
            ) : null}

            <p className="mt-4 rounded-xl bg-brand-soft px-3 py-2 text-xs text-muted">
              Final price is confirmed in store after staff check your About + Parts & Service
              screenshots ({scratchLabel(scratch).toLowerCase()}, {partsLabel(partsStatus).toLowerCase()},{" "}
              {capacityGb >= 1024 ? "1 TB" : `${capacityGb} GB`}, year {phoneYear}
              {!aboutShot || !partsShot ? " · screenshots still missing" : ""}).
            </p>
          </section>
        ) : null}
      </form>
    </div>
  );
}
