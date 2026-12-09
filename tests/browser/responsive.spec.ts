import { expect, test, type Page } from "@playwright/test";
import { signInToFund } from "./helpers/lp-session";

const WIDTHS = [375, 390, 430, 768, 1024, 1280, 1920];
const PUBLIC = ["/", "/companies", "/team", "/founders", "/updates", "/legal/privacy-policy"];
const PORTAL = [
  "/lp?view=fund",
  "/lp?view=fund&section=performance",
  "/lp?view=fund&section=analysis",
  "/lp/financials",
  "/lp/updates",
  "/lp/investments/04-replit",
];
const heightFor = (width: number) => (width <= 430 ? 844 : width <= 768 ? 1024 : 800);

async function horizontalOverflow(page: Page) {
  return page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
}

// Cells inside a table row must not render visible text over a neighbouring cell.
async function collidingCells(page: Page) {
  return page.evaluate(() => {
    const visibleTextRect = (cell: HTMLElement) => {
      let left = Infinity;
      let right = -Infinity;
      const walker = document.createTreeWalker(cell, NodeFilter.SHOW_TEXT);
      for (let node = walker.nextNode(); node; node = walker.nextNode()) {
        if (!node.textContent?.trim()) continue;
        const parent = node.parentElement;
        if (!parent || parent.closest("[role=tooltip], .lp-tip-bubble, .sr-only, [aria-hidden=true]")) continue;
        const style = getComputedStyle(parent);
        if (style.visibility === "hidden" || style.display === "none" || Number(style.opacity) === 0) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const rect of range.getClientRects()) {
          if (rect.width === 0) continue;
          left = Math.min(left, rect.left);
          right = Math.max(right, rect.right);
        }
      }
      return right > left ? { left, right } : null;
    };
    const out: string[] = [];
    for (const row of document.querySelectorAll("table tr")) {
      const cells = [...row.children] as HTMLElement[];
      for (let i = 0; i < cells.length - 1; i += 1) {
        const a = visibleTextRect(cells[i]);
        const b = visibleTextRect(cells[i + 1]);
        if (a && b && a.right > b.left + 0.5) {
          out.push(`${cells[i].textContent?.trim().slice(0, 20)} | ${cells[i + 1].textContent?.trim().slice(0, 20)}`);
        }
      }
    }
    return out;
  });
}

for (const width of WIDTHS) {
  test(`public pages never scroll sideways at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: heightFor(width) });
    for (const path of PUBLIC) {
      await page.goto(`${path}?theme=light`);
      await page.waitForTimeout(300);
      expect(await horizontalOverflow(page), `${path} @${width}`).toBeLessThanOrEqual(0);
    }
  });

  test(`portal pages never scroll sideways or collide at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: heightFor(width) });
    await signInToFund(page);
    for (const theme of ["light", "dark"]) {
      for (const path of PORTAL) {
        await page.goto(`${path}${path.includes("?") ? "&" : "?"}theme=${theme}`);
        await page.waitForTimeout(300);
        expect(await horizontalOverflow(page), `${path} ${theme} @${width}`).toBeLessThanOrEqual(0);
        expect(await collidingCells(page), `${path} ${theme} @${width} cells`).toEqual([]);
      }
    }
  });
}

test("login page is thumb friendly on a phone", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto("/lp-login?theme=light");
  const input = page.locator("input[type=email]");
  await expect(input).toBeVisible();
  const box = await input.boundingBox();
  expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  expect(await input.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  expect(await horizontalOverflow(page)).toBeLessThanOrEqual(0);
  await context.close();
});

test("portal phone nav lives in the shared menu drawer with 44px targets", async ({ browser }) => {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await signInToFund(page);
  await page.goto("/lp?view=fund&theme=light");
  await page.getByRole("button", { name: "Open menu" }).click();
  const group = page.locator(".cog-nav-group--mobile");
  await expect(group.locator(".cog-nav-group-label")).toHaveText("LP Portal/");
  const links = group.locator("a, button");
  expect(await links.count()).toBeGreaterThan(2);
  for (const link of await links.all()) {
    const box = await link.boundingBox();
    expect(box?.height ?? 0).toBeGreaterThanOrEqual(44);
  }
  await context.close();
});
