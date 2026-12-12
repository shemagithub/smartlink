import "server-only";

/** Live production host per XentriPay docs. Override only for test merchants. */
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
};

export type CollectionStatus = {
  customerRef?: string;
  rid?: string;
  refid?: string;
  status: string;
  updatedAt?: string;
  message?: string;
};

function getBaseUrl() {
  const configured = (process.env.XENTRIPAY_BASE_URL || PRODUCTION_BASE).replace(/\/$/, "");
  // Prefer live unless explicitly pointed at the test host.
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
      // Current docs: Authorization Bearer only. Sending X-XENTRIPAY-KEY alongside
      // can make checkout return 401 Unauthorized even with a valid key.
      Authorization: `Bearer ${apiKey}`,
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
      "XentriPay rejected this server's API key (auth failed). In the XentriPay dashboard: confirm the key is active, and ask support to allowlist this host's outbound IP.";
    const fallback = isAuth
      ? authMessage
      : `XentriPay request failed (${response.status || "gateway"}).`;
    // Prefer our auth guidance over opaque gateway bodies like "Unauthorized".
    const gatewayMessage = extractMessage(data, fallback);
    const message =
      isAuth && /^unauthorized$/i.test(gatewayMessage.trim())
        ? authMessage
        : isAuth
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

  if (!session?.id || !session?.checkoutUrl) {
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
    details: string;
    pmethod: XentriPaymentMethod;
    gatewayRedirectUrl?: string;
    chargesIncluded?: boolean;
  },
) {
  if (!sessionId) {
    throw new Error("Missing XentriPay checkout session id.");
  }

  // Docs: MoMo uses chargesIncluded; card requires gatewayRedirectUrl.
  const body: Record<string, unknown> = {
    customerRef: input.customerRef,
    email: input.email,
    cname: input.cname,
    cnumber: input.cnumber,
    msisdn: input.msisdn,
    details: input.details,
    currency: "RWF",
    pmethod: input.pmethod,
  };

  if (input.pmethod === "momo") {
    body.chargesIncluded = input.chargesIncluded ?? true;
  } else {
    if (!input.gatewayRedirectUrl) {
      throw new Error("Card payments require a gateway redirect URL.");
    }
    body.gatewayRedirectUrl = input.gatewayRedirectUrl;
    // Still allowed by docs; keep fee behaviour consistent when provided.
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

function normalizePayResponse(payment: CheckoutPayResponse): CheckoutPayResponse {
  const record = payment as CheckoutPayResponse & Record<string, unknown>;
  const refid =
    (typeof payment.refid === "string" && payment.refid) ||
    (typeof payment.rid === "string" && payment.rid) ||
    (typeof record.reference === "string" && record.reference) ||
    undefined;

  return {
    ...payment,
    status: payment.status || "PENDING",
    gatewayUrl: payment.gatewayUrl || null,
    redirectTo: payment.redirectTo || null,
    refid: refid || payment.refid,
    rid: payment.rid || (refid && refid.startsWith("Ref") ? refid : payment.rid),
  };
}

export async function getCollectionStatus(reference: string) {
  return xentriRequest<CollectionStatus>(
    `/api/collections/status/${encodeURIComponent(reference)}`,
  );
}

export async function getCheckoutSessionStatus(refid: string) {
  return xentriRequest<{ refid: string; status: string }>(
    `/api/checkout/sessions/status/${encodeURIComponent(refid)}`,
  );
}

/** Resolve provider refid shortly after pay so status polling is reliable. */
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
  if (["SUCCESS", "SUCCESSFUL", "PAID", "COMPLETED"].includes(value)) {
    return "paid" as const;
  }
  if (["FAILED", "FAILURE", "DECLINED", "CANCELLED", "CANCELED", "REVERSED"].includes(value)) {
    return "failed" as const;
  }
  if (["PENDING", "CREATED", "AWAITING", "PROCESSING"].includes(value)) {
    return "awaiting_payment" as const;
  }
  return "awaiting_payment" as const;
}

/** Provider codes: https://www.xentripay.com/api-docs/provider-codes */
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
  internalRef: string;
  validatedAccountName?: string;
  narration?: string;
  createdAt?: string;
  updatedAt?: string;
};

export function guessPayoutProviderId(msisdn: string): PayoutProviderId {
  const local = msisdn.replace(/\D/g, "").replace(/^250/, "");
  // Common Rwanda prefixes: MTN 78/79, Airtel 72/73
  if (local.startsWith("72") || local.startsWith("73")) return "63514";
  return "63510";
}

export async function getBusinessWallet() {
  return xentriRequest<WalletBalance>("/api/wallets/my-business", {
    method: "GET",
  });
}

/** Soft wallet read for admin dashboards — never throws. */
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
        accountName: "",
      }),
    },
  );

  return {
    registeredName: String(result?.registeredName || "").trim(),
  };
}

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

  const payout = await xentriRequest<PayoutResult>(
    "/api/payment-requests/single/initiate",
    {
      method: "POST",
      body: JSON.stringify({
        customerReference: input.customerReference,
        telecomProviderId: input.telecomProviderId,
        msisdn: input.msisdn,
        name: input.name,
        amount,
        currency: input.currency || "RWF",
        narration: (input.narration || "").slice(0, 120),
      }),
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

export function getPayoutOtpEmail() {
  return (
    process.env.XENTRIPAY_PAYOUT_EMAIL?.trim() ||
    process.env.SMTP_USER?.trim() ||
    process.env.ADMIN_EMAIL?.trim() ||
    ""
  );
}
