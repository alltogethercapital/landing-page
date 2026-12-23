import { expect, test } from "@playwright/test";
import { signInToFund } from "./helpers/lp-session";

// Fund-tab math ties to the Schedule of Investments (SOI, Drive):
//   AUM 1,100,000 (all received) · fund cost 1,062,350.74 · undeployed 37,649.26 · H256 balance 112,000
//   fund marks 1,214,683.37 (Anthropic $150.87 intraday Dec 23; Nous Research, Moritz, DYNA Robotics and Varda Space Industries at cost). Gift fair value $45,246.64 is shown on
//   the gift rows and excluded from Projected, unrealized gain and Multiple.
//   Projected = fund marks + undeployed = AUM + unrealized gain = 1,252,332.63 · Multiple = 1.14×
const AUM = 1_100_000;
const FUND_COST = 1_062_350.74;
const UNDEPLOYED = AUM - FUND_COST;
const MARKS = 1_214_683.37;
const PROJECTED = MARKS + UNDEPLOYED;
const UNREALIZED = MARKS - FUND_COST; // fund-purchased gain only; gifts excluded

const dollars = (text: string | null) => Number((text ?? "").replace(/[^0-9.]/g, ""));

test("Fund tab: tiles, allocation and tables all tie to AUM and the SOI", async ({ page }) => {
  await signInToFund(page);
  await page.goto("/lp?section=investments");

  const tiles = page.locator(".lp-summary-grid");
  await expect(tiles.getByText("$1,100,000", { exact: true })).toBeVisible();
  await expect(tiles.getByText("$1,252,333", { exact: true })).toBeVisible();
  await expect(tiles.getByText("1.14×", { exact: true })).toBeVisible();
  await expect(tiles.locator(".lp-summary-term")).toHaveCount(3);
  await expect(page.getByLabel("About Pending")).toHaveCount(0);
  // Tie: Projected = AUM + unrealized gain; Multiple = Projected ÷ AUM.
  expect(Math.abs(AUM + UNREALIZED - PROJECTED)).toBeLessThan(0.005);
  expect(Math.round(PROJECTED)).toBe(1_252_333);
  expect((PROJECTED / AUM).toFixed(2)).toBe("1.14");

  // AUM tooltip spells the identity: funded + committed + uncommitted = AUM.
  const aumTip = (await page.locator("#lp-aum-tooltip").textContent()) ?? "";
  expect(aumTip).toContain("funded $927,351 + committed, unfunded $135,000 + uncommitted $37,649");

  // Investments list: every fund row adds up to AUM, shares are of AUM.
  const rows = page.locator(".lp-company-allocation-view .lp-figure-bar-row:not(.lp-figure-bar-row--gift)");
  const amounts = await rows.locator(".lp-figure-bar-amount").evaluateAll(
    (nodes) => nodes.map((node) => node.getAttribute("title")),
  );
  const total = amounts.reduce((sum, title) => sum + dollars(title), 0);
  expect(Math.abs(total - AUM)).toBeLessThan(40); // whole-dollar titles
  const undeployedRow = rows.filter({ hasText: "Undeployed" });
  await expect(undeployedRow).toHaveCount(1);
  expect(dollars(await undeployedRow.locator(".lp-figure-bar-amount").getAttribute("title"))).toBe(Math.round(UNDEPLOYED));
  await expect(undeployedRow.locator(".lp-figure-bar-value")).toHaveText("3.4%");
  await expect(undeployedRow.getByRole("link")).toHaveCount(0);

  // Gifts show fair value at mark, with no AUM share and no bar. Not in the AUM total above.
  const giftRows = page.locator(".lp-company-allocation-view .lp-figure-bar-row--gift");
  await expect(giftRows).toHaveCount(2);
  const gift1x = giftRows.filter({ hasText: "1X" });
  const giftFigure = giftRows.filter({ hasText: "Figure AI" });
  await expect(gift1x.locator(".lp-gift-label")).toHaveText("Gift");
  await expect(giftFigure.locator(".lp-gift-label")).toHaveText("Gift");
  await expect(gift1x.locator(".lp-figure-bar-amount")).toHaveText("$28.3K");
  await expect(giftFigure.locator(".lp-figure-bar-amount")).toHaveText("$17K");
  expect(dollars(await gift1x.locator(".lp-figure-bar-amount").getAttribute("title"))).toBe(28_258);
  expect(dollars(await giftFigure.locator(".lp-figure-bar-amount").getAttribute("title"))).toBe(16_988);
  await expect(giftRows.locator(".lp-figure-bar-value")).toHaveText(["—", "—"]);
  await expect(giftRows.locator(".lp-figure-bar-fill")).toHaveCount(0);

  // Donut: both views close to AUM and never render a blank label.
  const legend = page.locator(".lp-allocation-legend li");
  for (const view of ["By company", "By sector"]) {
    await page.getByRole("button", { name: view }).click();
    const sums = await legend.locator(".lp-allocation-amount").evaluateAll(
      (nodes) => nodes.map((node) => node.getAttribute("title")),
    );
    expect(Math.abs(sums.reduce((sum, title) => sum + dollars(title), 0) - AUM)).toBeLessThan(40);
    const names = await legend.locator(".lp-allocation-name").allTextContents();
    expect(names.every((name) => name.trim().length > 0 && name !== "undefined")).toBe(true);
    expect(names.at(-1)).toBe("Undeployed");
    const shares = await legend.locator(".lp-allocation-share").allTextContents();
    const shareTotal = shares.reduce((sum, text) => sum + Number.parseFloat(text), 0);
    expect(Math.abs(shareTotal - 100)).toBeLessThan(1.5);
  }

  // Performance closes to AUM: cost = AUM, value = Projected, multiple = Projected ÷ AUM.
  await page.goto("/lp?section=performance");
  const total_ = page.locator(".lp-performance-total-row");
  await expect(total_).toContainText("$1,100,000");
  await expect(total_).toContainText("1.14×");
  expect(Number(await total_.locator("[data-carried]").getAttribute("data-carried"))).toBe(125_233_263);

  // Insights: allocation by category is of AUM and closes with Undeployed.
  await page.goto("/lp?section=analysis");
  const category = page.locator(".lp-tab-panel:not([hidden]) .lp-figure-section").first();
  const categoryAmounts = await category.locator(".lp-figure-bar-amount").allTextContents();
  expect(Math.abs(categoryAmounts.reduce((sum, text) => sum + dollars(text), 0) - AUM)).toBeLessThan(10);
  await expect(category).toContainText("Undeployed");
  expect(await page.locator(".lp-portal-shell").innerText()).not.toContain("undefined");
});

test("Financial statements: balance sheet balances and tips quote the right capital figures", async ({ page }) => {
  await signInToFund(page);
  await page.goto("/lp/financials");
  const text = await page.locator(".lp-portal-shell").innerText();
  expect(text).not.toContain("NaN");
  const html = await page.content();
  // All $1,100,000 counts as received: no receivable, cash carries the $175,000 not yet banked.
  expect(html).toContain("$925,000 of LP capital + $2,351");
  expect(html).not.toContain("receivable");
  expect(html).not.toContain("not yet posted");
});
