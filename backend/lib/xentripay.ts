import "server-only";

/**
 * XentriPay live API — Collections, Payouts, Checkout
 * Base URL: https://xentripay.com
 * Auth (docs): X-XENTRIPAY-KEY: YOUR_API_KEY
 */

const PRODUCTION_BASE = "https://xentripay.com";

export type XentriPaymentMethod = "momo" | "cc";

export type CheckoutSession = {
  id: string;
  checkoutUrl: string;
  status: string;
};

export type CheckoutPayResponse = {
  status: string;
  redirectTo?: string | null;
  gatewayUrl?: string | null;
  paymentMethod?: string;
  refid?: string;
  rid?: string;
  authkey?: string;
  tid?: string;
  reply?: string;
  success?: number;
  retcode?: number;
  message?: string;
  url?: string | null;
};

export type CollectionStatus = {
  customerRef?: string;
  rid?: string;
  refid?: string;
  status: string;
  updatedAt?: string;
  message?: string;
};

export type CollectionInitiateResponse = {
  reply?: string;
  url?: string | null;
  success?: number;
  authkey?: string;
  tid?: string;
  refid?: string;
  retcode?: number;
};

function getBaseUrl() {
  const configured = (
    process.env.XENTRIPAY_API_BASE ||
    process.env.XENTRIPAY_BASE_URL ||
    PRODUCTION_BASE
  )
    .trim()
    .replace(/\/$/, "");
  if (configured.includes("merchant.test.xentripay.com")) return configured;
  return PRODUCTION_BASE;
}

function getApiKey() {
  const key = process.env.XENTRIPAY_API_KEY?.trim();
  if (!key) {
    throw new Error("XENTRIPAY_API_KEY is not configured.");
  }
  return key;
}

export function isXentriPayConfigured() {
  return Boolean(process.env.XENTRIPAY_API_KEY?.trim());
}

export function getSiteUrl() {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
}

