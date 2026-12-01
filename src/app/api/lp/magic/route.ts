import type { NextRequest } from "next/server";
import { isSameOriginRequest } from "@/lib/request-security";
import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "@/lib/supabase/config";

type Window = { count: number; resetAt: number };
const globalRate = globalThis as typeof globalThis & { lpMagicRequests?: Map<string, Window> };
const requests = globalRate.lpMagicRequests ?? new Map<string, Window>();
globalRate.lpMagicRequests = requests;

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

function to(destination: string) {
  return new Response(null, { status: 303, headers: { Location: destination, "Cache-Control": "no-store" } });
}

function limited(key: string, now: number) {
  const current = requests.get(key);
  if (!current || current.resetAt <= now) {
    requests.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  current.count += 1;
  return current.count > MAX_REQUESTS;
}

// Always answers the same way, so the form never reveals which emails are LPs.
// Unknown emails are refused by the database allowlist (auth.users trigger).
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return to("/lp-login?method=email&error=request");
  const config = supabaseConfig();
  if (!config) return to("/lp-login?method=email&error=config");
  // Implicit flow (no PKCE verifier cookie): the link works on any device,
  // not only the browser that asked for it.
  const supabase = createClient(config.url, config.key, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  let email = "";
  try {
    const body = await request.formData();
    email = String(body.get("email") ?? "").trim().toLowerCase();
  } catch {
    return to("/lp-login?method=email&error=request");
  }
  if (!EMAIL.test(email) || email.length > 320) return to("/lp-login?method=email&error=email");

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  if (limited(`ip:${ip}`, now) || limited(`email:${email}`, now)) {
    return to("/lp-login?method=email&error=rate");
  }

  const origin = request.headers.get("origin") ?? request.nextUrl.origin;
  await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: `${origin}/lp-login/confirm` },
  });
  return to("/lp-login?method=email&sent=1");
}
