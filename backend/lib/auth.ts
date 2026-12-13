import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@backend/lib/db";
import {
  ADMIN_COOKIE_NAME,
  adminCookieOptions,
  createAdminSessionPayload,
  encodeSession,
  readSessionFromToken,
  shouldRefreshAdminSession,
  touchAdminSession,
} from "@backend/lib/session";

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function createAdminSession(user: { id: string; email: string; name: string }) {
  const token = encodeSession(createAdminSessionPayload(user));
  const cookieStore = await cookies();
  cookieStore.set(ADMIN_COOKIE_NAME, token, adminCookieOptions());
}

export async function destroyAdminSession() {
  const cookieStore = await cookies();
  cookieStore.delete(ADMIN_COOKIE_NAME);
}

export async function getAdminSession() {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  const session = readSessionFromToken(token);
  if (!session) return null;

  // Sliding idle timeout: refresh activity while the user keeps using admin.
  if (shouldRefreshAdminSession(session)) {
    const next = touchAdminSession(session);
    if (!next) {
      cookieStore.delete(ADMIN_COOKIE_NAME);
      return null;
    }
    try {
      cookieStore.set(ADMIN_COOKIE_NAME, encodeSession(next), adminCookieOptions());
    } catch {
      // Cookie may be read-only in some render contexts; session still valid this request.
    }
    return next;
  }

  return session;
}

export async function requireAdmin() {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("UNAUTHORIZED");
  }
  return session;
}

export async function authenticateAdmin(email: string, password: string) {
  const user = await prisma.adminUser.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user) return null;
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) return null;
  return user;
}
