"use client";

import { useEffect, useState } from "react";
import { InstallmentCalculator } from "@/components/installments/InstallmentCalculator";
import { InstallmentChatbot } from "@/components/installments/InstallmentChatbot";
import { TopUpAssistant } from "@/components/installments/TopUpAssistant";
import { useInstallmentPhones } from "@/components/InstallmentCatalogProvider";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";

export type InstallmentsTab = "choose" | "plans" | "topup" | "prices";

function resolveInitialTab({
  phone,
  target,
  hash,
}: {
  phone?: string;
  target?: string;
  hash: string;
}): InstallmentsTab {
  if (target || hash === "#top-up") return "topup";
  if (phone || hash === "#calculator" || hash === "#assistant") return "plans";
  if (hash === "#prices") return "prices";
  return "choose";
}

export function InstallmentsWorkspace({
  initialPhoneId,
  initialPrice,
  initialTargetPhoneId,
  whatsappPhone,
}: {
  initialPhoneId?: string;
  initialPrice?: number;
  initialTargetPhoneId?: string;
  whatsappPhone?: string;
}) {
  const installmentPhones = useInstallmentPhones();
  const [tab, setTab] = useState<InstallmentsTab>("choose");

  useEffect(() => {
    setTab(
      resolveInitialTab({
        phone: initialPhoneId,
        target: initialTargetPhoneId,
        hash: typeof window !== "undefined" ? window.location.hash : "",
      }),
    );
  }, [initialPhoneId, initialTargetPhoneId]);

  useEffect(() => {
    function onHashChange() {
      setTab(
        resolveInitialTab({
          phone: initialPhoneId,
          target: initialTargetPhoneId,
          hash: window.location.hash,
        }),
      );
    }
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, [initialPhoneId, initialTargetPhoneId]);

  function openTab(next: InstallmentsTab) {
    setTab(next);
    const hash =
      next === "topup"
        ? "#top-up"
        : next === "plans"
          ? "#calculator"
          : next === "prices"
            ? "#prices"
            : "";
    if (hash) {
      window.history.replaceState(null, "", hash);
    } else {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <div className="min-w-0 space-y-4 sm:space-y-6">
      {tab !== "choose" ? (
        <div className="flex min-w-0 flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          <button
            type="button"
            onClick={() => openTab("choose")}
            className="w-fit rounded-full border border-border bg-surface px-3 py-1.5 text-xs font-semibold text-brand-deep hover:bg-brand-soft"
          >
            ← All tools
          </button>
          <div className="-mx-0.5 flex gap-1.5 overflow-x-auto px-0.5 pb-0.5 scrollbar-none">
            {(
              [
                { id: "plans", label: "1. Plans" },
                { id: "topup", label: "2. Top-up" },
                { id: "prices", label: "3. Prices" },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openTab(item.id)}
                className={cn(
                  "shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition active:scale-95",
                  tab === item.id
                    ? "bg-[#c62828] text-white"
                    : "border border-border bg-background text-muted hover:text-brand-deep",
                )}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {tab === "choose" ? (
        <section className="space-y-5">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold uppercase tracking-[0.16em] text-[#c62828]">
              Choose one tool
            </p>
            <h1 className="mt-2 text-3xl font-bold text-brand-deep sm:text-4xl">
              What do you want to do?
            </h1>
            <p className="mt-3 text-muted">
              This page has two separate services. Pick one so you are not mixing installment
              payments with phone top-up / trade-in.
            </p>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <button
              type="button"
              onClick={() => openTab("plans")}
              className="group rounded-3xl border border-[#ef9a9a]/50 bg-[linear-gradient(165deg,#fff8f7_0%,#ffffff_55%)] p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6"
            >
              <span className="inline-flex rounded-full bg-[#c62828] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                Tool 1
              </span>
              <h2 className="mt-3 text-xl font-bold text-brand-deep group-hover:text-[#c62828]">
                Buy with installment plan
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                You keep your money for a down payment, then finish the rest in B weeks or B months.
                Use the calculator or ask the chatbot.
              </p>
              <ul className="mt-4 space-y-1.5 text-sm text-foreground">
                <li>• Choose the iPhone you want to buy</li>
                <li>• Enter down payment (40% or 50%)</li>
                <li>• See weekly / monthly payment</li>
              </ul>
              <span className="mt-5 inline-flex rounded-full bg-[#c62828] px-4 py-2 text-sm font-semibold text-white">
                Open installment plans
              </span>
            </button>

            <button
              type="button"
              onClick={() => openTab("topup")}
              className="group rounded-3xl border border-border bg-[linear-gradient(165deg,#f3f7fb_0%,#ffffff_55%)] p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:shadow-md sm:p-6"
            >
              <span className="inline-flex rounded-full bg-brand px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                Tool 2
              </span>
              <h2 className="mt-3 text-xl font-bold text-brand-deep group-hover:text-brand">
                Top-up / trade in your phone
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-muted">
                You give your current iPhone + some cash, and get a newer iPhone. This is not the
                weekly installment calculator.
              </p>
              <ul className="mt-4 space-y-1.5 text-sm text-foreground">
                <li>• Upload About + Parts & Service screenshots</li>
                <li>• Tell condition, year, and scratches</li>
                <li>• See how much cash to add</li>
              </ul>
              <span className="mt-5 inline-flex rounded-full bg-brand px-4 py-2 text-sm font-semibold text-white">
                Open top-up assistant
              </span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => openTab("prices")}
            className="w-full rounded-2xl border border-dashed border-border bg-surface px-4 py-4 text-left transition hover:border-accent hover:bg-brand-soft sm:px-5"
          >
            <p className="text-sm font-semibold text-brand-deep">Need prices only?</p>
            <p className="mt-1 text-sm text-muted">
              Open the full iPhone price list used by both tools — no calculator, no chat.
            </p>
          </button>
        </section>
      ) : null}

      {tab === "plans" ? (
        <section id="calculator" className="scroll-under-header min-w-0 space-y-4 sm:space-y-5">
          <div className="rounded-2xl border border-[#ef9a9a]/40 bg-[#fff8f7] p-4 sm:rounded-3xl sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#c62828] sm:text-xs">
              Tool 1 · Installment plans
            </p>
            <h1 className="mt-2 text-xl font-bold leading-tight text-brand-deep sm:text-3xl">
              Pay down payment, then weekly or monthly
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">
              This tool is only for installment buying. For trade-in, open{" "}
              <strong className="font-semibold text-foreground">Top-up</strong>.
            </p>
            <div className="mt-3 grid grid-cols-3 gap-1.5 sm:mt-4 sm:gap-2">
              <div className="rounded-xl bg-white/80 px-2 py-2 text-[11px] sm:px-3 sm:text-sm">
                <p className="font-semibold text-brand-deep">Step A</p>
                <p className="text-muted">Phone + down</p>
              </div>
              <div className="rounded-xl bg-white/80 px-2 py-2 text-[11px] sm:px-3 sm:text-sm">
                <p className="font-semibold text-brand-deep">Step B</p>
                <p className="text-muted">B weeks/months</p>
              </div>
              <div className="rounded-xl bg-white/80 px-2 py-2 text-[11px] sm:px-3 sm:text-sm">
                <p className="font-semibold text-brand-deep">Step C</p>
                <p className="text-muted">Your plan</p>
              </div>
            </div>
          </div>

          <div className="grid min-w-0 gap-5 lg:grid-cols-2 lg:items-start lg:gap-6">
            <div className="min-w-0 rounded-2xl border border-border bg-surface p-4 shadow-sm sm:rounded-3xl sm:p-6">
              <h2 className="text-lg font-bold text-brand-deep">Calculator</h2>
              <p className="mt-1 text-sm text-muted">
                Fill the form for an exact plan. Numbers match the store calculator.
              </p>
              <div className="mt-4 sm:mt-5">
                <InstallmentCalculator
                  initialPhoneId={initialPhoneId}
                  initialPrice={initialPrice}
                />
              </div>
            </div>

            <div
              id="assistant"
              className="scroll-under-header min-w-0 lg:sticky lg:top-[calc(var(--header-h)+0.75rem)]"
            >
              <p className="mb-2 text-sm text-muted sm:mb-3">
                Prefer to ask in English, French, or Kinyarwanda? Use the chatbot.
              </p>
              <InstallmentChatbot initialPhoneId={initialPhoneId} />
            </div>
          </div>
        </section>
      ) : null}

      {tab === "topup" ? (
        <section id="top-up" className="scroll-under-header space-y-5">
          <div className="rounded-3xl border border-border bg-brand-soft p-5 sm:p-6">
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-brand">
              Tool 2 · Top-up / trade-in
            </p>
            <h1 className="mt-2 text-2xl font-bold text-brand-deep sm:text-3xl">
              Give your iPhone + cash → get a newer iPhone
            </h1>
            <p className="mt-2 max-w-3xl text-sm text-muted sm:text-base">
              This tool is only for top-up. It does not create weekly installment payments. After
              you know the cash to add, you can optionally finance that cash with Tool 1.
            </p>
            <div className="mt-4 grid gap-2 sm:grid-cols-3">
              <div className="rounded-xl bg-white/80 px-3 py-2 text-sm">
                <p className="font-semibold text-brand-deep">Step A</p>
                <p className="text-muted">Screenshots from Settings</p>
              </div>
              <div className="rounded-xl bg-white/80 px-3 py-2 text-sm">
                <p className="font-semibold text-brand-deep">Step B</p>
                <p className="text-muted">Model, year, scratches, parts</p>
              </div>
              <div className="rounded-xl bg-white/80 px-3 py-2 text-sm">
                <p className="font-semibold text-brand-deep">Step C</p>
                <p className="text-muted">See cash you must add</p>
              </div>
            </div>
          </div>

          <TopUpAssistant
            initialTargetPhoneId={initialTargetPhoneId}
            whatsappPhone={whatsappPhone}
            hideOuterIntro
          />
        </section>
      ) : null}

      {tab === "prices" ? (
        <section id="prices" className="scroll-under-header space-y-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-muted">Tool 3</p>
            <h1 className="mt-2 text-2xl font-bold text-brand-deep sm:text-3xl">
              iPhone price list
            </h1>
            <p className="mt-2 text-sm text-muted">
              Same catalog prices used by installment plans and top-up estimates. Pick an action to
              open the right tool — not both at once.
            </p>
          </div>

          <div className="space-y-3 md:hidden">
            {installmentPhones.map((phone) => {
              const percent = phone.series >= 14 ? 50 : 40;
              const minDown = Math.round((phone.price * percent) / 100);
              return (
                <article
                  key={phone.id}
                  className="rounded-2xl border border-border bg-surface p-4 shadow-sm"
                >
                  <p className="font-semibold text-foreground">{phone.name}</p>
                  <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <p className="text-xs text-muted">Price</p>
                      <p className="font-medium tabular-nums">{formatPrice(phone.price)}</p>
                    </div>
                    <div>
                      <p className="text-xs text-muted">Min down ({percent}%)</p>
                      <p className="font-medium tabular-nums">{formatPrice(minDown)}</p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <a
                      href={`/installments?phone=${phone.id}#calculator`}
                      className="rounded-full bg-[#fdecea] px-3 py-1.5 text-xs font-semibold text-[#c62828]"
                    >
                      Installment
                    </a>
                    <a
                      href={`/installments?target=${phone.id}#top-up`}
                      className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-semibold text-brand"
                    >
                      Top-up to this
                    </a>
                  </div>
                </article>
              );
            })}
          </div>

          <div className="hidden overflow-x-auto rounded-2xl border border-border bg-surface md:block">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-brand-soft text-xs uppercase tracking-wide text-muted">
                <tr>
                  <th className="px-4 py-3 font-semibold">Model</th>
                  <th className="px-4 py-3 font-semibold">Price</th>
                  <th className="px-4 py-3 font-semibold">Down %</th>
                  <th className="px-4 py-3 font-semibold">Min down</th>
                  <th className="px-4 py-3 font-semibold">Open tool</th>
                </tr>
              </thead>
              <tbody>
                {installmentPhones.map((phone) => {
                  const percent = phone.series >= 14 ? 50 : 40;
                  const minDown = Math.round((phone.price * percent) / 100);
                  return (
                    <tr key={phone.id} className="border-t border-border">
                      <td className="px-4 py-3 font-medium text-foreground">{phone.name}</td>
                      <td className="px-4 py-3 tabular-nums">{formatPrice(phone.price)}</td>
                      <td className="px-4 py-3">{percent}%</td>
                      <td className="px-4 py-3 tabular-nums">{formatPrice(minDown)}</td>
                      <td className="px-4 py-3">
                        <div className="flex flex-wrap gap-2">
                          <a
                            href={`/installments?phone=${phone.id}#calculator`}
                            className="rounded-full bg-[#fdecea] px-2.5 py-1 text-xs font-semibold text-[#c62828]"
                          >
                            Installment
                          </a>
                          <a
                            href={`/installments?target=${phone.id}#top-up`}
                            className="rounded-full bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand"
                          >
                            Top-up to this
                          </a>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}
    </div>
  );
}
