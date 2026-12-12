import { createHmac, timingSafeEqual } from "crypto";

export const CUSTOMER_COOKIE_NAME = "smartlink_customer_session";
export const CUSTOMER_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;

export type CustomerSessionPayload = {
  sub: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  exp: number;
};

function getSecret() {
  return (
    process.env.CUSTOMER_SESSION_SECRET ||
    process.env.ADMIN_SESSION_SECRET ||
    "dev-only-smartlink-customer-secret"
  );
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
    if (!payload.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export function readCustomerSessionFromToken(token: string | undefined) {
  if (!token) return null;
  return decodeCustomerSession(token);
}
