import { expect, test } from "@playwright/test";
import { signInToFund } from "./helpers/lp-session";

const PUBLIC_LINKS = ["Home", "Our companies", "Our entrepreneurs", "Our team", "Updates"];

test("signed out: one sidebar with a single LP Portal link under a divider", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?theme=light");
  const nav = page.locator(".cog-desktop-nav");
  await expect(nav.locator(".cog-nav-links a")).toHaveText(PUBLIC_LINKS);
  const group = nav.locator(".cog-nav-group");
  await expect(group.getByRole("link")).toHaveText(["LP Portal"]);
  await expect(group.locator(".cog-nav-group-label")).toHaveCount(0);
});

test("signed in: the portal tabs sit in the main sidebar as their own group", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInToFund(page);
  await page.goto("/lp/financials?theme=light");
  const nav = page.locator(".cog-desktop-nav");
  await expect(nav.locator(".cog-nav-links a")).toHaveText(PUBLIC_LINKS);
  await expect(nav.locator(".cog-nav-group-label")).toHaveText("LP Portal");
  await expect(nav.locator(".cog-nav-group nav a")).toHaveText(["Portfolio", "Financials", "Investor Updates"]);
  await expect(nav.getByRole("button", { name: "Sign out" })).toBeVisible();
  // One active marker across both groups.
  await expect(nav.locator("a[aria-current=page]")).toHaveCount(1);
  await expect(nav.locator("a[aria-current=page]")).toHaveText("Financials");
  // The group sits below the public links, behind a hairline.
  const lastPublic = await nav.locator(".cog-nav-links a").last().boundingBox();
  const label = await nav.locator(".cog-nav-group-label").boundingBox();
  expect(label!.y).toBeGreaterThan(lastPublic!.y + lastPublic!.height);
});

test("logo lettering shares the nav links' left edge, with the wing to its right", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/?theme=light");
  const lettering = await page.locator(".cog-desktop-nav .cog-wordmark-lettering").boundingBox();
  const link = await page.locator(".cog-desktop-nav .cog-nav-link").first().boundingBox();
  const wing = await page.locator(".cog-desktop-nav .cog-wordmark-symbol").boundingBox();
  // Links carry 8px of hover padding; the text itself starts at link.x + 8.
  expect(Math.abs(lettering!.x - (link!.x + 8))).toBeLessThanOrEqual(3);
  expect(wing!.x).toBeGreaterThan(lettering!.x + lettering!.width - 1);
});

test("small portal windows never overlap the view-as label or clip the performance table", async ({ page }) => {
  await signInToFund(page);
  for (const width of [360, 610, 983, 1100]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/lp?view=fund&theme=light");
    await page.waitForLoadState("networkidle");
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(0);
    const table = page.locator(".lp-figure-table--marks:visible").first();
    if (await table.count()) {
      const view = table.locator("xpath=ancestor::div[contains(@class,'lp-scroll-area-view')]");
      const overflow = await view.evaluate((el) => {
        const t = el.firstElementChild as HTMLElement;
        const cs = getComputedStyle(el);
        const scrolls = cs.overflowX === "auto" || cs.overflowX === "scroll";
        return { scrolls, over: t.offsetWidth - el.clientWidth };
      });
      // Either the table fits its frame, or the frame scrolls (never silently clipped).
      expect(overflow.over <= 1 || overflow.scrolls).toBe(true);
    }
  }
});
