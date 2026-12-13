"use client";

import { useMemo, useState, useTransition } from "react";
import { AdminCard } from "@/components/admin/AdminShell";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";

const PROVIDERS = [
  { id: "63510", label: "MTN Mobile Money" },
  { id: "63514", label: "Airtel Money" },
] as const;

type Step = "form" | "review" | "otp" | "done";

type Validated = {
  phoneDisplay: string;
  msisdn: string;
  amount: number;
  providerId: string;
  providerLabel: string;
  registeredName: string;
  narration: string;
};

type PendingPayout = {
  payoutId: string;
  internalRef: string;
  customerReference: string;
  registeredName: string;
  amount: number;
  txnCharge: number | null;
  phoneDisplay: string;
  providerLabel: string;
  statusMessage: string | null;
  otpEmailHint: string;
};

type Completed = {
  status: string;
  statusMessage: string | null;
  amount: number;
  phoneDisplay: string;
  registeredName: string | null;
};

type ApiResult = {
  ok: boolean;
  error?: string;
  [key: string]: unknown;
};

function guessProvider(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^250/, "").replace(/^0/, "");
  if (digits.startsWith("72") || digits.startsWith("73")) return "63514";
  return "63510";
}

async function payoutRequest(payload: Record<string, unknown>): Promise<ApiResult> {
  const response = await fetch("/api/admin/payouts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify(payload),
  });
  const data = (await response.json().catch(() => ({}))) as ApiResult;
  if (!response.ok) {
    return {
      ok: false,
      error:
        (typeof data.error === "string" && data.error) ||
        `Request failed (${response.status}).`,
    };
  }
  return data;
}

