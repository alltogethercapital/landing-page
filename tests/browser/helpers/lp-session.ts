import type { Page } from "@playwright/test";

/** Local Playwright Fund-view session. Does not exist in production. */
export async function signInToFund(page: Page) {
  const secret = process.env.LP_E2E_AUTH;
  if (!secret) {
    throw new Error("LP_E2E_AUTH must be set for portal tests (local only).");
  }
  const response = await page.request.post("/api/lp/e2e-session", {
    data: { secret },
    headers: { "Content-Type": "application/json" },
  });
  if (!response.ok()) {
    throw new Error(`e2e session failed: ${response.status()} ${await response.text()}`);
  }
}
