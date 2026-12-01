import type { NextRequest } from "next/server";
import { isSameOriginRequest } from "@/lib/request-security";
import { createInvestorClient } from "@/lib/supabase/server";

// Implicit-flow links land with tokens in the URL fragment; the confirm page
// hands them here once to store the session in SSR cookies.
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) return Response.json({ ok: false }, { status: 403 });
  const supabase = await createInvestorClient();
  if (!supabase) return Response.json({ ok: false }, { status: 503 });
  const body = (await request.json().catch(() => null)) as { access_token?: unknown; refresh_token?: unknown } | null;
  const accessToken = typeof body?.access_token === "string" ? body.access_token : "";
  const refreshToken = typeof body?.refresh_token === "string" ? body.refresh_token : "";
  if (!accessToken || !refreshToken) return Response.json({ ok: false }, { status: 400 });
  const { error } = await supabase.auth.setSession({ access_token: accessToken, refresh_token: refreshToken });
  return Response.json({ ok: !error }, { status: error ? 401 : 200, headers: { "Cache-Control": "no-store" } });
}