export function PayoutWorkspace({
  walletBalance,
  walletCurrency = "RWF",
  walletName,
  walletError,
  otpEmailConfigured,
}: {
  walletBalance?: number | null;
  walletCurrency?: string;
  walletName?: string | null;
  walletError?: string | null;
  otpEmailConfigured?: boolean;
}) {
  const [step, setStep] = useState<Step>("form");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [providerId, setProviderId] = useState<string>("63510");
  const [narration, setNarration] = useState("");
  const [otp, setOtp] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validated, setValidated] = useState<Validated | null>(null);
  const [pending, setPending] = useState<PendingPayout | null>(null);
  const [completed, setCompleted] = useState<Completed | null>(null);
  const [pendingUi, startTransition] = useTransition();

  const amountNumber = useMemo(() => Math.round(Number(amount) || 0), [amount]);

  function resetFlow() {
    setStep("form");
    setError(null);
    setValidated(null);
    setPending(null);
    setCompleted(null);
    setOtp("");
    setConfirmed(false);
  }

  function onPhoneBlur() {
    if (!phone.trim()) return;
    setProviderId(guessProvider(phone));
  }

  function validateName() {
    setError(null);
    startTransition(async () => {
      const result = await payoutRequest({
        action: "validate",
        phone,
        amount: amountNumber,
        providerId,
        narration,
      });
      if (!result.ok) {
        setError(String(result.error || "Name validation failed."));
        return;
      }
      setValidated({
        phoneDisplay: String(result.phoneDisplay || ""),
        msisdn: String(result.msisdn || ""),
        amount: Number(result.amount),
        providerId: String(result.providerId || providerId),
        providerLabel: String(result.providerLabel || ""),
        registeredName: String(result.registeredName || ""),
        narration: String(result.narration || ""),
      });
      setConfirmed(false);
      setStep("review");
    });
  }

  function startPayout() {
    if (!validated || !confirmed) return;
    setError(null);
    startTransition(async () => {
      const result = await payoutRequest({
        action: "initiate",
        phone: validated.phoneDisplay,
        amount: validated.amount,
        providerId: validated.providerId,
        registeredName: validated.registeredName,
        narration: validated.narration,
      });
      if (!result.ok) {
        setError(String(result.error || "Could not initiate payout."));
        return;
      }
      setPending({
        payoutId: String(result.payoutId || ""),
        internalRef: String(result.internalRef || ""),
        customerReference: String(result.customerReference || ""),
        registeredName: String(result.registeredName || ""),
        amount: Number(result.amount),
        txnCharge: result.txnCharge == null ? null : Number(result.txnCharge),
        phoneDisplay: String(result.phoneDisplay || ""),
        providerLabel: String(result.providerLabel || ""),
        statusMessage: result.statusMessage ? String(result.statusMessage) : null,
        otpEmailHint: String(result.otpEmailHint || "your XentriPay account"),
      });
      setOtp("");
      setStep("otp");
    });
  }

  function confirmOtp() {
    if (!pending) return;
    setError(null);
    startTransition(async () => {
      const result = await payoutRequest({
        action: "confirm",
        payoutId: pending.payoutId,
        otpCode: otp,
      });
      if (!result.ok) {
        setError(String(result.error || "OTP confirmation failed."));
        return;
      }
      setCompleted({
        status: String(result.status || "success"),
        statusMessage: result.statusMessage ? String(result.statusMessage) : null,
        amount: Number(result.amount),
        phoneDisplay: String(result.phoneDisplay || ""),
        registeredName: result.registeredName ? String(result.registeredName) : null,
      });
      setStep("done");
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
      <AdminCard>
        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/40">
            Money out
          </p>
          <h2 className="mt-1 font-display text-xl font-bold text-white">Send a payout</h2>
          <p className="mt-1 text-sm text-white/50">
            Enter the number and amount, validate the MoMo name, confirm, then approve the OTP
            sent to your XentriPay business email/phone.
          </p>
        </div>

        <div className="mb-5 rounded-xl border border-[#2f6fed]/25 bg-[#2f6fed]/10 px-4 py-3 text-sm text-blue-100">
          <p className="font-semibold text-white">How payouts work (XentriPay)</p>
          <ol className="mt-2 list-decimal space-y-1 pl-4 text-white/70">
            <li>Enter recipient phone and amount (min 100 RWF recommended).</li>
            <li>Click Validate name.</li>
            <li>Tick the confirm box, then click Confirm payout.</li>
            <li>Enter the OTP sent to your XentriPay account.</li>
          </ol>
        </div>

        {error ? (
          <div className="mb-4 rounded-xl border border-red-400/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-200">
            {error}
          </div>
        ) : null}

        {!otpEmailConfigured ? (
          <div className="mb-4 rounded-xl border border-amber-400/25 bg-amber-500/10 px-3 py-2.5 text-sm text-amber-100">
            Set <code className="text-amber-50">XENTRIPAY_PAYOUT_EMAIL</code> to the email that
            receives XentriPay OTPs (runtime env, Build time unchecked).
          </div>
        ) : null}

        {step === "form" ? (
          <div className="space-y-4">
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-white/70">Provider</span>
              <select
                value={providerId}
                onChange={(event) => setProviderId(event.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white outline-none focus:border-[#2f6fed]/70"
              >
                {PROVIDERS.map((provider) => (
                  <option key={provider.id} value={provider.id} className="bg-[#0f1b2e]">
                    {provider.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-white/70">Mobile number</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                onBlur={onPhoneBlur}
                placeholder="0788302208"
                className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
              />
              <span className="mt-1 block text-xs text-white/35">
                Network auto-selects: MTN (078/079) or Airtel (072/073).
              </span>
            </label>

            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-white/70">Amount (RWF)</span>
              <input
                value={amount}
                onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder="5000"
                className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
              />
            </label>

            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-white/70">Narration (optional)</span>
              <input
                value={narration}
                onChange={(event) => setNarration(event.target.value.slice(0, 120))}
                placeholder="Supplier payout"
                className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
              />
            </label>

            <button
              type="button"
              disabled={pendingUi || amountNumber < 1 || !phone.trim()}
              onClick={validateName}
              className="inline-flex w-full items-center justify-center rounded-xl border border-[#2f6fed]/50 bg-transparent px-4 py-3 text-sm font-semibold text-[#8eb6ff] hover:bg-[#2f6fed]/15 disabled:opacity-50"
            >
              {pendingUi ? "Validating…" : "Validate name"}
            </button>
            <p className="text-xs text-white/40">
              Enter the number and amount, then validate. The registered MoMo name will show here.
            </p>
          </div>
        ) : null}

        {step === "review" && validated ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-sm text-emerald-50">
              <p>
                Registered name:{" "}
                <strong className="text-white">{validated.registeredName}</strong>
              </p>
              <p className="mt-2 text-white/70">
                {validated.phoneDisplay} · {validated.providerLabel}
              </p>
              <p className="mt-2 text-white">
                Send {formatPrice(validated.amount)} (plus XentriPay fee) from your wallet.
              </p>
            </div>

            <label className="flex items-start gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-3 text-sm text-white/75">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(event) => setConfirmed(event.target.checked)}
                className="mt-1"
              />
              <span>
                I confirm the registered name matches the recipient I intend to pay.
              </span>
            </label>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setStep("form")}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Back
              </button>
              <button
                type="button"
                disabled={pendingUi || !confirmed}
                onClick={startPayout}
                className={cn(
                  "inline-flex flex-1 items-center justify-center rounded-xl px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50",
                  confirmed ? "bg-[#2f6fed] hover:bg-[#2563eb]" : "bg-white/10",
                )}
              >
                {pendingUi ? "Sending…" : "Confirm payout"}
              </button>
            </div>
          </div>
        ) : null}

        {step === "otp" && pending ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-4 text-sm text-amber-50">
              <p>
                OTP sent for <strong className="text-white">{pending.registeredName}</strong> ·{" "}
                {formatPrice(pending.amount)}
                {pending.txnCharge != null ? ` (+ fee ${formatPrice(pending.txnCharge)})` : ""}
              </p>
              <p className="mt-2 text-white/70">
                Enter the OTP emailed/sent to{" "}
                <strong className="text-white">{pending.otpEmailHint}</strong>.
              </p>
              <p className="mt-2 font-mono text-xs text-white/40">
                Ref {pending.customerReference}
                {pending.internalRef ? ` · ${pending.internalRef}` : ""}
              </p>
            </div>

            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-white/70">OTP code</span>
              <input
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/[^\d]/g, "").slice(0, 8))}
                inputMode="numeric"
                placeholder="123456"
                className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
              />
            </label>

            <button
              type="button"
              disabled={pendingUi || otp.length < 4}
              onClick={confirmOtp}
              className="inline-flex w-full items-center justify-center rounded-xl bg-[#2f6fed] px-4 py-3 text-sm font-semibold text-white hover:bg-[#2563eb] disabled:opacity-50"
            >
              {pendingUi ? "Confirming…" : "Approve OTP & release payout"}
            </button>
          </div>
        ) : null}

        {step === "done" && completed ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-sm text-emerald-50">
              <p className="font-semibold text-white">Payout {completed.status}</p>
              <p className="mt-2">
                {completed.registeredName || "Recipient"} · {completed.phoneDisplay} ·{" "}
                {formatPrice(completed.amount)}
              </p>
              {completed.statusMessage ? (
                <p className="mt-2 text-white/60">{completed.statusMessage}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={resetFlow}
              className="inline-flex w-full items-center justify-center rounded-xl bg-[#2f6fed] px-4 py-3 text-sm font-semibold text-white hover:bg-[#2563eb]"
            >
              New payout
            </button>
          </div>
        ) : null}
      </AdminCard>

      <AdminCard>
        <h3 className="font-display text-lg font-bold text-white">Available balance</h3>
        {walletError ? (
          <p className="mt-3 text-sm text-amber-100">{walletError}</p>
        ) : (
          <div className="mt-3">
            <p className="text-3xl font-bold text-white">
              {walletBalance == null
                ? "—"
                : `${walletCurrency} ${Number(walletBalance).toLocaleString("en-RW")}`}
            </p>
            {walletName ? (
              <p className="mt-1 text-sm text-white/45">{walletName} · live</p>
            ) : (
              <p className="mt-1 text-sm text-white/45">XentriPay wallet · live</p>
            )}
          </div>
        )}
        <p className="mt-4 text-xs text-white/40">
          Wallet must cover amount + fee before OTP can release the payout.
        </p>
      </AdminCard>
    </div>
  );
}
