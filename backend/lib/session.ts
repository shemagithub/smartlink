import { createHmac, timingSafeEqual } from "crypto";

export const ADMIN_COOKIE_NAME = "smartlink_admin_session";

/** Absolute session lifetime from login (hard stop). */
export const ADMIN_MAX_AGE_SECONDS = Number(
  process.env.ADMIN_SESSION_MAX_AGE_SECONDS || 60 * 60 * 8,
); // 8 hours

/** Sign out after this much inactivity, even if absolute max not reached. */
export const ADMIN_IDLE_SECONDS = Number(
  process.env.ADMIN_SESSION_IDLE_SECONDS || 60 * 30,
); // 30 minutes

/** Refresh cookie at most this often while active (seconds). */
export const ADMIN_TOUCH_SECONDS = 60;

export type SessionPayload = {
  sub: string;
  email: string;
  name: string;
  /** Absolute expiry (ms). */
  exp: number;
  /** Issued-at (ms). */
  iat: number;
  /** Last activity (ms) — used for idle timeout. */
  lastActive: number;
};

function getSecret() {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") {
    throw new Error("ADMIN_SESSION_SECRET is required in production.");
  }
  return "dev-only-smartlink-admin-secret";
}

export function encodeSession(payload: SessionPayload) {
  const body = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const signature = createHmac("sha256", getSecret()).update(body).digest("base64url");
  return `${body}.${signature}`;
}

export function decodeSession(token: string): SessionPayload | null {
  const [body, signature] = token.split(".");
  if (!body || !signature) return null;

  const expected = createHmac("sha256", getSecret()).update(body).digest("base64url");
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) {
    return null;
  }

  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SessionPayload;
    const now = Date.now();
    if (!payload.exp || payload.exp < now) return null;

    const lastActive = payload.lastActive || payload.iat || 0;
    if (!lastActive || now - lastActive > ADMIN_IDLE_SECONDS * 1000) {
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

export function readSessionFromToken(token: string | undefined) {
  if (!token) return null;
  return decodeSession(token);
}

export function createAdminSessionPayload(user: {
  id: string;
  email: string;
  name: string;
}): SessionPayload {
  const now = Date.now();
  return {
    sub: user.id,
    email: user.email,
    name: user.name,
    iat: now,
    lastActive: now,
    exp: now + ADMIN_MAX_AGE_SECONDS * 1000,
  };
}

export function touchAdminSession(session: SessionPayload): SessionPayload | null {
  const now = Date.now();
  if (session.exp < now) return null;
  if (now - session.lastActive > ADMIN_IDLE_SECONDS * 1000) return null;
  // Keep absolute expiry from login; only slide idle clock.
  return {
    ...session,
    lastActive: now,
  };
}

export function shouldRefreshAdminSession(session: SessionPayload) {
  return Date.now() - session.lastActive >= ADMIN_TOUCH_SECONDS * 1000;
}

export function adminCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ADMIN_MAX_AGE_SECONDS,
  };
}
