import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { LP_SESSION_COOKIE, lpSessionCookieOptions } from "@/lib/lp-auth";
import { isSameOriginRequest } from "@/lib/request-security";
import { createInvestorClient } from "@/lib/supabase/server";

// Ends both kinds of portal session: the shared password cookie and any email-link session.
export async function POST(request: NextRequest) {
  if (!isSameOriginRequest(request)) {
    return Response.json({ error: "Request rejected." }, { status: 403 });
  }

  const cookieStore = await cookies();
  cookieStore.set(LP_SESSION_COOKIE, "", { ...lpSessionCookieOptions, maxAge: 0 });
  const supabase = await createInvestorClient();
  await supabase?.auth.signOut();

  return new Response(null, { status: 303, headers: { Location: "/lp-login" } });
}
