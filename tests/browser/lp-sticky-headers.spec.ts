import { expect, test, type Page } from "@playwright/test";
import { signInToFund } from "./helpers/lp-session";

const SHOTS = "/workspace/msc-sticky-header-2026-12-03";

const PERFORMANCE_TIPS: Array<[string, RegExp]> = [
  ["Company column", /Portfolio company or vehicle slice/],
  ["Entry column", /Valuation, cap or price at entry/],
  ["Mark column", /Latest verifiable valuation or price; no newer round = entry/],
  ["Cost column", /Cash the fund paid for the position\. Gifts are \$0/],
  ["Value column", /Cost × mark ÷ entry/],
  ["Multiple column", /Value ÷ cost/],
];

const INVESTMENT_TIPS: Array<[string, RegExp]> = [
  ["Company column", /Portfolio company or vehicle/],
  ["Amount column", /Fund cost, or undeployed capital/],
  ["AUM share column", /Row amount ÷ AUM/],
];

async function openPerformance(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await signInToFund(page);
  await page.goto("/lp?view=fund&section=performance&theme=light");
  await expect(page.locator(".lp-figure-table--perf thead th").first()).toBeVisible();
}

async function openInvestments(page: Page, width: number, height: number) {
  await page.setViewportSize({ width, height });
  await signInToFund(page);
  await page.goto("/lp?view=fund&theme=light");
  await expect(page.locator(".lp-company-allocation-head").first()).toBeVisible();
}

function view(page: Page) {
  return page.locator(".lp-figure-table-wrap .lp-scroll-area-view").first();
}

async function stickyTop(page: Page) {
  return page.locator(".lp-portal-page").evaluate((element) => {
    const probe = document.createElement("div");
    probe.style.height = "var(--lp-sticky-top)";
    probe.style.position = "absolute";
    probe.style.visibility = "hidden";
    element.appendChild(probe);
    const height = probe.getBoundingClientRect().height;
    probe.remove();
    return height;
  });
}

test("Performance column labels expose a definition on hover, focus, and tap", async ({ page }) => {
  await openPerformance(page, 1440, 1100);
  const table = page.locator(".lp-figure-table--perf");
  for (const [label, text] of PERFORMANCE_TIPS) {
    const trigger = table.getByLabel(`About ${label}`);
    await expect(trigger).toBeVisible();
    await trigger.hover();
    const tip = page.getByRole("tooltip").filter({ hasText: text });
    await expect(tip).toBeVisible();
    const triggerBox = await trigger.boundingBox();
    const tipBox = await tip.boundingBox();
    expect(triggerBox).not.toBeNull();
    expect(tipBox).not.toBeNull();
    const above = tipBox!.y + tipBox!.height <= triggerBox!.y + 2;
    const below = tipBox!.y >= triggerBox!.y + triggerBox!.height - 2;
    expect(above || below).toBe(true);
    await page.mouse.move(0, 0);
    await expect(tip).toBeHidden();
  }

  const cost = table.getByLabel("About Cost column");
  await cost.focus();
  await expect(page.getByRole("tooltip").filter({ hasText: /Gifts are \$0/ })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("tooltip").filter({ hasText: /Gifts are \$0/ })).toBeHidden();
});

test("Performance column tips are available on a phone tap", async ({ page }) => {
  await openPerformance(page, 375, 812);
  const trigger = page.locator(".lp-figure-table--perf").getByLabel("About Value column");
  await trigger.click();
  await expect(page.getByRole("tooltip").filter({ hasText: /Cost × mark ÷ entry/ })).toBeVisible();
  await page.locator(".lp-figure-table--perf tbody tr").nth(4).click();
  await expect(page.getByRole("tooltip").filter({ hasText: /Cost × mark ÷ entry/ })).toBeHidden();
});

test("Investments column labels expose a definition", async ({ page }) => {
  await openInvestments(page, 1440, 1100);
  const head = page.locator(".lp-company-allocation-head");
  for (const [label, text] of INVESTMENT_TIPS) {
    const trigger = head.getByLabel(`About ${label}`);
    await expect(trigger).toBeVisible();
    await trigger.hover();
    await expect(page.getByRole("tooltip").filter({ hasText: text })).toBeVisible();
    await page.mouse.move(0, 0);
  }
});

async function expectHeaderFrozen(page: Page, top: number) {
  const header = page.locator(".lp-figure-table--perf thead th").first();
  const box = await header.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.y).toBeGreaterThanOrEqual(top - 1);
  expect(box!.y).toBeLessThan(top + 8);
  return header;
}

