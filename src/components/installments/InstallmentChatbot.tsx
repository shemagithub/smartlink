"use client";

import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";
import {
  useFindInstallmentPhone,
  useInstallmentPhones,
} from "@/components/InstallmentCatalogProvider";
import { getRequiredDownPayment } from "@/data/installments";
import {
  CHAT_LANG_OPTIONS,
  createInitialChatState,
  createWelcomeMessages,
  replyToInstallmentChat,
  type ChatLang,
  type ChatMessage,
  type ChatState,
} from "@/lib/installment-chat";
import { formatPrice } from "@/data/products";
import { cn } from "@/lib/utils";

const quickPromptsByLang: Record<ChatLang, string[]> = {
  en: ["iPhone 13 Pro Max", "iPhone 14", "iPhone 15 Pro", "B 4 weeks", "B 8 weeks", "B 3 month", "Reset"],
  fr: ["iPhone 13 Pro Max", "iPhone 14", "iPhone 15 Pro", "B 4 weeks", "B 8 weeks", "B 3 month", "Reset"],
  rw: ["iPhone 13 Pro Max", "iPhone 14", "iPhone 15 Pro", "B 4 weeks", "B 8 weeks", "B 3 month", "Reset"],
};

const uiCopy: Record<
  ChatLang,
  { title: string; subtitle: string; placeholder: string; send: string; topUp: string }
> = {
  en: {
    title: "Installment assistant",
    subtitle: "English · Français · Ikinyarwanda",
    placeholder: "iPhone 14 Pro, 500000, B 8 weeks…",
    send: "Send",
    topUp: "Top-up",
  },
  fr: {
    title: "Assistant paiement échelonné",
    subtitle: "English · Français · Ikinyarwanda",
    placeholder: "iPhone 14 Pro, 500000, B 8 weeks…",
    send: "Envoyer",
    topUp: "Top-up",
  },
  rw: {
    title: "Umufasha wa installment",
    subtitle: "English · Français · Ikinyarwanda",
    placeholder: "iPhone 14 Pro, 500000, B 8 weeks…",
    send: "Ohereza",
    topUp: "Top-up",
  },
};

