"use client";

import { useMemo, useState, useTransition } from "react";
import {
  confirmPayoutAction,
  initiatePayoutAction,
  validatePayoutRecipientAction,
} from "@/app/actions/admin";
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

function guessProvider(phone: string) {
  const digits = phone.replace(/\D/g, "").replace(/^250/, "").replace(/^0/, "");
  if (digits.startsWith("72") || digits.startsWith("73")) return "63514";
  return "63510";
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
  otpEmailConfigured: boolean;
}) {
  const [step, setStep] = useState<Step>("form");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [providerId, setProviderId] = useState<string>("63510");
  const [narration, setNarration] = useState("");
  const [otp, setOtp] = useState("");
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
  }

  function onPhoneBlur() {
    if (!phone.trim()) return;
    setProviderId(guessProvider(phone));
  }

  function validateName() {
    setError(null);
    startTransition(async () => {
      try {
        const result = await validatePayoutRecipientAction({
          phone,
          amount: amountNumber,
          providerId,
          narration,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setValidated({
          phoneDisplay: result.phoneDisplay,
          msisdn: result.msisdn,
          amount: result.amount,
          providerId: result.providerId,
          providerLabel: result.providerLabel,
          registeredName: result.registeredName,
          narration: result.narration,
        });
        setStep("review");
      } catch {
        setError("Could not reach the server. Refresh, sign in again, then retry.");
      }
    });
  }

  function startPayout() {
    if (!validated) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await initiatePayoutAction({
          phone: validated.phoneDisplay,
          amount: validated.amount,
          providerId: validated.providerId,
          registeredName: validated.registeredName,
          narration: validated.narration,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setPending({
          payoutId: result.payoutId,
          internalRef: result.internalRef,
          customerReference: result.customerReference,
          registeredName: result.registeredName,
          amount: result.amount,
          txnCharge: result.txnCharge,
          phoneDisplay: result.phoneDisplay,
          providerLabel: result.providerLabel,
          statusMessage: result.statusMessage || null,
          otpEmailHint: result.otpEmailHint,
        });
        setStep("otp");
      } catch {
        setError("Could not reach the server. Refresh, sign in again, then retry.");
      }
    });
  }

  function confirmOtp() {
    if (!pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await confirmPayoutAction({
          payoutId: pending.payoutId,
          otpCode: otp,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }
        setCompleted({
          status: result.status,
          statusMessage: result.statusMessage,
          amount: result.amount,
          phoneDisplay: result.phoneDisplay,
          registeredName: result.registeredName,
        });
        setStep("done");
      } catch {
        setError("Could not reach the server. Refresh, sign in again, then retry.");
      }
    });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
      <AdminCard>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/40">
              Withdraw / payout
            </p>
            <h2 className="mt-1 font-display text-xl font-bold text-white">
              Send MoMo payout
            </h2>
            <p className="mt-1 text-sm text-white/50">
              Enter the number and amount, verify the registered name, then confirm with the OTP
              emailed to your XentriPay account.
            </p>
          </div>
          <ol className="flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-wide">
            {[
              { id: "form", label: "1. Details" },
              { id: "review", label: "2. Name" },
              { id: "otp", label: "3. OTP" },
            ].map((item) => (
              <li
                key={item.id}
                className={cn(
                  "rounded-full px-2.5 py-1",
                  step === item.id || (step === "done" && item.id === "otp")
                    ? "bg-[#2f6fed] text-white"
                    : "bg-white/5 text-white/40",
                )}
              >
                {item.label}
              </li>
            ))}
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
            receives XentriPay payout OTPs before confirming a transfer.
          </div>
        ) : null}

        {step === "form" ? (
          <div className="space-y-4">
            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-white/70">Phone number</span>
              <input
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                onBlur={onPhoneBlur}
                placeholder="0781234567"
                className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
              />
            </label>

            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-white/70">Amount (RWF)</span>
              <input
                value={amount}
                onChange={(event) => setAmount(event.target.value.replace(/[^\d]/g, ""))}
                inputMode="numeric"
                placeholder="15000"
                className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
              />
            </label>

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
              <span className="mb-1.5 block font-medium text-white/70">Narration (optional)</span>
              <input
                value={narration}
                onChange={(event) => setNarration(event.target.value.slice(0, 120))}
                placeholder="Supplier payment"
                className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
              />
            </label>

            <button
              type="button"
              disabled={pendingUi || !phone.trim() || amountNumber < 1}
              onClick={validateName}
              className="rounded-xl bg-[#2f6fed] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#2563eb] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {pendingUi ? "Checking…" : "Check registered name"}
            </button>
          </div>
        ) : null}

        {step === "review" && validated ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-400/20 bg-emerald-500/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200/80">
                Registered name
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-white">
                {validated.registeredName}
              </p>
              <p className="mt-2 text-sm text-white/60">
                Confirm this matches the person you intend to pay before continuing.
              </p>
            </div>

            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-white/40">Phone</dt>
                <dd className="mt-0.5 font-medium text-white">{validated.phoneDisplay}</dd>
              </div>
              <div>
                <dt className="text-white/40">Provider</dt>
                <dd className="mt-0.5 font-medium text-white">{validated.providerLabel}</dd>
              </div>
              <div>
                <dt className="text-white/40">Amount</dt>
                <dd className="mt-0.5 font-medium text-white">{formatPrice(validated.amount)}</dd>
              </div>
              <div>
                <dt className="text-white/40">Narration</dt>
                <dd className="mt-0.5 font-medium text-white">{validated.narration || "—"}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pendingUi}
                onClick={() => {
                  setStep("form");
                  setValidated(null);
                  setError(null);
                }}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Edit details
              </button>
              <button
                type="button"
                disabled={pendingUi}
                onClick={startPayout}
                className="rounded-xl bg-[#2f6fed] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2563eb] disabled:opacity-50"
              >
                {pendingUi ? "Starting…" : "Confirm & send OTP"}
              </button>
            </div>
          </div>
        ) : null}

        {step === "otp" && pending ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/70">
              <p>
                Payout pending for <strong className="text-white">{pending.registeredName}</strong> ·{" "}
                {formatPrice(pending.amount)} to {pending.phoneDisplay}.
              </p>
              <p className="mt-2">
                Enter the OTP emailed to <strong className="text-white">{pending.otpEmailHint}</strong>.
              </p>
              {pending.txnCharge != null ? (
                <p className="mt-2 text-white/45">Fee: {formatPrice(pending.txnCharge)}</p>
              ) : null}
            </div>

            <label className="block text-sm">
              <span className="mb-1.5 block font-medium text-white/70">OTP code</span>
              <input
                value={otp}
                onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 8))}
                inputMode="numeric"
                placeholder="482913"
                className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm tracking-[0.3em] text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={pendingUi}
                onClick={resetFlow}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pendingUi || otp.length < 4}
                onClick={confirmOtp}
                className="rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
              >
                {pendingUi ? "Confirming…" : "Confirm payout"}
              </button>
            </div>
          </div>
        ) : null}

        {step === "done" && completed ? (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-400/25 bg-emerald-500/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-200/80">
                Payout {completed.status}
              </p>
              <p className="mt-1 font-display text-2xl font-bold text-white">
                {formatPrice(completed.amount)} sent
              </p>
              <p className="mt-2 text-sm text-white/65">
                {completed.registeredName} · {completed.phoneDisplay}
              </p>
              {completed.statusMessage ? (
                <p className="mt-2 text-sm text-white/45">{completed.statusMessage}</p>
              ) : null}
            </div>
            <button
              type="button"
              onClick={resetFlow}
              className="rounded-xl bg-[#2f6fed] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#2563eb]"
            >
              New payout
            </button>
          </div>
        ) : null}
      </AdminCard>

      <div className="space-y-5">
        <AdminCard>
          <p className="text-xs font-semibold uppercase tracking-[0.14em] text-white/40">
            Wallet
          </p>
          <p className="mt-2 font-display text-3xl font-bold text-white">
            {typeof walletBalance === "number"
              ? formatPrice(walletBalance)
              : "—"}
          </p>
          <p className="mt-1 text-sm text-white/50">
            {walletName || "XentriPay business wallet"} · {walletCurrency}
          </p>
          {walletError ? (
            <p className="mt-3 text-sm text-amber-200/90">{walletError}</p>
          ) : (
            <p className="mt-3 text-sm text-white/40">
              Available balance that can be withdrawn to MoMo.
            </p>
          )}
        </AdminCard>

        <AdminCard>
          <p className="text-sm font-semibold text-white">How it works</p>
          <ol className="mt-3 list-decimal space-y-2 pl-4 text-sm text-white/55">
            <li>Enter the recipient phone number and amount.</li>
            <li>We look up the name registered on that MoMo account.</li>
            <li>You confirm the name, then XentriPay emails an OTP.</li>
            <li>Enter the OTP to release the payout from your wallet.</li>
          </ol>
        </AdminCard>
      </div>
    </div>
  );
}
