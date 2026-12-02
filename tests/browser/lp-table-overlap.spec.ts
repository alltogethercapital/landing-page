import { expect, test, type Page } from "@playwright/test";
import { signInToFund } from "./helpers/lp-session";

const WIDTHS = [375, 768, 1024, 1280, 1920];
const PAGES = ["/lp?view=fund", "/lp?view=fund&section=analysis", "/lp/updates"];

// Names must size their column: nothing clipped, ellipsized, or spilling into the next column.
async function clippedNames(page: Page) {
  return page.evaluate(() => {
    const selector = ".lp-allocation-name, .lp-figure-bar-label, .lp-figure-bar-label > a, .lp-figure-bar-label small, .lp-figure-compact dt, .lp-update-row-title";
    return [...document.querySelectorAll<HTMLElement>(selector)]
      .filter((el) => el.getBoundingClientRect().width > 0)
      .filter((el) => {
        const style = getComputedStyle(el);
        const range = document.createRange();
        range.selectNodeContents(el);
        const text = range.getBoundingClientRect();
        const box = el.getBoundingClientRect();
        return (
          style.textOverflow === "ellipsis" && el.scrollWidth > el.clientWidth + 1
        ) || (style.overflowX !== "visible" && el.scrollWidth > el.clientWidth + 1)
          || (style.whiteSpace === "nowrap" && text.right > box.right + 1);
      })
      .map((el) => el.textContent?.trim().slice(0, 30));
  });
}

for (const width of WIDTHS) {
  test(`portal table names are never clipped or overlapping at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await signInToFund(page);
    for (const path of PAGES) {
      await page.goto(`${path}${path.includes("?") ? "&" : "?"}theme=light`);
      await page.waitForTimeout(400);
      expect(await clippedNames(page), `${path} @${width}`).toEqual([]);
    }
  });
}

test("Finalizing allocation fits its legend and investments rows at 1024px", async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 900 });
  await signInToFund(page);
  await page.goto("/lp?view=fund");
  const name = page.locator(".lp-allocation-legend .lp-allocation-name", { hasText: "Finalizing allocation" });
  const amount = name.locator("xpath=following-sibling::*[1]");
  const nameBox = await name.boundingBox();
  const amountBox = await amount.boundingBox();
  expect(nameBox).not.toBeNull();
  expect(amountBox).not.toBeNull();
  const range = await name.evaluate((el) => {
    const r = document.createRange();
    r.selectNodeContents(el);
    return r.getBoundingClientRect().right;
  });
  expect(range).toBeLessThanOrEqual(amountBox!.x);
  expect(await name.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
});
