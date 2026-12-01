import "server-only";

import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export { LP_SESSION_COOKIE, lpSessionCookieOptions } from "@/lib/lp-session-token";
import { LP_SESSION_COOKIE, lpSessionCookieOptions } from "@/lib/lp-session-token";
import { e2eAuthEnabled, hasE2eSession, LP_E2E_COOKIE, e2eSessionCookieOptions } from "@/lib/lp-e2e";
import { getInvestorPosition, getInvestorViewer } from "@/lib/lp-investor";

/** Portal access: a signed-in allowlisted email (LP, admin, or @machinespirit.com). */
export const hasValidLpSession = cache(async () => {
  if (e2eAuthEnabled() && (await hasE2eSession())) return true;
  const viewer = await getInvestorViewer();
  if (!viewer) return false;
  if (viewer.isAdmin || viewer.isStaff) return true;
  return (await getInvestorPosition()) !== null;
});

export const requireLpSession = cache(async () => {
  if (!(await hasValidLpSession())) redirect("/lp-login");
});

/** Clears leftover shared-password cookies and any local e2e session. */
export async function clearLegacyLpCookies() {
  const jar = await cookies();
  jar.set(LP_SESSION_COOKIE, "", { ...lpSessionCookieOptions, maxAge: 0 });
  if (e2eAuthEnabled()) {
    jar.set(LP_E2E_COOKIE, "", { ...e2eSessionCookieOptions, maxAge: 0 });
  }
}
