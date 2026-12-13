"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useCart } from "@/components/CartProvider";
import { useLocale } from "@/components/LocaleProvider";
import type { StoreCompany } from "@backend/lib/mappers";
import { cn } from "@/lib/utils";

function whatsappLink(baseUrlOrPhone: string, message: string) {
  const base = baseUrlOrPhone.trim();
  const withText = (url: string) => {
    const sep = url.includes("?") ? "&" : "?";
    return `${url}${sep}text=${encodeURIComponent(message)}`;
  };
  if (/^https?:\/\//i.test(base)) return withText(base);
  const digits = base.replace(/\D/g, "");
  return withText(`https://wa.me/${digits}`);
}

function ChatBotIcon({ className = "h-6 w-6" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M5 8.5A3.5 3.5 0 0 1 8.5 5h7A3.5 3.5 0 0 1 19 8.5v4A3.5 3.5 0 0 1 15.5 16H11l-3.2 2.4c-.7.5-1.8 0-1.8-.9V16A3.5 3.5 0 0 1 5 12.5v-4Z"
        fill="currentColor"
        opacity="0.95"
      />
      <circle cx="9.2" cy="10.2" r="1.05" fill="#06192d" />
      <circle cx="14.8" cy="10.2" r="1.05" fill="#06192d" />
      <path
        d="M9.4 12.6c.7.7 1.6 1.05 2.6 1.05s1.9-.35 2.6-1.05"
        stroke="#06192d"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <circle cx="18.6" cy="5.4" r="2.1" fill="#c62828" />
      <path
        d="M18.6 4.35v2.1M17.55 5.4h2.1"
        stroke="white"
        strokeWidth="1.15"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CloseIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M7 7l10 10M17 7 7 17"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function QuickHelp({
  company,
  telLinks,
}: {
  company: StoreCompany;
  telLinks: string[];
}) {
  const { t } = useLocale();
  const pathname = usePathname();
  const { itemCount } = useCart();
  const [open, setOpen] = useState(false);
  const message = "Hello Smart Link Technologies, I need help shopping.";
  const cartCheckoutBar = pathname.startsWith("/cart") && itemCount > 0;
  // Page already has the installment chatbot — keep FAB from covering Send.
  if (pathname.startsWith("/installments")) {
    return null;
  }

  return (
    <div
      className={cn(
        "fixed right-3 z-[60] md:bottom-6 md:right-6",
        cartCheckoutBar
          ? "bottom-[calc(9.5rem+env(safe-area-inset-bottom))]"
          : "bottom-[calc(5.75rem+env(safe-area-inset-bottom))]",
      )}
    >
      {open ? (
        <div className="mb-3 w-[min(260px,calc(100vw-1.5rem))] origin-bottom-right animate-fade-up rounded-2xl border border-border bg-surface p-3 shadow-[0_18px_40px_rgba(6,25,45,0.18)]">
          <div className="mb-2 flex items-start gap-2">
            <span className="mt-0.5 inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#fdecea] text-[#c62828]">
              <ChatBotIcon className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-semibold text-brand-deep">SmartLink Assistant</p>
              <p className="text-xs text-muted">{company.location}</p>
            </div>
          </div>
          <div className="mt-3 flex flex-col gap-2">
            <Link
              href="/installments#top-up"
              onClick={() => setOpen(false)}
              className="rounded-full bg-[#c62828] px-3 py-2.5 text-center text-xs font-semibold text-white shadow-sm transition hover:bg-[#b71c1c]"
            >
              Top-up price assistant
            </Link>
            <Link
              href="/installments#assistant"
              onClick={() => setOpen(false)}
              className="rounded-full bg-brand-soft px-3 py-2 text-center text-xs font-semibold text-brand-deep"
            >
              iPhone installment chatbot
            </Link>
            <a
              href={whatsappLink(company.whatsappUrl || company.phones[0], message)}
              target="_blank"
              rel="noopener noreferrer"
              className="rounded-full bg-[#25D366] px-3 py-2 text-center text-xs font-semibold text-white"
            >
              {t("whatsapp")}
            </a>
            <a
              href={telLinks[0]}
              className="rounded-full bg-accent px-3 py-2 text-center text-xs font-semibold text-white"
            >
              {t("callUs")}: {company.phones[0]}
            </a>
            <a
              href={telLinks[1]}
              className="rounded-full border border-border px-3 py-2 text-center text-xs font-semibold text-brand"
            >
              {company.phones[1]}
            </a>
          </div>
          <p className="mt-3 text-[11px] text-muted">
            {t("supportHours")}: {company.hours}
          </p>
        </div>
      ) : null}

      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        className={cn(
          "help-fab group relative ml-auto flex h-14 w-14 items-center justify-center rounded-full text-white transition duration-300",
          open
            ? "bg-accent shadow-lg hover:bg-accent-hover"
            : "bg-[linear-gradient(145deg,#0a2f52_0%,#06192d_55%,#0d3a66_100%)] shadow-[0_12px_28px_rgba(6,25,45,0.35)] hover:scale-105",
        )}
        aria-expanded={open}
        aria-label={open ? t("closeMenu") : "Open assistant"}
      >
        {!open ? (
          <>
            <span className="help-fab-ring absolute inset-0 rounded-full" />
            <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full bg-[#c62828] ring-2 ring-white" />
          </>
        ) : null}
        <span className="relative z-10 transition duration-300 group-hover:scale-110">
          {open ? <CloseIcon /> : <ChatBotIcon className="h-7 w-7" />}
        </span>
      </button>
    </div>
  );
}
