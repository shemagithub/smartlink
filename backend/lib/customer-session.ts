import { createHmac, timingSafeEqual } from "crypto";

export const CUSTOMER_COOKIE_NAME = "smartlink_customer_session";

/** Absolute session lifetime from login. */
export const CUSTOMER_MAX_AGE_SECONDS = Number(
  process.env.CUSTOMER_SESSION_MAX_AGE_SECONDS || 60 * 60 * 24 * 7,
); // 7 days

/** Sign out after this much inactivity. */
export const CUSTOMER_IDLE_SECONDS = Number(
  process.env.CUSTOMER_SESSION_IDLE_SECONDS || 60 * 60 * 12,
); // 12 hours

export const CUSTOMER_TOUCH_SECONDS = 5 * 60; // refresh at most every 5 minutes

export type CustomerSessionPayload = {
  sub: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  exp: number;
  iat: number;
  lastActive: number;
};

function getSecret() {
  const secret =
    process.env.CUSTOMER_SESSION_SECRET?.trim() ||
    process.env.ADMIN_SESSION_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("CUSTOMER_SESSION_SECRET is required in production.");
  }
  return "dev-only-smartlink-customer-secret";
}

export function encodeCustomerSession(payload: CustomerSessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", getSecret()).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function decodeCustomerSession(token: string): CustomerSessionPayload | null {
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  const expected = createHmac("sha256", getSecret()).update(body).digest("base64url");
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    ) as CustomerSessionPayload;
    const now = Date.now();
    if (!payload.exp || payload.exp < now) return null;

    const lastActive = payload.lastActive || payload.iat || 0;
    if (!lastActive || now - lastActive > CUSTOMER_IDLE_SECONDS * 1000) {
      return null;
    }

    return {
      ...payload,
      iat: payload.iat || lastActive,
      lastActive,
    };
  } catch {
    return null;
  }
}

export function readCustomerSessionFromToken(token: string | undefined) {
  if (!token) return null;
  return decodeCustomerSession(token);
}

export function createCustomerSessionPayload(user: {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
}): CustomerSessionPayload {
  const now = Date.now();
  return {
    sub: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl ?? null,
    iat: now,
    lastActive: now,
    exp: now + CUSTOMER_MAX_AGE_SECONDS * 1000,
  };
}

export function touchCustomerSession(
  session: CustomerSessionPayload,
): CustomerSessionPayload | null {
  const now = Date.now();
  if (session.exp < now) return null;
  if (now - session.lastActive > CUSTOMER_IDLE_SECONDS * 1000) return null;
  return {
    ...session,
    lastActive: now,
  };
}

export function shouldRefreshCustomerSession(session: CustomerSessionPayload) {
  return Date.now() - session.lastActive >= CUSTOMER_TOUCH_SECONDS * 1000;
}

export function customerCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: CUSTOMER_MAX_AGE_SECONDS,
  };
}
