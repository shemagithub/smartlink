import {
  DEFAULT_INSTALLMENT_PERIOD_ID,
  calculateInstallment,
  findInstallmentPhone,
  findPeriodFromText,
  getRequiredDownPayment,
  getRequiredDownPercent,
  installmentPhones as fallbackPhones,
  periodOptionsLabel,
  type InstallmentPhone,
  type InstallmentPeriodOption,
} from "@/data/installments";
import { formatPrice } from "@/data/products";

export type ChatLang = "en" | "fr" | "rw";
export type ChatRole = "bot" | "user";

export type ChatMessage = {
  id: string;
  role: ChatRole;
  text: string;
};

export type ChatState = {
  phone: InstallmentPhone | null;
  downPayment: number | null;
  periodId: string | null;
  lang: ChatLang;
};

export const CHAT_LANG_OPTIONS: { code: ChatLang; label: string }[] = [
  { code: "en", label: "English" },
  { code: "fr", label: "Français" },
  { code: "rw", label: "Ikinyarwanda" },
];

const copy = {
  en: {
    welcome1: "Hi! I can help you plan an iPhone installment at SmartLink.",
    welcome2:
      "Rules: iPhone 13 Pro Max & older → 40% down. iPhone 14 & newer → 50% down. Then pick a period for the rest.",
    welcome3: (periods: string) =>
      `Periods: ${periods}. Which iPhone are you buying?`,
    empty: 'Tell me the iPhone model, down payment, or period (for example "B 8 weeks").',
    reset: "Okay — starting over. Which iPhone do you want?",
    phoneFound: (name: string, price: string, percent: number, required: string) =>
      `${name} is ${price}. Minimum down payment is ${percent}% = ${required}. How much can you bring as down payment?`,
    phoneMissing:
      'I couldn\'t match that model. Try something like "iPhone 14 Pro" or "iPhone 16 Pro Max".',
    needDown: (name: string, required: string) =>
      `Please enter a down payment amount in RWF. Minimum for ${name} is ${required}.`,
    downTooLow: (percent: number, required: string) =>
      `That is below the required ${percent}%. Bring at least ${required}.`,
    choosePeriod: (remaining: string, periods: string) =>
      `Great. Remaining balance is ${remaining}. Choose a period: ${periods}.`,
    pickPeriod: (periods: string) => `Pick one of these calculator periods: ${periods}.`,
    afterQuote:
      'Want another phone or period? Type a model, a new down payment, or "B 12 weeks". Say "reset" to start over.',
    switched: (name: string, price: string, required: string) =>
      `Switched to ${name} (${price}). Minimum down is ${required}. How much can you bring?`,
    stillMin: (required: string) => `Minimum down is still ${required}.`,
    summary: (
      phone: string,
      price: string,
      downRatio: string,
      down: string,
      remainRatio: string,
      remain: string,
      period: string,
      markup: number,
      payment: string,
      paymentLabel: string,
      payments: number,
      unit: string,
      financed: string,
      total: string,
    ) =>
      [
        `${phone} price: ${price}.`,
        `Down ${downRatio}% (${down}).`,
        `Remaining ${remainRatio}% (${remain}).`,
        `Period ${period} adds ${markup}% on the remaining balance.`,
        `Pay ${payment} ${paymentLabel} for ${payments} ${unit}.`,
        `Financed total ${financed} · overall ${total} with down payment.`,
      ].join(" "),
    weekly: "weekly",
    monthly: "monthly",
    week: "week",
    weeks: "weeks",
    month: "month",
    months: "months",
    langChanged: "Okay — I will continue in English.",
  },
  fr: {
    welcome1: "Bonjour ! Je peux vous aider à planifier un paiement échelonné iPhone chez SmartLink.",
    welcome2:
      "Règles : iPhone 13 Pro Max & plus anciens → 40 % d'acompte. iPhone 14 & plus récents → 50 %. Puis choisissez une période.",
    welcome3: (periods: string) =>
      `Périodes : ${periods}. Quel iPhone voulez-vous acheter ?`,
    empty: 'Indiquez le modèle iPhone, l\'acompte ou la période (par ex. "B 8 weeks").',
    reset: "D'accord — on recommence. Quel iPhone voulez-vous ?",
    phoneFound: (name: string, price: string, percent: number, required: string) =>
      `${name} coûte ${price}. Acompte minimum ${percent}% = ${required}. Combien pouvez-vous apporter ?`,
    phoneMissing:
      'Je n\'ai pas reconnu ce modèle. Essayez "iPhone 14 Pro" ou "iPhone 16 Pro Max".',
    needDown: (name: string, required: string) =>
      `Entrez un acompte en RWF. Minimum pour ${name} : ${required}.`,
    downTooLow: (percent: number, required: string) =>
      `C'est en dessous des ${percent}% requis. Apportez au moins ${required}.`,
    choosePeriod: (remaining: string, periods: string) =>
      `Parfait. Solde restant : ${remaining}. Choisissez une période : ${periods}.`,
    pickPeriod: (periods: string) => `Choisissez une période du calculateur : ${periods}.`,
    afterQuote:
      'Autre téléphone ou période ? Tapez un modèle, un nouvel acompte, ou "B 12 weeks". Dites "reset" pour recommencer.',
    switched: (name: string, price: string, required: string) =>
      `Passé à ${name} (${price}). Acompte minimum : ${required}. Combien apportez-vous ?`,
    stillMin: (required: string) => `L'acompte minimum reste ${required}.`,
    summary: (
      phone: string,
      price: string,
      downRatio: string,
      down: string,
      remainRatio: string,
      remain: string,
      period: string,
      markup: number,
      payment: string,
      paymentLabel: string,
      payments: number,
      unit: string,
      financed: string,
      total: string,
    ) =>
      [
        `Prix ${phone} : ${price}.`,
        `Acompte ${downRatio}% (${down}).`,
        `Reste ${remainRatio}% (${remain}).`,
        `La période ${period} ajoute ${markup}% sur le solde.`,
        `Payez ${payment} ${paymentLabel} pendant ${payments} ${unit}.`,
        `Total financé ${financed} · total avec acompte ${total}.`,
      ].join(" "),
    weekly: "par semaine",
    monthly: "par mois",
    week: "semaine",
    weeks: "semaines",
    month: "mois",
    months: "mois",
    langChanged: "D'accord — je continue en français.",
  },
  rw: {
    welcome1: "Muraho! Nshobora kugufasha gutegura installment ya iPhone kuri SmartLink.",
    welcome2:
      "Amategeko: iPhone 13 Pro Max n'izashize → 40% y'imbere. iPhone 14 n'izishya → 50%. Hanyuma hitamo igihe.",
    welcome3: (periods: string) =>
      `Ibihe: ${periods}. Ni iyihe iPhone ushaka kugura?`,
    empty: 'Mbwira model ya iPhone, amafaranga y\'imbere, cyangwa igihe (urugero "B 8 weeks").',
    reset: "Sawa — dutangira bushya. Ni iyihe iPhone ushaka?",
    phoneFound: (name: string, price: string, percent: number, required: string) =>
      `${name} igura ${price}. Minimu y'imbere ni ${percent}% = ${required}. Ni angane ushobora kuzana?`,
    phoneMissing:
      'Sinabonye iyo model. Gerageza "iPhone 14 Pro" cyangwa "iPhone 16 Pro Max".',
    needDown: (name: string, required: string) =>
      `Andika amafaranga y'imbere muri RWF. Minimu kuri ${name} ni ${required}.`,
    downTooLow: (percent: number, required: string) =>
      `Biri hasi ya ${percent}% bisabwa. Zana byibuze ${required}.`,
    choosePeriod: (remaining: string, periods: string) =>
      `Byiza. Igisigaranye ni ${remaining}. Hitamo igihe: ${periods}.`,
    pickPeriod: (periods: string) => `Hitamo kimwe muri ibi bihe: ${periods}.`,
    afterQuote:
      'Ushaka indi telefoni cyangwa igihe? Andika model, indi mbere, cyangwa "B 12 weeks". Andika "reset" utangire bushya.',
    switched: (name: string, price: string, required: string) =>
      `Twahinduye kuri ${name} (${price}). Minimu y'imbere ni ${required}. Ni angane uzana?`,
    stillMin: (required: string) => `Minimu y'imbere ikomeje kuba ${required}.`,
    summary: (
      phone: string,
      price: string,
      downRatio: string,
      down: string,
      remainRatio: string,
      remain: string,
      period: string,
      markup: number,
      payment: string,
      paymentLabel: string,
      payments: number,
      unit: string,
      financed: string,
      total: string,
    ) =>
      [
        `Igiciro cya ${phone}: ${price}.`,
        `Imbere ${downRatio}% (${down}).`,
        `Igisigaranye ${remainRatio}% (${remain}).`,
        `Igihe ${period} kongeramo ${markup}% ku gisigaranye.`,
        `Wishyura ${payment} ${paymentLabel} mu ${payments} ${unit}.`,
        `Igiteranyo cyishyuwe mu buryo bwa plan ${financed} · byose hamwe n'imbere ${total}.`,
      ].join(" "),
    weekly: "burimunsi",
    monthly: "buri kwezi",
    week: "icyumweru",
    weeks: "ibyumweru",
    month: "ukwezi",
    months: "amezi",
    langChanged: "Sawa — tukomeza mu Kinyarwanda.",
  },
} as const;

