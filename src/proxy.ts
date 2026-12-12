import { NextRequest, NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME, readSessionFromToken } from "@backend/lib/session";

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-pathname", pathname);

  if (!pathname.startsWith("/admin")) {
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
    // Server Actions POSTs cannot follow an HTML login redirect — return 401
    // so the client gets a clear failure instead of "unexpected response".
    const isServerAction =
      request.method !== "GET" &&
      (request.headers.has("next-action") ||
        request.headers.get("content-type")?.includes("multipart/form-data"));
    if (isServerAction) {
      return NextResponse.json(
        { error: "Unauthorized. Sign in again." },
        { status: 401 },
      );
    }
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next({
    request: { headers: requestHeaders },
  });
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