/** Docs: details up to 20 characters, no colons. */
export function sanitizePaymentDetails(input: string, fallback = "SmartLink order") {
  const cleaned = String(input || "")
    .replace(/:/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return (cleaned || fallback).slice(0, 20);
}

function extractMessage(data: unknown, fallback: string) {
  if (!data || typeof data !== "object") return fallback;
  const record = data as Record<string, unknown>;
  for (const key of ["message", "reply", "error", "statusMessage", "detail"]) {
    const value = record[key];
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return fallback;
}

function isGatewayFailure(data: unknown) {
  if (!data || typeof data !== "object") return false;
  const record = data as Record<string, unknown>;
  if (record.success === 0 || record.success === "0") return true;
  if (typeof record.retcode === "number" && record.retcode !== 0) return true;
  const status = String(record.status || "").toUpperCase();
  return ["FAILED", "FAILURE", "DECLINED", "CANCELLED", "CANCELED", "ERROR"].includes(status);
}

async function xentriRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const url = `${getBaseUrl()}${path}`;
  const apiKey = getApiKey();
  const response = await fetch(url, {
    ...init,
    headers: {
      Accept: "application/json",
      "Content-Type": "application/json",
      // PDF docs §2 Authentication — header name is required as shown.
      "X-XENTRIPAY-KEY": apiKey,
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  const text = await response.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text ? { message: text } : null;
  }

  if (!response.ok || isGatewayFailure(data)) {
    const isAuth = response.status === 401 || response.status === 403;
    const authMessage =
      "XentriPay auth failed. Confirm XENTRIPAY_API_KEY is the active live key from your dashboard.";
    const fallback = isAuth
      ? authMessage
      : `XentriPay request failed (${response.status || "gateway"}).`;
    const gatewayMessage = extractMessage(data, fallback);
    const message =
      isAuth && /^(unauthorized|forbidden)?$/i.test(gatewayMessage.trim())
        ? authMessage
        : isAuth && gatewayMessage !== authMessage
          ? `${authMessage} (${gatewayMessage})`
          : gatewayMessage;
    console.error(`[xentripay] ${response.status} ${path} — ${message}`);
    throw new Error(message);
  }

  return data as T;
}

export async function createCheckoutSession(input: {
  amount: number;
  customerFinalUrl: string;
  currency?: string;
}) {
  const amount = Math.round(Number(input.amount));
  if (!Number.isInteger(amount) || amount < 100) {
    throw new Error("Amount must be a whole number of at least 100 RWF.");
  }

  const session = await xentriRequest<CheckoutSession>("/api/checkout/sessions", {
    method: "POST",
    body: JSON.stringify({
      amount,
      customerFinalUrl: input.customerFinalUrl,
      currency: input.currency || "RWF",
    }),
  });

  if (!session?.id) {
    throw new Error("XentriPay did not return a checkout session.");
  }

  return session;
}

export async function payCheckoutSession(
  sessionId: string,
  input: {
    customerRef: string;
    email: string;
    cname: string;
    cnumber: string;
    msisdn: string;
    details?: string;
    pmethod: XentriPaymentMethod;
    gatewayRedirectUrl?: string;
    chargesIncluded?: boolean;
  },
) {
  if (!sessionId) {
    throw new Error("Missing XentriPay checkout session id.");
  }

  // PDF §6.2 — MoMo needs msisdn (2507…); card needs gatewayRedirectUrl.
  const body: Record<string, unknown> = {
    customerRef: input.customerRef,
    email: input.email,
    cname: input.cname,
    currency: "RWF",
    pmethod: input.pmethod,
  };

  if (input.details) {
    body.details = sanitizePaymentDetails(input.details);
  }

  if (input.pmethod === "momo") {
    body.msisdn = input.msisdn;
    body.cnumber = input.cnumber;
    body.chargesIncluded = input.chargesIncluded ?? true;
  } else {
    if (!input.gatewayRedirectUrl) {
      throw new Error("Card payments require a gateway redirect URL.");
    }
    body.gatewayRedirectUrl = input.gatewayRedirectUrl;
    if (input.msisdn) body.msisdn = input.msisdn;
    if (input.cnumber) body.cnumber = input.cnumber;
    if (typeof input.chargesIncluded === "boolean") {
      body.chargesIncluded = input.chargesIncluded;
    }
  }

  const payment = await xentriRequest<CheckoutPayResponse>(
    `/api/checkout/sessions/${encodeURIComponent(sessionId)}/pay`,
    {
      method: "POST",
      body: JSON.stringify(body),
    },
  );

  return normalizePayResponse(payment);
}

/** Direct collection initiate (PDF §3.1) — used as fallback when checkout pay fails. */
export async function initiateCollection(input: {
  email: string;
  cname: string;
  amount: number;
  cnumber: string;
  msisdn: string;
  pmethod: XentriPaymentMethod;
  customerRef: string;
  chargesIncluded?: boolean;
  redirecturl?: string;
  returl?: string;
  details?: string;
}) {
  const amount = Math.round(Number(input.amount));
  if (!Number.isInteger(amount) || amount < 100) {
    throw new Error("Amount must be a whole number of at least 100 RWF.");
  }

  const body: Record<string, unknown> = {
    email: input.email,
    cname: input.cname,
    amount,
    cnumber: input.cnumber,
    msisdn: input.msisdn,
    currency: "RWF",
    pmethod: input.pmethod,
    customerRef: input.customerRef,
    chargesIncluded: input.chargesIncluded ?? true,
  };

  if (input.details) {
    body.details = sanitizePaymentDetails(input.details);
  }

  if (input.pmethod === "cc") {
    if (!input.redirecturl) {
      throw new Error("Card payments require redirecturl.");
    }
    body.redirecturl = input.redirecturl;
    if (input.returl) body.returl = input.returl;
  }

  return xentriRequest<CollectionInitiateResponse>("/api/collections/initiate", {
    method: "POST",
    body: JSON.stringify(body),
  });
}

function normalizePayResponse(payment: CheckoutPayResponse): CheckoutPayResponse {
  const record = payment as CheckoutPayResponse & Record<string, unknown>;
  const refid =
    (typeof payment.refid === "string" && payment.refid) ||
    (typeof payment.rid === "string" && payment.rid) ||
    (typeof record.reference === "string" && record.reference) ||
    undefined;

  const gatewayUrl =
    payment.gatewayUrl ||
    (typeof payment.url === "string" ? payment.url : null) ||
    null;

  return {
    ...payment,
    status: payment.status || "PENDING",
    gatewayUrl,
    redirectTo: payment.redirectTo || null,
    refid: refid || payment.refid,
    rid: payment.rid || (refid && String(refid).startsWith("Ref") ? refid : payment.rid),
  };
}

export async function getCollectionStatus(reference: string) {
  return xentriRequest<CollectionStatus>(
    `/api/collections/status/${encodeURIComponent(reference)}`,
  );
}

/** PDF §6.3 — use customerRef (session id does not work). */
export async function getCheckoutSessionStatus(customerRef: string) {
  return xentriRequest<{ refid: string; status: string }>(
    `/api/checkout/sessions/status/${encodeURIComponent(customerRef)}`,
  );
}

export async function resolvePaymentRef(customerRef: string) {
  try {
    const status = await getCollectionStatus(customerRef);
    return {
      refid: status.rid || status.refid || null,
      status: status.status,
    };
  } catch {
    return { refid: null, status: null };
  }
}

export function mapGatewayStatus(status: string | null | undefined) {
  const value = String(status || "").toUpperCase();
  if (["SUCCESS", "SUCCESSFUL", "SUCCEEDED", "PAID", "COMPLETED"].includes(value)) {
    return "paid" as const;
  }
  if (
    ["FAILED", "FAILURE", "DECLINED", "CANCELLED", "CANCELED", "REVERSED", "NOT_FOUND"].includes(
      value,
    )
  ) {
    return "failed" as const;
  }
  if (["PENDING", "CREATED", "AWAITING", "PROCESSING"].includes(value)) {
    return "awaiting_payment" as const;
  }
  return "awaiting_payment" as const;
}

export const PAYOUT_PROVIDERS = [
  { id: "63510", label: "MTN Mobile Money" },
  { id: "63514", label: "Airtel Money" },
] as const;

export type PayoutProviderId = (typeof PAYOUT_PROVIDERS)[number]["id"];

export type WalletBalance = {
  walletId?: number;
  businessAccountId?: number;
  businessName?: string;
  balance: number;
  currency: string;
  active?: boolean;
};

export type ValidateAccountResult = {
  registeredName: string;
};

export type PayoutResult = {
  id?: number;
  businessName?: string;
  customerReference: string;
  telecomProvider?: string;
  telecomProviderId?: string;
  msisdn: string;
  transactionType?: string;
  currency?: string;
  amount: number;
  txnCharge?: number;
  status: string;
  statusMessage?: string;
  message?: string | null;
  internalRef: string;
  validatedAccountName?: string;
  narration?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

export type PayoutStatusResult = {
  timestamp?: string;
  message?: string;
  data?: {
    status?: string;
    reference_number?: string;
    amount?: string;
  };
};

export function guessPayoutProviderId(msisdnOrLocal: string): PayoutProviderId {
  const local = msisdnOrLocal.replace(/\D/g, "").replace(/^250/, "");
  if (local.startsWith("72") || local.startsWith("73")) return "63514";
  return "63510";
}

export async function getBusinessWallet() {
  return xentriRequest<WalletBalance>("/api/wallets/my-business", {
    method: "GET",
  });
}

export async function tryGetBusinessWallet(): Promise<
  | { ok: true; wallet: WalletBalance }
  | { ok: false; error: string }
> {
  if (!isXentriPayConfigured()) {
    return { ok: false, error: "Set XENTRIPAY_API_KEY to load wallet balance." };
  }
  try {
    const wallet = await getBusinessWallet();
    return { ok: true, wallet };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Could not load XentriPay wallet balance.",
    };
  }
}

export type CollectionRow = {
  id?: number;
  refid?: string;
  customerRef?: string;
  amount?: number;
  txnCharge?: number;
  walletCreditAmount?: number;
  currency?: string;
  pmethod?: string;
  status?: string;
  collectionType?: string;
  createdAt?: string;
};

export type CollectionsPage = {
  content: CollectionRow[];
  totalElements?: number;
  totalPages?: number;
  number?: number;
  size?: number;
};

export async function listCollections(input?: {
  page?: number;
  size?: number;
  sort?: string;
}) {
  const page = input?.page ?? 0;
  const size = input?.size ?? 30;
  const sort = encodeURIComponent(input?.sort || "createdAt,desc");
  const result = await xentriRequest<CollectionsPage | CollectionRow[]>(
    `/api/collections/mine?page=${page}&size=${size}&sort=${sort}`,
    { method: "GET" },
  );

  if (Array.isArray(result)) {
    return {
      content: result,
      totalElements: result.length,
      totalPages: 1,
      number: 0,
      size: result.length,
    } satisfies CollectionsPage;
  }

  return {
    content: Array.isArray(result?.content) ? result.content : [],
    totalElements: result?.totalElements ?? 0,
    totalPages: result?.totalPages ?? 0,
    number: result?.number ?? page,
    size: result?.size ?? size,
  } satisfies CollectionsPage;
}

/** PDF §4.1 — accountNumber is 07XXXXXXXX for MoMo. */
export async function validatePayoutAccount(input: {
  accountNumber: string;
  bankId: string;
}) {
  const result = await xentriRequest<ValidateAccountResult>(
    "/api/payment-requests/validate-name",
    {
      method: "POST",
      body: JSON.stringify({
        accountNumber: input.accountNumber,
        bankId: input.bankId,
      }),
    },
  );

  return {
    registeredName: String(result?.registeredName || "").trim(),
  };
}

/**
 * Live MoMo payouts use the single-initiate + OTP flow:
 * POST /api/payment-requests/single/initiate → status OTP_PENDING
 * then confirm-otp. msisdn for MoMo is local 07XXXXXXXX.
 */
export async function initiatePayout(input: {
  customerReference: string;
  telecomProviderId: string;
  msisdn: string;
  name: string;
  amount: number;
  currency?: string;
  narration?: string;
}) {
  const amount = Math.round(Number(input.amount));
  if (!Number.isInteger(amount) || amount < 1) {
    throw new Error("Payout amount must be a whole number of at least 1 RWF.");
  }

  const msisdn = String(input.msisdn || "").replace(/\D/g, "");
  if (!msisdn) {
    throw new Error("Invalid payout phone / account number.");
  }

  const body: Record<string, unknown> = {
    customerReference: input.customerReference,
    telecomProviderId: input.telecomProviderId,
    msisdn,
    name: input.name,
    transactionType: "PAYOUT",
    currency: input.currency || "RWF",
    amount,
  };

  if (input.narration?.trim()) {
    body.narration = input.narration.trim().slice(0, 120);
  }

  const payout = await xentriRequest<PayoutResult>(
    "/api/payment-requests/single/initiate",
    {
      method: "POST",
      body: JSON.stringify(body),
    },
  );

  if (!payout?.internalRef) {
    throw new Error("XentriPay did not return a payout reference.");
  }

  return payout;
}

export async function confirmPayout(input: {
  internalRef: string;
  email: string;
  otpCode: string;
}) {
  const ref = encodeURIComponent(input.internalRef);
  return xentriRequest<PayoutResult>(
    `/api/payment-requests/single/confirm-otp?internalRef=${ref}`,
    {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        otpCode: input.otpCode.trim(),
      }),
    },
  );
}

/** PDF §4.3 / dashboard status */
export async function checkPayoutStatus(customerReference: string) {
  const ref = encodeURIComponent(customerReference);
  return xentriRequest<PayoutStatusResult>(
    `/api/payment-requests/check-status?customerRef=${ref}`,
    { method: "GET" },
  );
}

export function mapPayoutStatus(status: string | null | undefined) {
  const value = String(status || "").toUpperCase();
  if (["COMPLETED", "SUCCESS", "SUCCESSFUL", "PAID"].includes(value)) {
    return "completed" as const;
  }
  if (["FAILED", "FAILURE", "REVERSED"].includes(value)) {
    return value === "REVERSED" ? ("reversed" as const) : ("failed" as const);
  }
  return "pending" as const;
}

export function getPayoutOtpEmail() {
  return (
    process.env.XENTRIPAY_PAYOUT_EMAIL?.trim() ||
    process.env.SMTP_USER?.trim() ||
    process.env.ADMIN_EMAIL?.trim() ||
    ""
  );
}
