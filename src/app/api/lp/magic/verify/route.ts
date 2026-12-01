import type { NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { isSameOriginRequest } from "@/lib/request-security";
import { createInvestorClient } from "@/lib/supabase/server";

const TYPES = new Set<EmailOtpType>(["magiclink", "email", "signup"]);

function to(destination: string) {
  return new Response(null, { status: 303, headers: { Location: destination, "Cache-Control": "no-store" } });
}

// POST-only so mail scanners that prefetch the link cannot burn the token.
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return to("/lp-login?method=email&error=request");
  const supabase = await createInvestorClient();
  if (!supabase) return to("/lp-login?method=email&error=config");
  const body = await request.formData().catch(() => null);
  const code = String(body?.get("code") ?? "");
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    return to(error ? "/lp-login?method=email&error=expired" : "/lp/me");
  }
  const tokenHash = String(body?.get("token_hash") ?? "");
  const type = String(body?.get("type") ?? "magiclink") as EmailOtpType;
  if (!tokenHash || !TYPES.has(type)) return to("/lp-login?method=email&error=expired");
  const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
  return to(error ? "/lp-login?method=email&error=expired" : "/lp/me");
}
