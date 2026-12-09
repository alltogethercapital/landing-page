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
  await expect(nav.locator(".cog-nav-group > nav:first-child > a")).toHaveText("LP Portal");
  await expect(nav.locator(".cog-nav-tree a")).toHaveText(["Portfolio", "Financials", "Investor Updates"]);
  await expect(nav.getByRole("button", { name: "Sign out" })).toBeVisible();
  // One active marker across both groups.
  await expect(nav.locator("a[aria-current=page]")).toHaveCount(1);
  await expect(nav.locator("a[aria-current=page]")).toHaveText("Financials");
  // The group sits below the public links, behind a hairline.
  const lastPublic = await nav.locator(".cog-nav-links a").last().boundingBox();
  const label = await nav.locator(".cog-nav-group > nav:first-child > a").boundingBox();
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

test("signed in: the portal group is a terminal tree and Sign out sits below the mail and X icons", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await signInToFund(page);
  await page.goto("/lp/financials?theme=light");
  const nav = page.locator(".cog-desktop-nav");
  const tree = nav.locator(".cog-nav-tree");
  await expect(tree.locator(".cog-nav-tree-branch")).toHaveCount(3);
  // Indented: the item text starts to the right of the tree trunk.
  const label = await tree.locator(".cog-nav-tree-label").first().boundingBox();
  const header = await nav.locator(".cog-nav-group > nav:first-child > a").boundingBox();
  expect(label!.x).toBeGreaterThan(header!.x + 12);
  // Sign out is not in the portal list; it follows the contact icons.
  await expect(tree.getByRole("button", { name: "Sign out" })).toHaveCount(0);
  const contacts = await nav.locator(".cog-nav-contacts").boundingBox();
  const signOut = await nav.getByRole("button", { name: "Sign out" }).boundingBox();
  expect(signOut!.y).toBeGreaterThan(contacts!.y + contacts!.height - 1);
});

test("mobile drawer: the same tree, with Sign out at the bottom", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await signInToFund(page);
  await page.goto("/lp?view=fund&theme=dark");
  await page.getByRole("button", { name: "Open menu" }).click();
  const drawer = page.locator(".cog-mobile-menu");
  await expect(drawer.locator(".cog-nav-group > nav:first-child > a")).toHaveText("LP Portal");
  await expect(drawer.locator(".cog-nav-tree-branch")).toHaveCount(3);
  const contacts = await drawer.locator(".cog-nav-contacts").boundingBox();
  const signOut = await drawer.getByRole("button", { name: "Sign out" }).boundingBox();
  expect(signOut!.y).toBeGreaterThan(contacts!.y + contacts!.height - 1);
});


async function sidebarSnapshot(page: import("@playwright/test").Page) {
  return page.evaluate(() => {
    const pick = (selector: string) => {
      const el = document.querySelector<HTMLElement>(selector);
      if (!el) return null;
      const b = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      return {
        x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1),
        font: cs.fontFamily, size: cs.fontSize, text: el.textContent?.trim() ?? "",
      };
    };
    const group = document.querySelector<HTMLElement>(".cog-desktop-nav .cog-nav-group");
    const divider = group ? getComputedStyle(group, "::before") : null;
    return {
      logo: pick(".cog-desktop-nav .cog-nav-logo"),
      links: pick(".cog-desktop-nav .cog-nav-links"),
      lpItem: pick(".cog-desktop-nav .cog-nav-group > nav:first-child > a"),
      contacts: pick(".cog-desktop-nav .cog-nav-contacts"),
      divider: divider ? { content: divider.content, height: divider.height, width: divider.width, bg: divider.backgroundColor } : null,
    };
  });
}

test("sidebar is identical signed out and signed in, apart from the extra portal pages", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/lp-login?theme=dark");
  const out = await sidebarSnapshot(page);

  await signInToFund(page);
  await page.goto("/lp?view=fund&theme=dark");
  const signedIn = await sidebarSnapshot(page);

  for (const key of ["logo", "links", "lpItem"] as const) {
    expect(signedIn[key], key).not.toBeNull();
    expect(signedIn[key]!.x, `${key} x`).toBeCloseTo(out[key]!.x, 0);
    expect(signedIn[key]!.y, `${key} y`).toBeCloseTo(out[key]!.y, 0);
    expect(signedIn[key]!.size, `${key} font size`).toBe(out[key]!.size);
    expect(signedIn[key]!.font, `${key} font`).toBe(out[key]!.font);
  }
  expect(signedIn.lpItem!.text).toBe("LP Portal");
  expect(out.lpItem!.text).toBe("LP Portal");
  // Same divider.
  expect(signedIn.divider).toEqual(out.divider);
  // Icons keep their horizontal position.
  expect(signedIn.contacts!.x).toBeCloseTo(out.contacts!.x, 0);
  // The only additions: the tree and Sign out.
  await expect(page.locator(".cog-desktop-nav .cog-nav-tree a")).toHaveText(["Portfolio", "Financials", "Investor Updates"]);
  await expect(page.locator(".cog-desktop-nav .cog-nav-signout")).toHaveCount(1);
});

test("sign-in page shows the shared sidebar, and the sent state confirms the link", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/lp-login?theme=light");
  const nav = page.locator(".cog-desktop-nav");
  await expect(nav).toBeVisible();
  const portal = nav.locator(".cog-nav-group > nav:first-child > a");
  await expect(portal).toHaveText("LP Portal");
  await expect(portal).toHaveAttribute("aria-current", "page");
  await expect(page.locator(".lp-login-back")).toHaveCount(0);

  await page.goto("/lp-login?sent=1&theme=light");
  await expect(page.getByText("Check your email.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Use a different email" })).toBeVisible();
  await page.getByRole("button", { name: "Use a different email" }).click();
  await expect(page.getByRole("textbox", { name: "Email", exact: true })).toBeVisible();
});

test.describe("touch tablet with the sidebar", () => {
  test.use({ hasTouch: true, viewport: { width: 1180, height: 820 } });

  test("sidebar rows and sign-in controls are at least 44px tall on touch", async ({ page, browser }) => {
    await signInToFund(page);
    await page.goto("/lp?theme=dark");
    const rows = page.locator(".cog-desktop-nav .cog-nav-link, .cog-desktop-nav .cog-nav-signout-button");
    for (const row of await rows.all()) {
      const box = await row.boundingBox();
      expect(box!.height).toBeGreaterThanOrEqual(44);
    }
    const ctx = await browser.newContext({ hasTouch: true, viewport: { width: 1180, height: 820 } });
    const login = await ctx.newPage();
    await login.goto("/lp-login?theme=dark");
    for (const sel of ["#lp-email", ".lp-login-input-row button[type=submit]"]) {
      const box = await login.locator(sel).boundingBox();
      expect(box!.height, sel).toBeGreaterThanOrEqual(44);
    }
    await ctx.close();
  });
});
