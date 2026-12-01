import { cookies } from "next/headers";
import type { NextRequest } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import {
  createE2eSessionToken,
  e2eAuthEnabled,
  e2eSessionCookieOptions,
  LP_E2E_COOKIE,
} from "@/lib/lp-e2e";

function equal(left: string, right: string) {
  const a = createHmac("sha256", "e2e").update(left).digest();
  const b = createHmac("sha256", "e2e").update(right).digest();
  return a.length === b.length && timingSafeEqual(a, b);
}

// Local Playwright only. Missing or production env returns 404.
export async function POST(request: NextRequest) {
  if (!e2eAuthEnabled()) return new Response(null, { status: 404 });
  const secret = process.env.LP_E2E_AUTH ?? "";
  const body = (await request.json().catch(() => null)) as { secret?: unknown } | null;
  const offered = typeof body?.secret === "string" ? body.secret : "";
  if (!offered || !equal(offered, secret)) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: { "Cache-Control": "no-store" } });
  }
  const jar = await cookies();
  jar.set(LP_E2E_COOKIE, createE2eSessionToken(), e2eSessionCookieOptions);
  return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