for (const { name, width, height } of [
  { name: "desktop", width: 1440, height: 900 },
  { name: "tablet", width: 768, height: 1024 },
]) {
  test(`Performance header stays put while scrolling at ${name}`, async ({ page }) => {
    await openPerformance(page, width, height);
    const top = await stickyTop(page);
    await page.locator(".lp-figure-table--perf tfoot").scrollIntoViewIfNeeded();
    await expectHeaderFrozen(page, top);
    await page.screenshot({ path: `${SHOTS}/perf-${name}-scrolled.png` });
  });
}

test("Performance header stays put while scrolling at mobile", async ({ page }) => {
  await openPerformance(page, 375, 812);
  const pane = view(page);
  const top = await stickyTop(page);
  await pane.evaluate((element, offset) => {
    window.scrollBy(0, element.getBoundingClientRect().top - offset);
    element.scrollTop = Math.min(Math.max(element.scrollHeight - element.clientHeight, 0), 420);
  }, top);
  const header = page.locator(".lp-figure-table--perf thead th").first();
  const after = await header.boundingBox();
  const paneAfter = await pane.boundingBox();
  expect(after).not.toBeNull();
  expect(paneAfter).not.toBeNull();
  expect(after!.y).toBeGreaterThanOrEqual(paneAfter!.y - 1);
  expect(after!.y).toBeLessThan(paneAfter!.y + 8);
  expect(after!.y).toBeGreaterThanOrEqual(top - 1);

  await pane.evaluate((element) => {
    element.scrollLeft = Math.max(element.scrollWidth - element.clientWidth, 0);
  });
  const lastHeader = page.locator(".lp-figure-table--perf thead th").last();
  const lastBox = await lastHeader.boundingBox();
  const clientWidth = await pane.evaluate((element) => element.clientWidth);
  const paneEnd = await pane.boundingBox();
  expect(lastBox).not.toBeNull();
  expect(paneEnd).not.toBeNull();
  expect(lastBox!.x + lastBox!.width).toBeLessThanOrEqual(paneEnd!.x + clientWidth + 4);
  await pane.evaluate((element) => { element.scrollLeft = 0; });
  await page.screenshot({ path: `${SHOTS}/perf-mobile-scrolled.png` });
});

test("Performance company column stays put when scrolling horizontally on a phone", async ({ page }) => {
  await openPerformance(page, 375, 812);
  const pane = view(page);
  const company = page.locator(".lp-figure-table--perf thead th").first();
  const before = await company.boundingBox();
  expect(before).not.toBeNull();

  const scrolled = await pane.evaluate((element) => {
    const max = element.scrollWidth - element.clientWidth;
    element.scrollLeft = Math.min(Math.max(max, 0), 160);
    element.scrollTop = 240;
    return { scrollLeft: element.scrollLeft, max };
  });
  expect(scrolled.max).toBeGreaterThan(8);
  expect(scrolled.scrollLeft).toBeGreaterThan(8);

  const after = await company.boundingBox();
  expect(after).not.toBeNull();
  expect(Math.abs(after!.x - before!.x)).toBeLessThanOrEqual(2);
  expect(after!.y).toBeGreaterThanOrEqual((await pane.boundingBox())!.y - 1);
  const top = await stickyTop(page);
  await pane.evaluate((element, offset) => {
    window.scrollBy(0, element.getBoundingClientRect().top - offset);
  }, top);
  await page.screenshot({ path: `${SHOTS}/perf-mobile-scrolled-xy.png` });
});

test("Investments list header stays under the portal bar while scrolling", async ({ page }) => {
  await openInvestments(page, 1440, 900);
  const head = page.locator(".lp-company-allocation-head").first();
  const start = await head.boundingBox();
  expect(start).not.toBeNull();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const after = await head.boundingBox();
  expect(after).not.toBeNull();
  expect(after!.y).toBeLessThanOrEqual(2);
  expect(after!.y).toBeGreaterThanOrEqual(-1);
  await page.screenshot({ path: `${SHOTS}/investments-desktop-scrolled.png` });
});

test("Investments list header sticks below the phone top bar", async ({ page }) => {
  await openInvestments(page, 375, 812);
  const head = page.locator(".lp-company-allocation-head").first();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const after = await head.boundingBox();
  expect(after).not.toBeNull();
  expect(after!.y).toBeGreaterThanOrEqual(54);
  expect(after!.y).toBeLessThanOrEqual(58);
  await page.screenshot({ path: `${SHOTS}/investments-mobile-scrolled.png` });
});
