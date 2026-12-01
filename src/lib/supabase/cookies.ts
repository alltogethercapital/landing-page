// Shared by the proxy and the server client so the refresh token cookie
// survives browser restarts. @supabase/ssr defaults to 400 days; we set it
// explicitly. Auth still ends when the Supabase refresh token expires.
export const SUPABASE_COOKIE_MAX_AGE = 400 * 24 * 60 * 60;

export const supabaseCookieOptions = {
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  maxAge: SUPABASE_COOKIE_MAX_AGE,
};
