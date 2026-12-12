"use client";

import { useMemo, useState, useTransition } from "react";
import {
  initiatePayoutAction,
  refreshPayoutStatusAction,
  validatePayoutRecipientAction,
} from "@/app/actions/admin";
import { AdminCard } from "@/components/admin/AdminShell";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";

const PROVIDERS = [
  { id: "63510", label: "MTN Mobile Money" },
  { id: "63514", label: "Airtel Money" },
] as const;

type Step = "form" | "review" | "pending" | "done";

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
  status: string;
  statusMessage: string | null;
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
}: {
  walletBalance?: number | null;
  walletCurrency?: string;
  walletName?: string | null;
  walletError?: string | null;
  /** @deprecated OTP is not part of the live payout API in the current docs. */
  otpEmailConfigured?: boolean;
}) {
  const [step, setStep] = useState<Step>("form");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [providerId, setProviderId] = useState<string>("63510");
  const [narration, setNarration] = useState("");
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

        const nextPending: PendingPayout = {
          payoutId: result.payoutId,
          internalRef: result.internalRef,
          customerReference: result.customerReference,
          registeredName: result.registeredName,
          amount: result.amount,
          txnCharge: result.txnCharge,
          phoneDisplay: result.phoneDisplay,
          providerLabel: result.providerLabel,
          status: result.status,
          statusMessage: result.statusMessage || null,
        };

        const finalish = ["completed", "failed", "reversed"].includes(
          String(result.status || "").toLowerCase(),
        );
        if (finalish) {
          setCompleted({
            status: result.status,
            statusMessage: result.statusMessage || null,
            amount: result.amount,
            phoneDisplay: result.phoneDisplay,
            registeredName: result.registeredName,
          });
          setStep("done");
          return;
        }

        setPending(nextPending);
        setStep("pending");
      } catch {
        setError("Could not reach the server. Refresh, sign in again, then retry.");
      }
    });
  }

  function refreshStatus() {
    if (!pending) return;
    setError(null);
    startTransition(async () => {
      try {
        const result = await refreshPayoutStatusAction({
          payoutId: pending.payoutId,
        });
        if (!result.ok) {
          setError(result.error);
          return;
        }

        setPending((current) =>
          current
            ? {
                ...current,
                status: result.status,
                statusMessage: result.statusMessage,
              }
            : current,
        );

        if (["completed", "failed", "reversed"].includes(result.status.toLowerCase())) {
          setCompleted({
            status: result.status,
            statusMessage: result.statusMessage,
            amount: result.amount,
            phoneDisplay: result.phoneDisplay,
            registeredName: result.registeredName,
          });
          setStep("done");
        }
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
              Validate the registered name, send the payout from your XentriPay wallet, then refresh
              status until it completes.
            </p>
          </div>
          <ol className="flex flex-wrap gap-2 text-[11px] font-semibold uppercase tracking-wide">
            {[
              { id: "form", label: "1. Details" },
              { id: "review", label: "2. Name" },
              { id: "pending", label: "3. Status" },
            ].map((item) => (
              <li
                key={item.id}
                className={cn(
                  "rounded-full px-2.5 py-1",
                  step === item.id || (step === "done" && item.id === "pending")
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
                placeholder="Supplier payout"
                className="w-full rounded-xl border border-white/10 bg-[#111d31] px-3 py-2.5 text-sm text-white outline-none placeholder:text-white/30 focus:border-[#2f6fed]/70"
              />
            </label>

            <button
              type="button"
              disabled={pendingUi || amountNumber < 1 || !phone.trim()}
              onClick={validateName}
              className="inline-flex w-full items-center justify-center rounded-xl bg-[#2f6fed] px-4 py-3 text-sm font-semibold text-white hover:bg-[#2563eb] disabled:opacity-50"
            >
              {pendingUi ? "Validating…" : "Validate registered name"}
            </button>
          </div>
        ) : null}

        {step === "review" && validated ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 text-sm text-white/70">
              <p>
                Registered name:{" "}
                <strong className="text-white">{validated.registeredName}</strong>
              </p>
              <p className="mt-2">
                {validated.phoneDisplay} · {validated.providerLabel}
              </p>
              <p className="mt-2 text-white">
                {formatPrice(validated.amount)} will leave your XentriPay wallet (plus fee).
              </p>
            </div>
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
                disabled={pendingUi}
                onClick={startPayout}
                className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#2f6fed] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2563eb] disabled:opacity-50"
              >
                {pendingUi ? "Sending…" : "Send payout"}
              </button>
            </div>
          </div>
        ) : null}

        {step === "pending" && pending ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-amber-400/20 bg-amber-500/10 p-4 text-sm text-amber-50">
              <p>
                Payout pending for <strong className="text-white">{pending.registeredName}</strong> ·{" "}
                {formatPrice(pending.amount)}
                {pending.txnCharge != null ? ` (+ fee ${formatPrice(pending.txnCharge)})` : ""}
              </p>
              <p className="mt-2 text-white/70">
                {pending.statusMessage || "Waiting for the mobile money provider."}
              </p>
              <p className="mt-2 font-mono text-xs text-white/40">
                Ref {pending.customerReference}
                {pending.internalRef ? ` · ${pending.internalRef}` : ""}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={pendingUi}
                onClick={refreshStatus}
                className="inline-flex flex-1 items-center justify-center rounded-xl bg-[#2f6fed] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#2563eb] disabled:opacity-50"
              >
                {pendingUi ? "Checking…" : "Refresh status"}
              </button>
              <button
                type="button"
                onClick={resetFlow}
                className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
              >
                New payout
              </button>
            </div>
          </div>
        ) : null}

        {step === "done" && completed ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-4 text-sm text-emerald-50">
              <p className="font-semibold text-white">
                Payout {completed.status}
              </p>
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
        <h3 className="font-display text-lg font-bold text-white">Wallet</h3>
        {walletError ? (
          <p className="mt-3 text-sm text-amber-100">{walletError}</p>
        ) : (
          <div className="mt-3">
            <p className="text-3xl font-bold text-white">
              {walletBalance == null
                ? "—"
                : `${walletCurrency} ${walletBalance.toLocaleString("en-RW")}`}
            </p>
            {walletName ? (
              <p className="mt-1 text-sm text-white/45">{walletName}</p>
            ) : null}
          </div>
        )}
        <ul className="mt-5 space-y-2 text-sm text-white/50">
          <li>1. Validate the MoMo registered name (MTN 63510 / Airtel 63514).</li>
          <li>2. Send the payout — wallet must cover amount + fee.</li>
          <li>3. Refresh status until completed, failed, or reversed.</li>
        </ul>
      </AdminCard>
    </div>
  );
}
