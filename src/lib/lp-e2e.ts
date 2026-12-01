import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";
import { cache } from "react";
import { cookies } from "next/headers";

export const LP_E2E_COOKIE = "at_lp_e2e";

/** Local Playwright only. Never on Vercel production, even if the cookie is present. */
export function e2eAuthEnabled() {
  return process.env.VERCEL_ENV !== "production" && Boolean(process.env.LP_E2E_AUTH);
}

function sign(value: string, secret: string) {
  return createHmac("sha256", secret).update(value).digest("hex");
}

export function createE2eSessionToken() {
  const secret = process.env.LP_E2E_AUTH;
  if (!secret) throw new Error("LP_E2E_AUTH is not configured");
  const issuedAt = Math.floor(Date.now() / 1000);
  const payload = `v1.${issuedAt}`;
  return `${payload}.${sign(payload, secret)}`;
}

export function verifyE2eSessionToken(token: string | undefined) {
  const secret = process.env.LP_E2E_AUTH;
  if (!e2eAuthEnabled() || !secret || !token) return false;
  const cut = token.lastIndexOf(".");
  if (cut <= 0) return false;
  const payload = token.slice(0, cut);
  const signature = token.slice(cut + 1);
  const expected = sign(payload, secret);
  const left = Buffer.from(signature, "hex");
  const right = Buffer.from(expected, "hex");
  if (left.length !== right.length || !timingSafeEqual(left, right)) return false;
  const issuedAt = Number(payload.split(".")[1]);
  return Number.isFinite(issuedAt) && issuedAt <= Date.now() / 1000 + 60;
}

export const hasE2eSession = cache(async () => {
  if (!e2eAuthEnabled()) return false;
  const jar = await cookies();
  return verifyE2eSessionToken(jar.get(LP_E2E_COOKIE)?.value);
});

export const e2eSessionCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: 60 * 60,
};
