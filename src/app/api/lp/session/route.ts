import type { NextRequest } from "next/server";

// Shared access-password sign-in has been removed. Leftover clients are sent
// to the email-link screen; the old session cookie is no longer honored.
export async function POST(request: NextRequest) {
  void request;
  return new Response(null, { status: 303, headers: { Location: "/lp-login", "Cache-Control": "no-store" } });
}