export function InstallmentChatbot({
  initialPhoneId,
}: {
  initialPhoneId?: string;
}) {
  const catalog = useInstallmentPhones();
  const findPhone = useFindInstallmentPhone();
  const [lang, setLang] = useState<ChatLang>("en");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [state, setState] = useState<ChatState>(() => createInitialChatState("en"));
  const [input, setInput] = useState("");
  const endRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const bootstrapped = useRef(false);

  function boot(nextLang: ChatLang) {
    const welcome = createWelcomeMessages(nextLang);
    const matched = initialPhoneId ? findPhone(initialPhoneId) : null;

    if (matched) {
      const required = getRequiredDownPayment(matched);
      const intro =
        nextLang === "fr"
          ? `On commence avec ${matched.name} (${formatPrice(matched.price)}). Acompte minimum : ${formatPrice(required)}. Combien pouvez-vous apporter ?`
          : nextLang === "rw"
            ? `Dutangira na ${matched.name} (${formatPrice(matched.price)}). Minimu y'imbere ni ${formatPrice(required)}. Ni angane ushobora kuzana?`
            : `Starting with ${matched.name} (${formatPrice(matched.price)}). Minimum down is ${formatPrice(required)}. How much can you bring?`;

      setState({ phone: matched, downPayment: null, periodId: null, lang: nextLang });
      setMessages([
        ...welcome,
        { id: `prefill-${matched.id}-${nextLang}`, role: "bot", text: intro },
      ]);
      return;
    }

    setState(createInitialChatState(nextLang));
    setMessages(welcome);
  }

  useEffect(() => {
    if (bootstrapped.current) return;
    bootstrapped.current = true;
    boot("en");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialPhoneId]);

  useEffect(() => {
    const node = endRef.current;
    if (!node) return;
    node.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages]);

  function changeLang(nextLang: ChatLang) {
    setLang(nextLang);
    boot(nextLang);
    setInput("");
  }

  function send(text: string) {
    const value = text.trim();
    if (!value) return;

    const userMessage: ChatMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      text: value,
    };
    const result = replyToInstallmentChat(value, { ...state, lang }, catalog);
    setState(result.state);
    setLang(result.state.lang);
    setMessages((current) => [...current, userMessage, ...result.messages]);
    setInput("");
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    send(input);
  }

  const labels = uiCopy[lang];
  const quickPrompts = quickPromptsByLang[lang];

  return (
    <div className="flex h-[min(68dvh,560px)] w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm sm:h-[min(72dvh,620px)]">
      <div className="shrink-0 space-y-2 border-b border-border px-3 py-2.5 sm:px-4 sm:py-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-brand-deep">{labels.title}</p>
            <p className="truncate text-[11px] text-muted sm:text-xs">{labels.subtitle}</p>
          </div>
          <Link
            href="#top-up"
            className="shrink-0 rounded-full bg-[#fdecea] px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-[#c62828]"
          >
            {labels.topUp}
          </Link>
        </div>
        <div className="-mx-0.5 flex gap-1.5 overflow-x-auto px-0.5 pb-0.5 scrollbar-none">
          {CHAT_LANG_OPTIONS.map((option) => (
            <button
              key={option.code}
              type="button"
              onClick={() => changeLang(option.code)}
              className={cn(
                "shrink-0 rounded-full px-3 py-1.5 text-[11px] font-semibold transition active:scale-95",
                lang === option.code
                  ? "bg-accent text-white"
                  : "border border-border bg-background text-brand hover:bg-brand-soft",
              )}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>

      <div
        ref={listRef}
        className="min-h-0 flex-1 space-y-2.5 overflow-y-auto overscroll-contain px-3 py-3 sm:space-y-3 sm:px-4 sm:py-4"
      >
        {messages.map((message) => (
          <div
            key={message.id}
            className={cn(
              "flex w-full min-w-0",
              message.role === "user" ? "justify-end" : "justify-start",
            )}
          >
            <div
              className={cn(
                "max-w-[92%] min-w-0 break-words rounded-2xl px-3 py-2 text-[13px] leading-snug sm:max-w-[88%] sm:px-3.5 sm:py-2.5 sm:text-sm sm:leading-relaxed",
                message.role === "user"
                  ? "rounded-br-md bg-accent text-white"
                  : "rounded-bl-md bg-brand-soft text-foreground",
              )}
              style={{ overflowWrap: "anywhere", wordBreak: "break-word" }}
            >
              {message.text}
            </div>
          </div>
        ))}
        <div ref={endRef} className="h-px w-full shrink-0" />
      </div>

      <div className="shrink-0 space-y-2 border-t border-border bg-surface px-3 py-2.5 sm:space-y-3 sm:px-3 sm:py-3">
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-0.5 scrollbar-none">
          {quickPrompts.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => send(prompt)}
              className="shrink-0 rounded-full border border-border bg-background px-3 py-1.5 text-[11px] font-semibold text-brand active:scale-95 hover:bg-brand-soft sm:text-xs"
            >
              {prompt}
            </button>
          ))}
        </div>
        <form onSubmit={onSubmit} className="flex min-w-0 items-center gap-2">
          <input
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={labels.placeholder}
            enterKeyHint="send"
            className="min-w-0 flex-1 rounded-full border border-border bg-background px-3.5 py-2.5 text-[13px] outline-none focus:border-accent sm:px-4 sm:text-sm"
          />
          <button
            type="submit"
            className="shrink-0 rounded-full bg-accent px-4 py-2.5 text-[13px] font-semibold text-white active:scale-95 hover:bg-accent-hover sm:px-5 sm:text-sm"
          >
            {labels.send}
          </button>
        </form>
      </div>
    </div>
  );
}
