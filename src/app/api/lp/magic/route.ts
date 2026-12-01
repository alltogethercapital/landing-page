import { createHash } from "node:crypto";
import type { NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { emailIsAllowed } from "@/lib/lp-allowlist";
import { normalizeEmail } from "@/lib/lp-email";
import { isSameOriginRequest } from "@/lib/request-security";
import { supabaseConfig } from "@/lib/supabase/config";

type Window = { count: number; resetAt: number };
const globalRate = globalThis as typeof globalThis & { lpMagicRequests?: Map<string, Window> };
const requests = globalRate.lpMagicRequests ?? new Map<string, Window>();
globalRate.lpMagicRequests = requests;

const WINDOW_MS = 15 * 60 * 1000;
const MAX_REQUESTS = 5;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/;

function json(body: Record<string, unknown>, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

function to(request: NextRequest, destination: string, body: Record<string, unknown>) {
  if (wantsJson(request)) return json(body);
  return new Response(null, { status: 303, headers: { Location: destination, "Cache-Control": "no-store" } });
}

function wantsJson(request: NextRequest) {
  const accept = request.headers.get("accept") ?? "";
  const type = request.headers.get("content-type") ?? "";
  return accept.includes("application/json") || type.includes("application/json");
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

// Always answers the same way for allowed and unknown emails, so the form
// never reveals who is on the allowlist. Unknown addresses are refused
// before calling Supabase when the allowlist check is available.
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return to(request, "/lp-login?error=request", { error: "request" });
  const config = supabaseConfig();
  if (!config) return to(request, "/lp-login?error=config", { error: "config" });

  let email = "";
  try {
    if ((request.headers.get("content-type") ?? "").includes("application/json")) {
      const body = (await request.json()) as { email?: unknown };
      email = typeof body.email === "string" ? normalizeEmail(body.email) : "";
    } else {
      const body = await request.formData();
      email = normalizeEmail(String(body.get("email") ?? ""));
    }
  } catch {
    return to(request, "/lp-login?error=request", { error: "request" });
  }
  if (!EMAIL.test(email) || email.length > 320) return to(request, "/lp-login?error=email", { error: "email" });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  if (limited(`ip:${ip}`, now) || limited(`email:${email}`, now)) {
    return to(request, "/lp-login?error=rate", { error: "rate" });
  }

  const allowed = await emailIsAllowed(email);
  if (allowed === false) {
    // Same response as a successful send, including timing-ish delay.
    await new Promise((resolve) => setTimeout(resolve, 200 + createHash("sha256").update(email).digest()[0] % 200));
    return to(request, "/lp-login?sent=1", { ok: true });
  }

  const supabase = createClient(config.url, config.key, {
    auth: { flowType: "implicit", persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  // Production links must land on machinespirit.com, never the dashboard default
  // (localhost) or a preview origin. Previews still use their own origin.
  const origin = process.env.VERCEL_ENV === "production"
    ? "https://machinespirit.com"
    : (request.headers.get("origin") ?? request.nextUrl.origin);
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: true, emailRedirectTo: `${origin}/lp-login/confirm` },
  });
  if (error) {
    const status = "status" in error ? Number(error.status) : undefined;
    const code = "code" in error && typeof error.code === "string" ? error.code : "";
    const message = (error.message ?? "").toLowerCase();
    const isRate =
      status === 429 ||
      code === "over_email_send_rate_limit" ||
      message.includes("rate limit");
    // Do not log the address. The form still does not reveal allowlist membership.
    console.error("lp-magic: signInWithOtp failed", { status, code, isRate });
    return to(
      request,
      isRate ? "/lp-login?error=rate" : "/lp-login?error=request",
      { error: isRate ? "rate" : "request" },
    );
  }
  return to(request, "/lp-login?sent=1", { ok: true });
}
