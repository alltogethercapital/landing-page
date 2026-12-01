import "server-only";

import { createHash } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { isMachineSpiritEmail, normalizeEmail } from "@/lib/lp-email";
import { supabaseConfig } from "@/lib/supabase/config";

export function allowlistProof() {
  const secret = process.env.LP_SESSION_SECRET;
  if (!secret) return null;
  return createHash("sha256").update(`lp-allowlist:${secret}`).digest("hex");
}

/**
 * Server-side allowlist check. Returns:
 * - true: send a magic link (and create the auth user if needed)
 * - false: do not call Supabase (known to be outside the allowlist)
 * - null: check unavailable; caller may fall back to signInWithOtp + DB trigger
 */
export async function emailIsAllowed(email: string): Promise<boolean | null> {
  const normalized = normalizeEmail(email);
  if (isMachineSpiritEmail(normalized)) return true;
  const proof = allowlistProof();
  const config = supabaseConfig();
  if (!proof || !config) return null;
  const supabase = createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.rpc("is_portal_email", { p_email: normalized, p_proof: proof });
  if (error) return null;
  if (data === true) return true;
  if (data === false) return false;
  return null;
}
