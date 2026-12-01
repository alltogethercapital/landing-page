import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import {
  createLpSessionToken,
  LP_SESSION_COOKIE,
  LP_SESSION_REFRESH_AFTER_SECONDS,
  LP_SESSION_TTL_SECONDS,
  lpSessionCookieOptions,
  readLpSessionToken,
} from "@/lib/lp-session-token";
import { supabaseConfig } from "@/lib/supabase/config";

function hasSupabaseCookie(request: NextRequest) {
  return request.cookies.getAll().some((cookie) => cookie.name.startsWith("sb-") && cookie.name.includes("-auth-token"));
}

// Email-link session: refresh it here so Server Components always read a live
// access token. Returns null when there is no signed-in user.
async function emailSession(request: NextRequest) {
  const config = supabaseConfig();
  if (!config || !hasSupabaseCookie(request)) return null;
  let response = NextResponse.next({ request });
  const supabase = createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (items) => {
        for (const { name, value } of items) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of items) response.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  response.headers.set("Cache-Control", "no-store, private");
  return response;
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPortal = pathname === "/lp" || pathname.startsWith("/lp/");
  const session = readLpSessionToken(request.cookies.get(LP_SESSION_COOKIE)?.value);

  if (!session) {
    if (!isPortal) return NextResponse.next();
    // The layout still checks the email maps to an LP or admin in the database.
    return (await emailSession(request)) ?? NextResponse.redirect(new URL("/lp-login", request.url));
  }

  // A signed-in device skips the password screen (the email-link screen stays reachable).
  const response = pathname === "/lp-login" && request.nextUrl.searchParams.get("method") !== "email"
    ? NextResponse.redirect(new URL("/lp", request.url))
    : (isPortal ? ((await emailSession(request)) ?? NextResponse.next()) : NextResponse.next());

  // Rolling refresh: each visit (at most once a day) restarts the one-year window.
  const now = Math.floor(Date.now() / 1000);
  const isLegacy = session.exp - session.iat !== LP_SESSION_TTL_SECONDS;
  if (isLegacy || now - session.iat >= LP_SESSION_REFRESH_AFTER_SECONDS) {
    response.cookies.set(LP_SESSION_COOKIE, createLpSessionToken(), lpSessionCookieOptions);
  }
  return response;
}

export const config = {
  matcher: ["/lp", "/lp/:path*", "/lp-login"],
};