function uid() {
  return `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function texts(lang: ChatLang) {
  return copy[lang] ?? copy.en;
}

function unitLabel(lang: ChatLang, unit: "week" | "month", count: number) {
  const t = texts(lang);
  if (unit === "week") return count === 1 ? t.week : t.weeks;
  return count === 1 ? t.month : t.months;
}

function paymentLabel(lang: ChatLang, unit: "week" | "month") {
  const t = texts(lang);
  return unit === "week" ? t.weekly : t.monthly;
}

function parseMoney(input: string) {
  const cleaned = input.toLowerCase().replace(/,/g, "").trim();
  // Reject model-like text so "iPhone 15" is not treated as 15 RWF.
  if (/iphone|pro\s*max|\bweeks?\b|\bmonths?\b|\bb\s*\d/.test(cleaned)) {
    return null;
  }

  const million = cleaned.match(/^([\d.]+)\s*m(?:illion)?$/);
  if (million) return Math.round(Number(million[1]) * 1_000_000);
  const thousand = cleaned.match(/^([\d.]+)\s*k$/);
  if (thousand) return Math.round(Number(thousand[1]) * 1_000);

  const withCurrency = cleaned.match(
    /^(?:rwf|frw|rf)?\s*([\d]+(?:\.\d+)?)\s*(?:rwf|frw|rf)?$/,
  );
  if (withCurrency) {
    const value = Math.round(Number(withCurrency[1]));
    return value >= 1000 ? value : null;
  }

  const digits = cleaned.replace(/[^\d]/g, "");
  if (!digits) return null;
  const value = Number(digits);
  // Down payments are always large RWF amounts.
  return value >= 1000 ? value : null;
}

function detectLangSwitch(input: string): ChatLang | null {
  const q = input.trim().toLowerCase();
  if (
    /^(en|english|anglais|icyongereza)$/.test(q) ||
    /\b(speak|use|switch to)\s+english\b/.test(q) ||
    /\ben anglais\b/.test(q)
  ) {
    return "en";
  }
  if (
    /^(fr|français|francais|igifaransa|french)$/.test(q) ||
    /\b(speak|use|switch to)\s+french\b/.test(q) ||
    /\ben français\b/.test(q)
  ) {
    return "fr";
  }
  if (
    /^(rw|kinyarwanda|ikinyarwanda)$/.test(q) ||
    /\b(speak|use|switch to)\s+kinyarwanda\b/.test(q) ||
    /\bmu kinyarwanda\b/.test(q)
  ) {
    return "rw";
  }
  return null;
}

function summarize(
  lang: ChatLang,
  phone: InstallmentPhone,
  downPayment: number,
  period: InstallmentPeriodOption,
) {
  const t = texts(lang);
  const result = calculateInstallment({
    phone,
    downPayment,
    periodId: period.id,
  });
  return t.summary(
    phone.name,
    formatPrice(phone.price),
    result.downPaymentRatio.toFixed(2),
    formatPrice(result.downPayment),
    result.remainingRatio.toFixed(2),
    formatPrice(result.remaining),
    result.period.label,
    result.markupPercent,
    formatPrice(result.installmentPayment),
    paymentLabel(lang, result.period.unit),
    result.period.payments,
    unitLabel(lang, result.period.unit, result.period.payments),
    formatPrice(result.financedTotal),
    formatPrice(result.totalPaid),
  );
}

export function createWelcomeMessages(lang: ChatLang = "en"): ChatMessage[] {
  const t = texts(lang);
  return [
    { id: "welcome-1", role: "bot", text: t.welcome1 },
    { id: "welcome-2", role: "bot", text: t.welcome2 },
    { id: "welcome-3", role: "bot", text: t.welcome3(periodOptionsLabel()) },
  ];
}

export function createInitialChatState(lang: ChatLang = "en"): ChatState {
  return { phone: null, downPayment: null, periodId: null, lang };
}

export function replyToInstallmentChat(
  input: string,
  state: ChatState,
  catalog: InstallmentPhone[] = fallbackPhones,
): { messages: ChatMessage[]; state: ChatState } {
  const lang = state.lang || "en";
  const t = texts(lang);
  const text = input.trim();

  if (!text) {
    return {
      state,
      messages: [{ id: uid(), role: "bot", text: t.empty }],
    };
  }

  const switched = detectLangSwitch(text);
  if (switched) {
    const nextT = texts(switched);
    return {
      state: { ...state, lang: switched },
      messages: [
        { id: uid(), role: "bot", text: nextT.langChanged },
        ...createWelcomeMessages(switched).slice(1),
      ],
    };
  }

  const lower = text.toLowerCase();
  if (/(reset|start over|clear|recommencer|tangira bushya)/.test(lower)) {
    return {
      state: { phone: null, downPayment: null, periodId: null, lang },
      messages: [{ id: uid(), role: "bot", text: t.reset }],
    };
  }

  let phone = state.phone;
  let downPayment = state.downPayment;
  let periodId = state.periodId;
  const messages: ChatMessage[] = [];

  const matchedPhone = findInstallmentPhone(text, catalog);
  if (!phone && matchedPhone) {
    phone = matchedPhone;
    downPayment = null;
    periodId = null;
    const percent = getRequiredDownPercent(phone);
    const required = getRequiredDownPayment(phone);
    messages.push({
      id: uid(),
      role: "bot",
      text: t.phoneFound(phone.name, formatPrice(phone.price), percent, formatPrice(required)),
    });
    return { state: { phone, downPayment, periodId, lang }, messages };
  }

  if (!phone) {
    messages.push({ id: uid(), role: "bot", text: t.phoneMissing });
    return { state: { phone, downPayment, periodId, lang }, messages };
  }

  if (downPayment == null) {
    if (matchedPhone) {
      phone = matchedPhone;
      const percent = getRequiredDownPercent(phone);
      const required = getRequiredDownPayment(phone);
      messages.push({
        id: uid(),
        role: "bot",
        text: t.phoneFound(phone.name, formatPrice(phone.price), percent, formatPrice(required)),
      });
      return { state: { phone, downPayment: null, periodId: null, lang }, messages };
    }

    const money = parseMoney(text);
    const required = getRequiredDownPayment(phone);
    if (money == null) {
      messages.push({
        id: uid(),
        role: "bot",
        text: t.needDown(phone.name, formatPrice(required)),
      });
      return { state: { phone, downPayment, periodId, lang }, messages };
    }
    if (money < required) {
      messages.push({
        id: uid(),
        role: "bot",
        text: t.downTooLow(getRequiredDownPercent(phone), formatPrice(required)),
      });
      return { state: { phone, downPayment, periodId, lang }, messages };
    }
    downPayment = Math.min(money, phone.price);
    messages.push({
      id: uid(),
      role: "bot",
      text: t.choosePeriod(formatPrice(phone.price - downPayment), periodOptionsLabel()),
    });
    return { state: { phone, downPayment, periodId, lang }, messages };
  }

  if (periodId == null) {
    const period = findPeriodFromText(text);
    if (!period) {
      messages.push({
        id: uid(),
        role: "bot",
        text: t.pickPeriod(periodOptionsLabel()),
      });
      return { state: { phone, downPayment, periodId, lang }, messages };
    }
    periodId = period.id;
    messages.push({
      id: uid(),
      role: "bot",
      text: summarize(lang, phone, downPayment, period),
    });
    messages.push({ id: uid(), role: "bot", text: t.afterQuote });
    return { state: { phone, downPayment, periodId, lang }, messages };
  }

  if (matchedPhone) {
    phone = matchedPhone;
    downPayment = null;
    periodId = null;
    const required = getRequiredDownPayment(phone);
    messages.push({
      id: uid(),
      role: "bot",
      text: t.switched(phone.name, formatPrice(phone.price), formatPrice(required)),
    });
    return { state: { phone, downPayment, periodId, lang }, messages };
  }

  const period = findPeriodFromText(text);
  if (period) {
    periodId = period.id;
    messages.push({
      id: uid(),
      role: "bot",
      text: summarize(lang, phone, downPayment, period),
    });
    return { state: { phone, downPayment, periodId, lang }, messages };
  }

  const money = parseMoney(text);
  if (money != null) {
    const required = getRequiredDownPayment(phone);
    if (money < required) {
      messages.push({
        id: uid(),
        role: "bot",
        text: t.stillMin(formatPrice(required)),
      });
      return { state: { phone, downPayment, periodId, lang }, messages };
    }
    downPayment = Math.min(money, phone.price);
    const activePeriod =
      findPeriodFromText(periodId) || findPeriodFromText(DEFAULT_INSTALLMENT_PERIOD_ID)!;
    messages.push({
      id: uid(),
      role: "bot",
      text: summarize(lang, phone, downPayment, activePeriod),
    });
    return { state: { phone, downPayment, periodId, lang }, messages };
  }

  const activePeriod =
    findPeriodFromText(periodId) || findPeriodFromText(DEFAULT_INSTALLMENT_PERIOD_ID)!;
  messages.push({
    id: uid(),
    role: "bot",
    text: summarize(lang, phone, downPayment, activePeriod),
  });
  return { state: { phone, downPayment, periodId, lang }, messages };
}
