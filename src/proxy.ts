import { NextRequest, NextResponse } from "next/server";
import { isRouteAllowed } from "@/lib/permissions";
import { accountIsActive, SESSION_COOKIE, STAFF_COOKIE, verifySession } from "@/lib/session";

const PUBLIC = ["/login", "/api/health"];

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (PUBLIC.some((path) => pathname === path || pathname.startsWith(`${path}/`))) {
    const session = verifySession(request.cookies.get(SESSION_COOKIE)?.value);
    const active = session && accountIsActive(session, request.cookies.get(STAFF_COOKIE)?.value);
    if (pathname.startsWith("/login") && active) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = verifySession(token);
  const active = session && accountIsActive(session, request.cookies.get(STAFF_COOKIE)?.value);
  if (!active || !session) {
    const loginUrl = new URL("/login", request.url);
    if (pathname !== "/") loginUrl.searchParams.set("next", pathname);
    const response = NextResponse.redirect(loginUrl);
    if (token) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  if (!isRouteAllowed(pathname, session.role)) {
    return NextResponse.redirect(new URL("/", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
