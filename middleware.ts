import { NextRequest, NextResponse } from "next/server";
import { getSessionCookie } from "better-auth/cookies";

const AUTH_ROUTES = ["/login", "/register"];
const ONBOARDING_ROUTE = "/onboarding";
const PROTECTED_ROUTES = [
  "/dashboard",
  "/phases",
  "/finances",
  "/deadlines",
  "/resources",
  "/spain-setup",
  "/roadmaps",
];

export async function middleware(request: NextRequest) {
  const session = getSessionCookie(request);
  const { pathname } = request.nextUrl;

  const isAuthRoute = AUTH_ROUTES.some((r) => pathname.startsWith(r));
  const isProtectedRoute = PROTECTED_ROUTES.some((r) => pathname.startsWith(r));
  const isOnboardingRoute = pathname.startsWith(ONBOARDING_ROUTE);

  // Not logged in → redirect to login
  if (!session && (isProtectedRoute || isOnboardingRoute)) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  // Logged in + auth route → redirect to dashboard
  if (session && isAuthRoute) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  // Middleware can't query the DB, so onboarding state rides on a cookie set by
  // /api/onboarding. The dashboard layout re-checks against the DB and repairs
  // the cookie if it's missing (e.g. new device).
  const onboarded = request.cookies.get("onboarding_completed")?.value === "1";

  if (session && isProtectedRoute && !onboarded) {
    return NextResponse.redirect(new URL(ONBOARDING_ROUTE, request.url));
  }

  if (session && isOnboardingRoute && onboarded) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico).*)"],
};
