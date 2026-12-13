import { NextRequest, NextResponse } from "next/server";
import {
  ADMIN_COOKIE_NAME,
  adminCookieOptions,
  encodeSession,
  readSessionFromToken,
  shouldRefreshAdminSession,
  touchAdminSession,
} from "@backend/lib/session";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  const isAdminPage = pathname.startsWith("/admin");
  const isAdminApi = pathname.startsWith("/api/admin");
  if (!isAdminPage && !isAdminApi) {
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  if (pathname === "/admin/login") {
    const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
    const session = readSessionFromToken(token);
    if (session) {
      return NextResponse.redirect(new URL("/admin", request.url));
    }
    return NextResponse.next({
      request: { headers: requestHeaders },
    });
  }

  const token = request.cookies.get(ADMIN_COOKIE_NAME)?.value;
  const session = readSessionFromToken(token);
  if (!session) {
    // Idle / absolute expiry or missing cookie — force login again.
    const isApi =
      pathname.startsWith("/api/") ||
      (request.method !== "GET" &&
        (request.headers.has("next-action") ||
          request.headers.get("content-type")?.includes("multipart/form-data") ||
          request.headers.get("content-type")?.includes("application/json")));

    const expiredResponse = NextResponse.redirect(
      new URL(`/admin/login?next=${encodeURIComponent(pathname)}&reason=expired`, request.url),
    );
    expiredResponse.cookies.delete(ADMIN_COOKIE_NAME);

    if (isApi || pathname.startsWith("/api/")) {
      const json = NextResponse.json(
        { error: "Session expired. Sign in again." },
        { status: 401 },
      );
      json.cookies.delete(ADMIN_COOKIE_NAME);
      return json;
    }

    // Server Actions POSTs cannot follow an HTML login redirect.
    const isServerAction =
      request.method !== "GET" &&
      (request.headers.has("next-action") ||
        request.headers.get("content-type")?.includes("multipart/form-data"));
    if (isServerAction) {
      const json = NextResponse.json(
        { error: "Session expired. Sign in again." },
        { status: 401 },
      );
      json.cookies.delete(ADMIN_COOKIE_NAME);
      return json;
    }

    return expiredResponse;
  }

  const response = NextResponse.next({
    request: { headers: requestHeaders },
  });

  // Sliding idle window while admin keeps using the panel.
  if (shouldRefreshAdminSession(session)) {
    const next = touchAdminSession(session);
    if (next) {
      response.cookies.set(ADMIN_COOKIE_NAME, encodeSession(next), adminCookieOptions());
    }
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
