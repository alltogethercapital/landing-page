import type { NextRequest } from "next/server";
import { clearLegacyLpCookies } from "@/lib/lp-auth";
import { isSameOriginRequest } from "@/lib/request-security";
import { createInvestorClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: "Request rejected." }, { status: 403 });
  }

  await clearLegacyLpCookies();
  const supabase = await createInvestorClient();
  await supabase?.auth.signOut();

  return new Response(null, { status: 303, headers: { Location: "/lp-login" } });
}
