import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { e2eAuthEnabled, LP_E2E_COOKIE, verifyE2eSessionToken } from "@/lib/lp-e2e";
import { supabaseConfig } from "@/lib/supabase/config";
import { supabaseCookieOptions } from "@/lib/supabase/cookies";

function hasSupabaseCookie(request: NextRequest) {
  return request.cookies.getAll().some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"));
}

// Refresh the email-link session so Server Components always read a live access token.
async function emailSession(request: NextRequest) {
  const config = supabaseConfig();
  if (!config || !hasSupabaseCookie(request)) return null;
  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.key, {
    cookieOptions: supabaseCookieOptions,
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        for (const { name, value } of items) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of items) response.cookies.set(name, value, options);
      },
    },
  });
  // Verifies the JWT locally against the project's signing keys (no auth-server round
  // trip on every navigation) and still refreshes an expired session.
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return null;
  response.headers.set("Cache-Control", "no-store, private");
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPortal = pathname === "/lp" || pathname.startsWith("/lp/");
  const isLogin = pathname === "/lp-login" || pathname.startsWith("/lp-login/");
  if (!isPortal && !isLogin) return NextResponse.next();

  const session = await emailSession(request);
  if (isPortal && !session) {
    // Local Playwright can pass a short-lived e2e cookie; it is ignored in production.
    if (e2eAuthEnabled() && verifyE2eSessionToken(request.cookies.get(LP_E2E_COOKIE)?.value)) {
      return NextResponse.next();
    }
    // The layout still checks the email maps to an LP, admin, or @machinespirit.com.
    // A leftover shared-password cookie is ignored.
    return NextResponse.redirect(new URL("/lp-login", request.url));
  }
  return session ?? NextResponse.next();
}

export const config = {
  matcher: ["/lp", "/lp/:path*", "/lp-login", "/lp-login/:path*"],
};
