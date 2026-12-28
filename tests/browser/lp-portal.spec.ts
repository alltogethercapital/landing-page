import { expect, test } from "@playwright/test";
import { signInToFund } from "./helpers/lp-session";

async function expectPerformanceTableFitsViewport(
  page: import("@playwright/test").Page,
  width: number,
) {
  const wrap = page.locator(".lp-figure-table-wrap");
  const view = wrap.locator(".lp-scroll-area-view");
  await expect(view).toBeVisible();
  expect(await view.evaluate((element) => element.scrollLeft)).toBe(0);
  // The table's own width decides; header-tip hit areas poking a few px past the frame do not clip.
  const fits = await view.evaluate((element) => {
    const style = getComputedStyle(element);
    const inner = element.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    return (element.firstElementChild as HTMLElement).offsetWidth <= inner + 1;
  });
  const name = page.locator(".lp-figure-table--marks tbody tr").filter({ hasText: "Anduril" }).getByRole("rowheader");
  const nameBox = await name.boundingBox();
  const wrapBox = await wrap.boundingBox();
  expect(nameBox).not.toBeNull();
  expect(wrapBox).not.toBeNull();
  expect(nameBox!.x).toBeGreaterThanOrEqual(wrapBox!.x - 1);
  expect(nameBox!.x + Math.min(48, nameBox!.width)).toBeLessThanOrEqual(wrapBox!.x + wrapBox!.width + 1);
  if (width >= 1280) {
    expect(fits).toBe(true);
    await expect(wrap).not.toHaveAttribute("data-overflow-end");
    await expect(wrap).not.toHaveAttribute("data-overflow-start");
  } else if (!fits) {
    await expect(wrap).toHaveAttribute("data-overflow-end", "true");
  }
}


test("publishes the November 19 portfolio with complete coverage and reconciled scenario totals", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/lp?section=updates");
  await expect(page).toHaveURL(/\/lp-login$/);
  await signInToFund(page);
  await page.goto("/lp");
  await expect(page).toHaveURL(/\/lp$/);
  const summary = page.locator(".lp-summary-grid");
  await expect(summary).toContainText("$1,100,000");
  await expect(summary).toContainText("$1,256,090");
  await expect(summary).not.toContainText("Projected gross scenario");
  await expect(page.locator(".lp-valuation-review")).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Company updates" })).toHaveCount(0);
  await page.goto("/lp?section=updates");
  await expect(page).toHaveURL(/\/lp$/);
  expect(await page.content()).not.toContain("driveFolderId");
  await page.goto("/lp?section=performance");
  const rows = await page.locator(".lp-figure-table--marks tbody tr:not(.is-gift) [data-carried]").evaluateAll(
    (elements) => elements.map((element) => Number(element.getAttribute("data-carried"))),
  );
  const total = Number(await page.locator(".lp-performance-total-row [data-carried]").getAttribute("data-carried"));
  expect(rows.reduce((sum, value) => sum + value, 0)).toBe(total);
  expect(total).toBe(125609047);

  await page.goto("/lp/investments/59-atomarine");
  await expect(page.getByText("$9,303.06", { exact: true })).toHaveCount(2);
  await expect(page.locator(".lp-detail-note")).toHaveCount(0);
  await expect(page.locator(".lp-detail-facts")).toContainText("$125M valuation cap");
  await expect(page.locator(".lp-performance")).toContainText("1.00×");
  await page.goto("/lp/investments/62-summer-engine");
  await expect(page.getByRole("heading", { name: "Summer Engine" })).toBeVisible();
  await expect(page.getByText("Uncapped (MFN-only SAFE)", { exact: true })).toHaveCount(2);
  await page.goto("/lp/investments/63-anthropic");
  await expect(page.getByRole("heading", { name: "Anthropic" })).toBeVisible();
  await expect(page.locator(".lp-performance")).toContainText("$139,067.26");
  await expect(page.locator(".lp-performance")).toContainText("1.39×");
  await expect(page.locator(".lp-performance")).toContainText("$155.06/share");
  await expect(page.locator("main")).toContainText(/Bought on the public market · Publicly traded shares/i);
  await expect(page.locator("main")).toContainText("Public market (Nasdaq: ANT)");
  for (const refunded of ["21-corgi", "36-sourcerer", "57-allia-health"]) {
    const refundedResponse = await page.goto(`/lp/investments/${refunded}`);
    expect(refundedResponse?.status()).toBe(404);
  }
  await page.goto("/lp/investments/64-commons-clinic");
  await expect(page.getByRole("heading", { name: "Commons Clinic" })).toBeVisible();
  await expect(page.locator(".lp-performance")).toContainText("$10,000");
  await page.goto("/lp/investments/66-abstract");
  await expect(page.getByRole("heading", { name: "Abstract" })).toBeVisible();
  await expect(page.locator(".lp-performance")).toContainText("$20,000");
  await expect(page.locator(".lp-performance")).toContainText("1.00×");
  await expect(page.locator(".lp-detail-facts")).toContainText("$60M valuation cap");
  await page.goto("/lp/investments/68-nous-research");
  await expect(page.getByRole("heading", { name: "Nous Research" })).toBeVisible();
  await expect(page.locator(".lp-performance")).toContainText("$20,000");
  await expect(page.locator(".lp-performance")).toContainText("1.00×");
  await page.goto("/lp/investments/69-moritz");
  await expect(page.getByRole("heading", { name: "Moritz" })).toBeVisible();
  await expect(page.locator(".lp-performance")).toContainText("$20,000");
  await expect(page.locator(".lp-performance")).toContainText("1.00×");
  await page.goto("/lp/investments/70-dyna-robotics");
  await expect(page.getByRole("heading", { name: "DYNA Robotics" })).toBeVisible();
  await expect(page.locator(".lp-performance")).toContainText("$20,000");
  await expect(page.locator(".lp-performance")).toContainText("1.00×");
  await page.goto("/lp/investments/71-varda-space-industries");
  await expect(page.getByRole("heading", { name: "Varda Space Industries" })).toBeVisible();
  await expect(page.locator(".lp-performance")).toContainText("$30,000");
  await expect(page.locator(".lp-performance")).toContainText("1.00×");
  expect((await page.goto("/lp/investments/67-bitcoin"))?.status()).toBe(404);
  for (const id of ["44-positron", "46-higgsfield", "10-starcloud"]) {
    await page.goto(`/lp/investments/${id}`);
    await expect(page.locator(".lp-performance")).toContainText("1.00×");
    await expect(page.locator(".lp-company-update-valuation")).toHaveCount(0);
  }
  await page.goto("/lp/investments/45-longshot-space");
  await expect(page.getByRole("heading", { name: "Longshot Space" })).toBeVisible();
  await expect(page.locator(".lp-performance")).toContainText("$5,000");
  await expect(page.locator(".lp-performance")).toContainText("1.00×");
  await expect(page.locator(".lp-detail-facts")).toContainText("$180M after the round");
  await page.goto("/lp?section=analysis");
  await expect(page.locator(".lp-portal-shell")).not.toContainText("NaN");
  await expect(page.locator(".lp-portal-shell")).not.toContainText("undefined");
});

test("protects, authenticates, shows the investment graph, and opens an investment", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1280, height: 900 });

  await page.goto("/lp/updates");
  await expect(page).toHaveURL(/\/lp-login$/);
  await expect(page.getByRole("heading", { name: "Investor portal." })).toHaveClass(/sr-only/);
  await expect(page.getByRole("textbox", { name: "Email", exact: true })).toBeVisible();
  // The sign-in page keeps the shared site navigation.
  await expect(page.locator(".cog-desktop-nav .cog-nav-logo, .cog-mobile-header .cog-mobile-logo").first()).toBeVisible();

  await signInToFund(page);
  await page.goto("/lp");
  await expect(page).toHaveURL(/\/lp$/);
  const portfolioSections = page.getByRole("tablist", { name: "Portfolio sections" });
  const investmentsSectionLink = portfolioSections.getByRole("tab", { name: "Investments", exact: true });
  const insightsLink = portfolioSections.getByRole("tab", { name: "Insights", exact: true });
  const performanceLink = portfolioSections.getByRole("tab", { name: "Performance", exact: true });
  await expect(portfolioSections.getByRole("tab")).toHaveText(["Investments", "Performance", "Insights"]);
  await expect(investmentsSectionLink).toHaveAttribute("aria-selected", "true");
  await expect(insightsLink).toHaveAttribute("aria-selected", "false");
  await expect(performanceLink).toHaveAttribute("aria-selected", "false");
  await expect(page.locator("#lp-portfolio-heading")).toHaveClass(/sr-only/);
  await expect(page.getByRole("button", { name: "Graph view" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Table view" })).toHaveCount(0);
  await expect(page.getByText("43 companies · 1 not-yet-allocated balance", { exact: true })).toHaveCount(0);
  await expect(page.locator(".lp-summary-grid").getByText("$1,100,000", { exact: true })).toBeVisible();
  const summaryGrid = page.locator(".lp-summary-grid");
  await expect(summaryGrid.getByText("$821,014.25", { exact: true })).toHaveCount(0);
  await expect(summaryGrid.getByText("$901,760.05", { exact: true })).toHaveCount(0);
  await expect(summaryGrid.getByText("$112,000.00", { exact: true })).toHaveCount(0);
  const aumTerm = summaryGrid.getByLabel("About AUM");
  const navTerm = summaryGrid.getByLabel("About Projected");
  const multipleTerm = summaryGrid.getByLabel("About Multiple");
  await expect(summaryGrid.locator(".lp-summary-term")).toHaveCount(3);
  await expect(aumTerm).toHaveAttribute("aria-describedby", "lp-aum-tooltip");
  await expect(navTerm).toHaveAttribute("aria-describedby", "lp-nav-tooltip");
  await expect(multipleTerm).toHaveAttribute("aria-describedby", "lp-gross-value-multiple-tooltip");
  await aumTerm.hover();
  await expect(summaryGrid.getByRole("tooltip").filter({ hasText: /Capital contributed by LPs/ })).toBeVisible();
  await navTerm.focus();
  await expect(summaryGrid.getByRole("tooltip").filter({ hasText: /AUM \$1,100,000 \+ unrealized gain \$156,090/ })).toBeVisible();
  await expect(summaryGrid.getByText("Pending")).toHaveCount(0);
  await multipleTerm.focus();
  await expect(summaryGrid.getByRole("tooltip").filter({ hasText: /Projected \$1,256,090 ÷ AUM \$1,100,000/ })).toBeVisible();
  await expect(summaryGrid.locator(".lp-summary-metric--primary")).toHaveCount(2);
  await expect(summaryGrid.getByText("AUM", { exact: true })).toBeVisible();
  await expect(summaryGrid.getByText("Projected", { exact: true })).toBeVisible();
  await expect(summaryGrid.getByText("AUM · at cost", { exact: true })).toHaveCount(0);
  await expect(summaryGrid.getByText("Projected NAV", { exact: true })).toHaveCount(0);
  await expect(summaryGrid.locator(".lp-summary-basis")).toHaveCount(0);
  await expect(summaryGrid.getByText("$1,256,090", { exact: true })).toBeVisible();
  await expect(summaryGrid.getByText("Multiple", { exact: true })).toBeVisible();
  await expect(page.getByText("Projected value multiple", { exact: true })).toHaveCount(0);
  // Multiple = Projected ÷ AUM = 1,256,090.47 ÷ 1,100,000.
  await expect(summaryGrid.getByText("1.14×", { exact: true })).toBeVisible();
  await expect(summaryGrid.getByText("1.15×")).toHaveCount(0);
  await expect(summaryGrid.getByText("1.10×")).toHaveCount(0);
  await expect(page.getByText(/Projection as of 2026-08-18/i)).toHaveCount(0);
  expect(await page.locator(".cog-nav-logo").boundingBox()).not.toBeNull();
  await expect(page.getByText(/not the fund's audited net asset value/i)).toHaveCount(0);
  await expect(page.getByText("Stripe", { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText("AngelList", { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText("Sydecar", { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText("Capital Company", { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText("Equity", { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText("SAFE", { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(page.getByText("SPV", { exact: true }).filter({ visible: true })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "All companies" })).toHaveCount(0);
  await expect(page.getByRole("group", { name: "Investment view" })).toHaveCount(0);
  await expect(page.getByPlaceholder("Search investments…")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Open search" })).toBeVisible();
  await expect(page.locator(".lp-table-controls")).toHaveCount(0);
  const portfolioTabsBox = await portfolioSections.boundingBox();
  const investmentHeaderBox = await page.locator(".lp-company-allocation-head").boundingBox();
  expect(portfolioTabsBox).not.toBeNull();
  expect(investmentHeaderBox).not.toBeNull();
  const investmentContentGap = investmentHeaderBox!.y - (portfolioTabsBox!.y + portfolioTabsBox!.height);
  expect(investmentContentGap).toBeGreaterThanOrEqual(16);
  expect(investmentContentGap).toBeLessThanOrEqual(32);
  await expect(page.locator(".lp-company-allocation-head .lp-tip-trigger").first()).toHaveText("Company");
  const allocationHeadShadow = await page.locator(".lp-company-allocation-head").evaluate(
    (element) => getComputedStyle(element).boxShadow,
  );
  expect(allocationHeadShadow).toMatch(/inset/);
  expect(allocationHeadShadow).toMatch(/1px/);
  const companyAllocationRows = page.locator(".lp-company-allocation-view .lp-figure-bar-row");
  await expect(companyAllocationRows).toHaveCount(67);
  await expect(page.locator(".lp-company-allocation-view .lp-figure-bar-row.is-lead")).toHaveCount(0);
  await expect(page.locator(".lp-company-allocation-view .pf-tile")).toHaveCount(0);
  const finalizingAllocationRow = companyAllocationRows.nth(0);
  await expect(finalizingAllocationRow).toContainText("H256 balance");
  await expect(finalizingAllocationRow).toContainText("$112K");
  // Shares are of AUM ($1,100,000), not fund cost.
  await expect(finalizingAllocationRow).toContainText("10.2%");
  await expect(companyAllocationRows.nth(2)).toContainText("Anduril");
  await expect(companyAllocationRows.nth(2)).toContainText("$88K");
  await expect(companyAllocationRows.nth(2)).toContainText("8.0%");
  const oneXAllocationRow = companyAllocationRows.filter({ hasText: "1X" });
  await expect(oneXAllocationRow).toContainText("Gift");
  await expect(oneXAllocationRow).toContainText("$28.3K");
  await expect(oneXAllocationRow).toContainText("—");
  await expect(oneXAllocationRow).not.toContainText("$24,120");
  await expect(oneXAllocationRow).not.toContainText("$24.1K");
  const figureGiftRow = companyAllocationRows.filter({ hasText: "Figure AI" });
  await expect(figureGiftRow).toContainText("Gift");
  await expect(figureGiftRow).toContainText("$17K");
  await expect(figureGiftRow).toContainText("—");
  await expect(page.locator(".lp-company-allocation-view")).not.toContainText("H256 LLC Series 3");
  await expect(page.getByText(/This view combines multiple investments/i)).toHaveCount(0);
  const allocationViewBox = await page.locator(".lp-company-allocation-view").boundingBox();
  const leadAllocationValueBox = await companyAllocationRows.nth(0).locator(".lp-figure-bar-value").boundingBox();
  expect(allocationViewBox).not.toBeNull();
  expect(leadAllocationValueBox).not.toBeNull();
  expect(
    allocationViewBox!.x + allocationViewBox!.width - leadAllocationValueBox!.x - leadAllocationValueBox!.width,
  ).toBeGreaterThanOrEqual(12);
  await page.screenshot({
    path: "output/playwright/lp-portal/company-allocation-desktop.png",
    fullPage: true,
  });
  await expect(page.locator(".lp-portfolio-table")).toHaveCount(0);
  await page.screenshot({ path: "output/playwright/lp-portal/portfolio-desktop.png", fullPage: true });

  await insightsLink.click();
  await expect(page).toHaveURL(/\/lp\?section=analysis$/);
  await expect(insightsLink).toHaveAttribute("aria-selected", "true");
  await expect(investmentsSectionLink).toHaveAttribute("aria-selected", "false");
  await expect(page.locator("#lp-figure-portfolio-at-a-glance")).toHaveClass(/sr-only/);
  await expect(page.locator("#lp-figure-concentration-and-structure")).toHaveClass(/sr-only/);
  await expect(page.locator(".lp-figure-section-head")).toHaveCount(0);
  await expect(page.locator(".lp-summary-grid")).toBeVisible();
  await expect(page.locator(".lp-summary-grid").getByText("$1,256,090", { exact: true })).toBeVisible();
  await expect(page.locator(".lp-summary-grid").getByText("1.14×", { exact: true })).toBeVisible();
  const analysisSummaryBox = await page.locator(".lp-summary-grid").boundingBox();
  const analysisTabsBox = await portfolioSections.boundingBox();
  expect(analysisSummaryBox).not.toBeNull();
  expect(analysisTabsBox).not.toBeNull();
  expect(analysisTabsBox!.y).toBeGreaterThan(analysisSummaryBox!.y + analysisSummaryBox!.height);
  const insightsHeadingBox = await page.locator(".lp-figure-heading").first().boundingBox();
  expect(insightsHeadingBox).not.toBeNull();
  const insightsContentGap = insightsHeadingBox!.y - (analysisTabsBox!.y + analysisTabsBox!.height);
  expect(Math.abs(insightsContentGap - investmentContentGap)).toBeLessThanOrEqual(1);
  await expect(page.getByRole("button", { name: "Table view" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Graph view" })).toHaveCount(0);

  const allocationFigure = page.locator(".lp-tab-panel:not([hidden]) .lp-figure-section").first();
  await expect(allocationFigure.getByRole("heading", { name: "Allocation by category" })).toBeVisible();
  await expect(allocationFigure.locator(".lp-figure-bar-row.is-lead")).toHaveCount(0);
  await expect(allocationFigure).toContainText("Defense and aerospace");
  await expect(allocationFigure).toContainText("$244,561");
  await expect(allocationFigure).toContainText("22.2%");
  await expect(allocationFigure).toContainText("H256 balance");
  await expect(allocationFigure).toContainText("$112,000");
  await expect(allocationFigure).toContainText("10.2%");
  await expect(allocationFigure).toContainText("Undeployed");
  await expect(allocationFigure).toContainText("$37,649");
  await expect(allocationFigure).toContainText("3.4%");
  await expect(allocationFigure).not.toContainText("Diversified frontier vehicle");
  const figureHeadingInsets = await allocationFigure.locator(".lp-figure-heading").first().evaluate((element) => {
    const styles = getComputedStyle(element);
    return { left: Number.parseFloat(styles.paddingLeft), right: Number.parseFloat(styles.paddingRight) };
  });
  const figureRowInsets = await allocationFigure.locator(".lp-figure-bar-row").first().evaluate((element) => {
    const styles = getComputedStyle(element);
    return { left: Number.parseFloat(styles.paddingLeft), right: Number.parseFloat(styles.paddingRight) };
  });
  const figureChartInsets = await allocationFigure.locator(".lp-figure-chart").first().evaluate((element) => {
    const styles = getComputedStyle(element);
    return { left: Number.parseFloat(styles.paddingLeft), right: Number.parseFloat(styles.paddingRight) };
  });
  for (const insets of [figureHeadingInsets, figureRowInsets, figureChartInsets]) {
    expect(insets.left).toBeGreaterThanOrEqual(16);
    expect(insets.right).toBeGreaterThanOrEqual(16);
  }
  const concentrationSection = page.locator(".lp-figure-section").filter({ hasText: "Concentration and structure" });
  await expect(concentrationSection.getByRole("heading", { name: "Ten largest positions" })).toHaveCount(0);
  await expect(concentrationSection).not.toContainText("Primary and secondary company equity together account for");
  await expect(concentrationSection.getByRole("heading", { name: "Security type" })).toBeVisible();
  for (const securityType of ["Equity", "SAFE", "Secondary", "Convertible note", "Not specified"]) {
    await expect(concentrationSection.getByText(securityType, { exact: true })).toBeVisible();
  }
  await expect(concentrationSection.getByText("SPV", { exact: true })).toHaveCount(0);
  await expect(concentrationSection).not.toContainText("Primary equity");
  await expect(concentrationSection).not.toContainText("Fund / SPV interests");
  await expect(concentrationSection.getByRole("heading", { name: "Entry round" })).toBeVisible();
  await expect(concentrationSection).not.toContainText("Anduril in Series C+");
  await expect(concentrationSection).toContainText("H256 balance");
  await expect(concentrationSection.getByRole("heading", { name: "Access channel" })).toBeVisible();
  await expect(concentrationSection.getByRole("heading", { name: "Cost by entry valuation" })).toBeVisible();
  await expect(concentrationSection.locator(".lp-figure-compact")).toHaveCount(4);
  await expect(concentrationSection.getByRole("heading", { name: "Stage" })).toHaveCount(0);
  await expect(concentrationSection.getByRole("heading", { name: "Platform" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Where we bought" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Concentration curve" })).toHaveCount(0);
  await expect(page.locator(".lp-tab-panel:not([hidden]) .lp-figure-table--marks")).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Insights" })).toHaveCount(0);
  await page.screenshot({ path: "output/playwright/lp-portal/portfolio-analysis-desktop.png", fullPage: true });

  await performanceLink.click();
  await expect(page).toHaveURL(/\/lp\?section=performance$/);
  await expect(performanceLink).toHaveAttribute("aria-selected", "true");
  await expect(investmentsSectionLink).toHaveAttribute("aria-selected", "false");
  await expect(insightsLink).toHaveAttribute("aria-selected", "false");
  await expect(page.locator("#lp-performance-section-title")).toHaveClass(/sr-only/);
  await expect(page.getByRole("heading", { name: "Allocated positions" })).toHaveCount(0);
  await expect(page.getByText("Green delta = gain vs. cost", { exact: true })).toHaveCount(0);
  const performanceTabsBox = await portfolioSections.boundingBox();
  const performanceTableBox = await page.locator(".lp-figure-table-wrap").boundingBox();
  expect(performanceTabsBox).not.toBeNull();
  expect(performanceTableBox).not.toBeNull();
  const performanceContentGap = performanceTableBox!.y - (performanceTabsBox!.y + performanceTabsBox!.height);
  expect(performanceContentGap).toBeGreaterThanOrEqual(16);
  expect(performanceContentGap).toBeLessThanOrEqual(32);
  const performanceColumnTitleStyle = await page.getByRole("columnheader", { name: "Company" }).evaluate((element) => {
    const styles = getComputedStyle(element);
    return {
      color: styles.color,
      fontFamily: styles.fontFamily,
      fontSize: styles.fontSize,
      fontWeight: styles.fontWeight,
      letterSpacing: styles.letterSpacing,
      textTransform: styles.textTransform,
      whiteSpace: styles.whiteSpace,
    };
  });
  expect(performanceColumnTitleStyle.whiteSpace).toBe("nowrap");
  const performanceRows = page.locator(".lp-figure-table--marks tbody tr");
  await expect(performanceRows).toHaveCount(69);
  await expect(page.locator(".lp-figure-table--marks thead th")).toHaveText([/Company/, /Entry/, /Mark/, /Cost/, /Value/, /Multiple/]);
  const multiples = await page.locator(".lp-figure-table--marks tbody tr:not(.lp-performance-undeployed-row) td:last-child").allTextContents();
  const multipleValues = multiples.map((text) => Number.parseFloat(text));
  expect([...multipleValues].sort((a, b) => b - a)).toEqual(multipleValues);
  const h256AndurilMark = performanceRows.filter({ hasText: "Anduril" });
  await expect(h256AndurilMark.getByRole("rowheader")).toContainText("Anduril");
  await expect(h256AndurilMark).toContainText("$60B");
  await expect(h256AndurilMark).toContainText("$100B");
  await expect(h256AndurilMark).toContainText("$88K");
  await expect(h256AndurilMark).toContainText("1.67×");
  await expect(h256AndurilMark).not.toContainText("entry valuation");
  await expect(h256AndurilMark).not.toContainText("assumed valuation");
  await expect(h256AndurilMark).not.toContainText("+$58,666.67");
  await expect(h256AndurilMark).not.toContainText("$146,666.67");
  await expect(h256AndurilMark.locator(".lp-performance-change")).toHaveClass(/is-gain/);
  await expect(h256AndurilMark.getByRole("cell").first()).toHaveAttribute("title", /entry valuation/i);
  await expect(h256AndurilMark.locator("[data-carried]")).toHaveAttribute("title", /\$146,667/);
  const andurilMarkTip = h256AndurilMark.getByRole("button", { name: /About Anduril \(H256\) mark/ });
  await expect(andurilMarkTip).toBeVisible();
  await expect(andurilMarkTip).toHaveText("$100B");
  await expect(h256AndurilMark.locator(".lp-tip-dot")).toHaveCount(0);
  await andurilMarkTip.hover();
  await expect(page.getByRole("tooltip").filter({ hasText: /Owner-directed \$100B scenario/ })).toBeVisible();
  await expect(performanceRows.filter({ hasText: "H256 LLC Series 3" })).toHaveCount(0);
  // Gifted positions: $0 cost, carried at fair value, tagged Gift.
  await expect(performanceRows.filter({ hasText: "1X" })).toHaveCount(2);
  await expect(page.locator(".lp-figure-table--marks tbody tr.is-gift")).toHaveCount(3);
  const figureGift = page.locator(".lp-figure-table--marks tbody tr.is-gift").filter({ hasText: "Figure AI" });
  await expect(figureGift).toContainText("Gift");
  await expect(figureGift.locator(".lp-gift-label")).toHaveCSS("font-size", "12px");
  await expect(figureGift.locator(".lp-gift-label")).toHaveCSS("font-family", /AtlasTypewriter|monospace/i);
  await expect(figureGift.locator("[data-carried]")).toHaveAttribute("data-carried", "1698840");
  const valuationRows = page.locator(".lp-figure-table--marks tbody tr.has-gain");
  // Anthropic is a gain at the $155.06 Dec 28 intraday price (was $157.05, the Dec 24 close; Nasdaq closed Dec 25 and the weekend).
  await expect(valuationRows).toHaveCount(7);
  for (const company of ["Replit", "Hark", "Decart.ai", "Apptronik"]) {
    const row = page.locator(".lp-figure-table--marks tbody tr").filter({ hasText: company });
    await expect(row).not.toHaveClass(/has-gain/);
    await expect(row.locator(".lp-performance-change")).toHaveClass(/is-flat/);
  }
  await expect(valuationRows.first().getByRole("rowheader")).toHaveCSS("box-shadow", "none");
  for (const [company, cost, carriedTitle] of [
    ["OpenAI", "$50K", "$73,357"],
    ["Supabase", "$10K", "$10,124"],
  ] as const) {
    const row = valuationRows.filter({ hasText: company });
    await expect(row).toContainText(cost);
    await expect(row.locator("[data-carried]")).toHaveAttribute("title", new RegExp(carriedTitle.replace("$", "\\$")));

  }
  const anthropicPerformance = performanceRows.filter({ hasText: "Anthropic" });
  await expect(anthropicPerformance.locator(".lp-performance-change")).toHaveClass(/is-gain/);
  await expect(anthropicPerformance.locator("[data-carried]")).toHaveAttribute("title", /\$139,067/);
  const positronPerformance = performanceRows.filter({ hasText: "Positron" });
  await expect(positronPerformance).toContainText("$4.5B");
  await expect(positronPerformance).not.toContainText("pre-money");
  await expect(positronPerformance).not.toContainText("At cost");
  await expect(positronPerformance).toContainText("1.00×");
  await expect(positronPerformance.locator(".lp-performance-change")).toHaveClass(/is-flat/);
  await expect(positronPerformance.getByRole("cell").nth(1)).toHaveAttribute("title", /held at cost/);
  const balanceRow = page.locator(".lp-figure-table--marks tbody tr").filter({ hasText: "H256 balance" });
  await expect(balanceRow).toHaveCount(1);
  await expect(balanceRow).toContainText("$112K");
  await expect(balanceRow).toContainText("1.00×");
  await expect(balanceRow).not.toContainText("Pending");
  // Undeployed closes the table to AUM: cost $1,100,000, value = Projected.
  const undeployedRow = page.locator(".lp-performance-undeployed-row");
  await expect(undeployedRow).toContainText("Undeployed");
  await expect(undeployedRow).toContainText("$37.6K");
  await expect(undeployedRow).toContainText("1.00×");
  const performanceTotal = page.locator(".lp-performance-total-row");
  await expect(performanceTotal).toContainText("$1,100,000");
  await expect(performanceTotal).toContainText("1.14×");
  await expect(performanceTotal).not.toContainText("1.10×");
  await expect(performanceTotal.locator("[data-carried]")).toHaveAttribute("title", /\$1,256,090/);
  await expect(performanceTotal.locator(".lp-performance-change")).toHaveClass(/is-gain/);
  await expectPerformanceTableFitsViewport(page, page.viewportSize()?.width ?? 1280);

  await expect(page.getByRole("heading", { name: "Valuation evidence" })).toHaveCount(0);
  await page.screenshot({ path: "output/playwright/lp-portal/portfolio-performance-desktop.png", fullPage: true });

  const updatesResponse = await page.goto("/lp/updates");
  expect(updatesResponse?.status()).toBe(200);
  expect(updatesResponse?.headers()["x-robots-tag"]).toBe("noindex, nofollow, noarchive");
  await expect(page.getByRole("heading", { name: "Investor Updates" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Investor Updates" })).toHaveAttribute("aria-current", "page");
  await expect(page.getByText(/at least twice per year/i)).toHaveCount(0);
  const augustUpdateLink = page.getByRole("link", { name: /Beyond the Anthropocene: Betting Together on the Post-Labor AI Economy/ });
  await expect(augustUpdateLink).toHaveAttribute("href", "/lp/updates/august-2026");
  await expect(augustUpdateLink).toHaveAttribute("aria-label", /Investor Update #1/);
  await expect(augustUpdateLink).toHaveAttribute("aria-label", /August 14, 2026/);
  await expect(page.getByText("01", { exact: true })).toHaveCount(0);
  await expect(page.getByText(/Our founding thesis/i)).toHaveCount(0);
  await expect(page.getByText(/Read update/i)).toHaveCount(0);
  await expect(page.getByText(/published update/i)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /Return to portfolio/i })).toHaveCount(0);
  await page.screenshot({ path: "output/playwright/lp-portal/updates-index-desktop.png", fullPage: true });

  await augustUpdateLink.click();
  await expect(page).toHaveURL(/\/lp\/updates\/august-2026$/);
  await expect(page.getByRole("heading", { name: "Beyond the Anthropocene" })).toBeVisible();
  await expect(page.getByText("Betting Together on the Post-Labor AI Economy", { exact: true })).toBeVisible();
  await expect(page.getByText("Investor Update #1", { exact: true })).toBeVisible();
  await expect(page.getByText("August 14, 2026", { exact: true })).toBeVisible();
  const updateCopy = page.locator(".lp-update-article-copy");
  // Published investor updates retain their dated snapshot, restated only when
  // a source position that already existed at the snapshot date was omitted.
  await expect(updateCopy).toContainText("$651,762.01");
  await expect(updateCopy).toContainText("$731,754.03");
  await expect(updateCopy).toContainText("1.12×");
  await expect(updateCopy).not.toContainText("$671,014.25");
  await expect(updateCopy).not.toContainText("$751,760.05");
  await expect(updateCopy).not.toContainText("$671,574.11");
  await expect(updateCopy).not.toContainText("1.02×");
  const updateParagraphs = updateCopy.locator(":scope > p");
  await expect(updateParagraphs).toHaveCount(16);
  await expect(updateParagraphs.nth(1)).toContainText("This is our first formal update");
  await expect(updateParagraphs.nth(2)).toContainText("We started Machine Spirit Capital for a simple reason");
  await expect(updateParagraphs.nth(3)).toContainText("Our thesis is simple");
  await expect(updateParagraphs.nth(3)).toContainText("Machine Spirit Capital exists to give our investors ownership in those companies");
  await expect(updateParagraphs.nth(4)).toContainText("We call this the post-labor economy");
  await expect(updateParagraphs.nth(5)).toContainText("Every investment therefore has to answer a direct question");
  await expect(updateParagraphs.nth(6)).toContainText("The portfolio reflects that test");
  await expect(updateParagraphs.nth(12)).toContainText("Restated October 13, 2026");
  await expect(updateParagraphs.nth(13)).toContainText("We do not know exactly which companies will define this transition");
  await expect(updateParagraphs.nth(13)).toContainText("That is how we will invest from here and how we will report to you");
  await expect(updateCopy).toContainText("at least twice per year");
  await expect(updateCopy).toContainText("1X, Figure AI, Apptronik, and Weave Robotics");
  await expect(updateCopy).toContainText("Aalo Atomics and Apollo Atomics");
  await expect(updateCopy).toContainText("Their presence is evidence, not a thesis");
  await expect(updateCopy).not.toContainText("The current landscape reinforces that view");
  await expect(updateCopy).not.toContainText("Stanford AI Index");
  await expect(updateCopy).not.toContainText("International Energy Agency");
  await expect(updateCopy).not.toContainText("That leads us to efficient compute and inference");
  await expect(updateCopy).not.toContainText("Compute makes intelligence cheaper");
  await expect(updateCopy).not.toContainText("Most positions remain at cost");
  await expect(updateCopy).not.toContainText("too early to call it performance");
  await expect(updateCopy).not.toContainText("$671,574.11");
  await expect(updateCopy).not.toContainText("30.3%");
  await expect(updateCopy).not.toContainText("$200,000 H256 LLC Series 3");
  await expect(updateCopy).not.toContainText("$88,000.00 (44%)");
  await expect(updateCopy).not.toContainText("$112,000.00 (56%)");
  await expect(page.locator(".lp-figure-section")).toHaveCount(0);
  const updateCopyText = await page.locator(".lp-update-article-copy").innerText();
  const financialReferences = updateCopyText.match(/\$(?:\d{1,3}(?:,\d{3})*|\d+)(?:\.\d+)?|[\d.]+%|[\d.]+×/g) ?? [];
  expect(financialReferences).toEqual([
    "$651,762.01",
    "$731,754.03",
    "1.12×",
    "$30,000.00",
    "$29,222.00",
    "$778.00",
    "$20,766.24",
    "$8,455.76",
    "$30,000.00",
    "$778.00",
  ]);
  const updateWordCount = updateCopyText.trim().split(/\s+/).length;
  expect(updateWordCount).toBeLessThan(800);
  // Stated only in the confidentiality footer, not in the GP-to-LP letter body.
  await expect(
    page.getByText(/not (?:administrator-reported or )?audited net asset value/i),
  ).toHaveCount(1);
  await expect(page.getByRole("heading", { name: "Checked and held flat" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Basis of preparation" })).toHaveCount(0);
  await expect(page.locator(".lp-figure-index")).toHaveCount(0);
  // First mentions of portfolio companies in the letter link to the company drawer.
  // The copy otherwise stays unadorned prose; figures live below the letter.
  const updateCompanyLinks = page.locator(".lp-update-article-copy a.lp-company-mention");
  await expect(updateCompanyLinks).not.toHaveCount(0);
  await expect(updateCompanyLinks.first()).toHaveAttribute("href", /\/lp\?company=/);
  await expect(updateCompanyLinks.first()).not.toHaveAttribute("target");
  await expect(page.locator(".lp-update-article-copy figure")).toHaveCount(0);
  await expect(page.locator(".lp-update-article-copy aside")).toHaveCount(0);
  await expect(
    page.locator(".lp-update-article-copy ol, .lp-update-article-copy ul, .lp-update-article-copy dl"),
  ).toHaveCount(0);
  await page.screenshot({ path: "output/playwright/lp-portal/update-august-2026-desktop.png", fullPage: true });

  await expect(page.getByRole("link", { name: "Machine Spirit Capital home" })).toHaveAttribute("href", "/");
  await page.getByRole("link", { name: "Machine Spirit Capital home" }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Email us" })).toBeVisible();
  await expect(page.locator(".cog-desktop-nav")).toBeVisible();
  const lpPortalLink = page.getByLabel("Primary").getByRole("link", { name: "LP Portal" });
  await expect(lpPortalLink).toHaveAttribute("href", "/lp");
  await lpPortalLink.click();
  await expect(page).toHaveURL(/\/lp$/);
  await expect(page.locator("#lp-portfolio-heading")).toHaveClass(/sr-only/);
  await expect(page.getByText(/All Together Drive · Schedule of Investments/i)).toHaveCount(0);
  await expect(page.locator(".lp-portal-footer > span")).toHaveCount(1);

  await page.waitForLoadState("networkidle");
  await page.goto("/lp/investments/43-blue-origin");
  await expect(page).toHaveURL(/43-blue-origin$/);
  await expect(page.getByText("Pending acceptance", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Data status", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Visit Blue Origin website" })).toHaveAttribute("href", "https://www.blueorigin.com/");
  await expect(page.getByRole("heading", { name: "Position" })).toBeVisible();
  await expect(page.getByText("$15,000", { exact: true })).toHaveCount(2);
  await expect(page.getByText("$130B before the round", { exact: true })).toHaveCount(2);
  await expect(page.getByText("Invested with a group · Investment held through a dedicated company", { exact: true })).toBeVisible();
  await expect(page.getByText("$0", { exact: true })).toBeVisible();
  await expect(page.getByText("Current value multiple", { exact: true })).toBeVisible();
  await expect(page.getByText("Projected value multiple", { exact: true })).toHaveCount(0);
  await expect(page.getByText("1.00×", { exact: true })).toBeVisible();
  await expect(page.getByText(/not the fund's official net asset value/i)).toHaveCount(0);
  await expect(page.getByText(/All Together Drive · Schedule of Investments/i)).toHaveCount(0);
  await expect(page.locator(".lp-portal-footer > span")).toHaveCount(1);
  await page.screenshot({ path: "output/playwright/lp-portal/detail-desktop.png", fullPage: true });

  await page.goto("/lp/investments/48-blue-origin-series-a");
  await expect(page).toHaveURL(/48-blue-origin-series-a$/);
  await expect(page.getByRole("heading", { name: "Blue Origin" })).toBeVisible();
  await expect(page.getByText("$24,974.93", { exact: true })).toHaveCount(2);

  await page.goto("/lp/investments/44-positron");
  await expect(page).toHaveURL(/44-positron$/);
  await expect(page.getByRole("link", { name: "Visit Positron website" })).toHaveAttribute("href", "https://www.positron.ai/");
  await expect(page.getByText("$20,000", { exact: true })).toHaveCount(2);
  await expect(page.getByText("$4.5B before the round", { exact: true })).toHaveCount(2);

  await page.goto("/lp/investments/35-decart-ai");
  await expect(page.getByRole("heading", { name: "Decart.ai" })).toBeVisible();
  await expect(page.getByText("Invested with a group · Shares in the company", { exact: true })).toBeVisible();
  await expect(page.getByText("AngelList", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Equity", { exact: true })).toHaveCount(0);

  await page.goto("/lp/investments/42-weave-robotics");
  await expect(page.getByRole("heading", { name: "Weave Robotics" })).toBeVisible();
  await expect(page.getByText("$5,000", { exact: true })).toHaveCount(2);

  await page.goto("/lp/investments/12-apptronik");
  await expect(page.getByRole("heading", { name: "Apptronik" })).toBeVisible();
  await expect(page.getByText("$20,766.24", { exact: true })).toHaveCount(2);

  await page.goto("/lp/investments/46-higgsfield");
  await expect(page.getByRole("heading", { name: "Higgsfield" })).toBeVisible();
  await expect(page.getByText("$10,000", { exact: true })).toHaveCount(2);
  await expect(page.getByText("$5B before the round", { exact: true })).toHaveCount(2);

  await page.goto("/lp/investments/56-ultrasonium");
  await expect(page.getByRole("heading", { name: "Ultrasonium" })).toBeVisible();
  await expect(page.getByText("$9,914.97", { exact: true })).toHaveCount(2);

  await page.goto("/lp/investments/54-rasyn");
  await expect(page.getByRole("heading", { name: "Rasyn" })).toBeVisible();
  await expect(page.getByText("$9,993.59", { exact: true })).toHaveCount(2);

  await page.goto("/lp/investments/09-h256-series-3");
  await expect(page.getByRole("heading", { name: "H256 LLC Series 3" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Vehicle allocation" })).toBeVisible();
  await expect(page.locator(".lp-vehicle-allocation")).toContainText("$88,000");
  await expect(page.locator(".lp-vehicle-allocation")).toContainText("44% deployed to Anduril in its Series H at a $60B entry valuation");
  await expect(page.locator(".lp-vehicle-allocation")).toContainText("$112,000");
  await expect(page.locator(".lp-vehicle-allocation")).toContainText("H256 balance · 56% of the vehicle · Atoms or Applied Intuition");
  await expect(page.locator(".lp-vehicle-allocation > p")).toHaveCount(0);
  await expect(page.getByText("$200,000", { exact: true })).toHaveCount(1);
  await expect(page.getByText("$258,666.67", { exact: true })).toBeVisible();
  await expect(page.getByText("$100B assumed valuation", { exact: true })).toBeVisible();

  await page.goto("/lp/investments/41-atoms");
  await expect(page.getByRole("heading", { name: "Atoms" })).toBeVisible();
  await expect(page.getByText("$9,350", { exact: true })).toHaveCount(2);

  await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
  await expect(page.getByLabel("Account options")).toHaveCount(0);
});

test("shows the reconciled Rasyn allocation and cash-evidence boundary", async ({ page }) => {
  await page.goto("/lp-login");
  await signInToFund(page);
  await page.goto("/lp");
  await expect(page).toHaveURL(/\/lp$/);

  await page.goto("/lp/investments/54-rasyn");
  await expect(page.getByRole("heading", { name: "Rasyn" })).toBeVisible();
  await expect(page.getByText("$9,993.59", { exact: true })).toHaveCount(2);
});

test("shows the reconciled second Blue Origin allocation and cash-evidence boundary", async ({ page }) => {
  await page.goto("/lp-login");
  await signInToFund(page);
  await page.goto("/lp");
  await expect(page).toHaveURL(/\/lp$/);

  await page.goto("/lp/investments/48-blue-origin-series-a");
  await expect(page.getByRole("heading", { name: "Blue Origin" })).toBeVisible();
  await expect(page.getByText("$24,974.93", { exact: true })).toHaveCount(2);
});

test("shows the final Apptronik allocation and restated August snapshot", async ({ page }) => {
  await page.goto("/lp-login");
  await signInToFund(page);
  await page.goto("/lp");
  await expect(page).toHaveURL(/\/lp$/);

  await page.goto("/lp/investments/12-apptronik");
  await expect(page.getByRole("heading", { name: "Apptronik" })).toBeVisible();
  await expect(page.getByText("$20,766.24", { exact: true })).toHaveCount(2);

  await page.goto("/lp/updates/august-2026");
  const updateCopy = page.locator(".lp-update-article-copy");
  await expect(updateCopy).toContainText("$651,762.01");
  await expect(updateCopy).toContainText("$731,754.03");
  await expect(updateCopy).toContainText("Restated October 13, 2026");
  await expect(updateCopy).toContainText("final allocation is $20,766.24");
  await expect(updateCopy).toContainText("no additional refund or platform credit is recorded without transaction evidence");
});

test("renders the login, portfolio, and detail views at every supported layout", async ({ browser }) => {
  test.setTimeout(90_000);

  const viewports = [
    { name: "phone", width: 390, height: 844 },
    { name: "tablet", width: 768, height: 1024 },
    { name: "compact-desktop", width: 1285, height: 1320 },
    { name: "review-desktop", width: 1297, height: 1297 },
    { name: "desktop", width: 1440, height: 1000 },
    { name: "wide", width: 1920, height: 1080 },
  ];

  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport });
    const page = await context.newPage();

    await page.goto("/lp-login");
    await expect(page.getByRole("heading", { name: "Investor portal." })).toHaveClass(/sr-only/);
    await expect(page.getByRole("textbox", { name: "Email", exact: true })).toBeVisible();
    const loginInput = page.locator("#lp-email");
    await expect(loginInput).toHaveAttribute("type", "email");
    await expect(loginInput).toHaveAttribute("autocomplete", "email");
    await expect(loginInput).toHaveAttribute("name", "email");
    const formBox = await page.locator(".lp-login-form").boundingBox();
    const inputBox = await loginInput.boundingBox();
    expect(formBox).not.toBeNull();
    if (viewport.width <= 768) {
      // Touch layouts: thumb-sized field; 16px type so iOS never zooms on focus.
      expect(inputBox!.height).toBeGreaterThanOrEqual(44);
      expect(await loginInput.evaluate((el) => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
    } else {
      expect(inputBox!.height).toBeLessThanOrEqual(32);
    }
    expect(Math.abs(inputBox!.width - formBox!.width)).toBeLessThanOrEqual(2);
    const login = page.getByRole("button", { name: /Get sign-in link/ });
    await expect(login).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await expect(login).toHaveCSS("font-size", "11px");
    const sendBox = await login.boundingBox();
    expect(Math.abs(sendBox!.width - inputBox!.width)).toBeLessThanOrEqual(2);
    expect(sendBox!.y).toBeGreaterThan(inputBox!.y + inputBox!.height + 8);
    // No Back link and no second logo in the form: the shared sidebar/header carries the logo.
    await expect(page.locator(".lp-login-back")).toHaveCount(0);
    await expect(page.locator(".lp-login-mark")).toHaveCount(0);
    await expect(page.locator(".cog-wordmark-tag")).toHaveCount(0);
    const viewportSize = page.viewportSize()!;
    if (viewport.width >= 900) {
      // Centred in the content column, between the sidebar rail and the right rail.
      const rail = 320;
      const end = viewportSize.width - 154;
      expect(Math.abs(formBox!.x + formBox!.width / 2 - (rail + end) / 2)).toBeLessThanOrEqual(40);
    } else {
      expect(Math.abs(formBox!.x + formBox!.width / 2 - viewportSize.width / 2)).toBeLessThanOrEqual(6);
    }
    // Upper third: the cluster starts near 30–35vh on desktop, and stays above mid-page on mobile.
    if (viewport.width >= 900) {
      expect(formBox!.y).toBeGreaterThan(viewportSize.height * 0.2);
      expect(formBox!.y + formBox!.height / 2).toBeLessThan(viewportSize.height * 0.6);
    } else {
      expect(formBox!.y).toBeGreaterThanOrEqual(70);
      expect(formBox!.y + formBox!.height / 2).toBeLessThan(viewportSize.height * 0.6);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.screenshot({
      path: `output/playwright/lp-portal/login-${viewport.name}.png`,
      fullPage: true,
    });

    await signInToFund(page);
    await page.goto("/lp");
    await expect(page).toHaveURL(/\/lp$/);
    await expect(page.locator("#lp-portfolio-heading")).toHaveClass(/sr-only/);
    // Below 900px the portal group lives in the shared menu drawer.
    if (viewport.width <= 899) await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("button", { name: "Sign out" })).toBeVisible();
    if (viewport.width <= 899) await page.getByRole("button", { name: "Close menu" }).click();
    const portfolioSections = page.getByRole("tablist", { name: "Portfolio sections" });
    await expect(portfolioSections.getByRole("tab", { name: "Investments", exact: true })).toHaveAttribute("aria-selected", "true");
    await expect(portfolioSections.getByRole("tab", { name: "Insights", exact: true })).toBeVisible();
    await expect(portfolioSections.getByRole("tab", { name: "Performance", exact: true })).toBeVisible();
    const tabLinkBoxes = await portfolioSections.getByRole("tab").evaluateAll((links) => links.map((link) => {
      const box = link.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom };
    }));
    expect(Math.max(...tabLinkBoxes.map((box) => box.top)) - Math.min(...tabLinkBoxes.map((box) => box.top))).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);

    const portalGuideCount = await page.locator(".lp-portal-page").evaluate((element) =>
      (getComputedStyle(element, "::before").backgroundImage.match(/linear-gradient/g) ?? []).length,
    );
    expect(portalGuideCount).toBeGreaterThanOrEqual(2);

    const pageBox = await page.locator(".lp-portal-page").boundingBox();
    const summaryBox = await page.locator(".lp-summary-grid").boundingBox();
    expect(pageBox).not.toBeNull();
    expect(summaryBox).not.toBeNull();
    expect(summaryBox!.x).toBeGreaterThan(pageBox!.x);
    expect(summaryBox!.x + summaryBox!.width).toBeLessThanOrEqual(pageBox!.x + pageBox!.width + 1);

    const navBox = await page.locator(viewport.width <= 899 ? ".cog-mobile-header" : ".cog-desktop-nav").boundingBox();
    expect(navBox).not.toBeNull();
    if (viewport.width <= 899) {
      expect(navBox!.height).toBeLessThanOrEqual(110);
    } else {
      expect(navBox!.height).toBeGreaterThan(120);
    }

    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("button", { name: "Graph view" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Table view" })).toHaveCount(0);
    const investmentTabsBox = await portfolioSections.boundingBox();
    const investmentHeadingBox = await page.locator(".lp-company-allocation-head").boundingBox();
    expect(investmentTabsBox).not.toBeNull();
    expect(investmentHeadingBox).not.toBeNull();
    const viewportInvestmentGap = investmentHeadingBox!.y - (investmentTabsBox!.y + investmentTabsBox!.height);
    expect(viewportInvestmentGap).toBeGreaterThanOrEqual(16);
    expect(viewportInvestmentGap).toBeLessThanOrEqual(32);
    await expect(page.getByRole("heading", { name: "All companies" })).toHaveCount(0);
    await expect(page.locator(".lp-company-allocation-view .lp-figure-bar-row")).toHaveCount(67);
    await expect(page.locator(".lp-company-allocation-view .pf-tile")).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    if (viewport.width <= 768) {
      await page.screenshot({
        path: "output/playwright/lp-portal/company-allocation-phone.png",
        fullPage: true,
      });
    }

    await portfolioSections.getByRole("tab", { name: "Insights", exact: true }).click();
    await expect(page).toHaveURL(/\/lp\?section=analysis$/);
    await expect(page.locator("#lp-figure-portfolio-at-a-glance")).toHaveClass(/sr-only/);
    await expect(page.locator("#lp-figure-concentration-and-structure")).toHaveClass(/sr-only/);
    await expect(page.getByRole("heading", { name: "Investments" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Table view" })).toHaveCount(0);
    const insightsTabsBox = await portfolioSections.boundingBox();
    const insightsHeadingBox = await page.locator(".lp-figure-heading").first().boundingBox();
    expect(insightsTabsBox).not.toBeNull();
    expect(insightsHeadingBox).not.toBeNull();
    const viewportInsightsGap = insightsHeadingBox!.y - (insightsTabsBox!.y + insightsTabsBox!.height);
    expect(Math.abs(viewportInsightsGap - viewportInvestmentGap)).toBeLessThanOrEqual(1);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.screenshot({
      path: `output/playwright/lp-portal/portfolio-analysis-${viewport.name}.png`,
      fullPage: true,
    });
    await page.getByRole("tablist", { name: "Portfolio sections" })
      .getByRole("tab", { name: "Performance", exact: true })
      .click();
    await expect(page).toHaveURL(/\/lp\?section=performance$/);
    await expect(page.getByRole("heading", { name: "Allocated positions" })).toHaveCount(0);
    await expect(page.getByText("Green delta = gain vs. cost", { exact: true })).toHaveCount(0);
    await expect(page.locator(".lp-figure-table--marks tbody tr")).toHaveCount(69);
    await expect(page.locator(".lp-figure-table--marks tbody tr").filter({ hasText: "H256 balance" })).toHaveCount(1);
    await expect(page.locator(".lp-performance-undeployed-row")).toContainText("Undeployed");
    await expect(page.locator("#lp-performance-section-title")).toHaveClass(/sr-only/);
    const performanceTabsBox = await page.getByRole("tablist", { name: "Portfolio sections" }).boundingBox();
    const performanceTableBox = await page.locator(".lp-figure-table-wrap").boundingBox();
    expect(performanceTabsBox).not.toBeNull();
    expect(performanceTableBox).not.toBeNull();
    const viewportPerformanceGap = performanceTableBox!.y - (performanceTabsBox!.y + performanceTabsBox!.height);
    expect(viewportPerformanceGap).toBeGreaterThanOrEqual(16);
    expect(viewportPerformanceGap).toBeLessThanOrEqual(32);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await expectPerformanceTableFitsViewport(page, viewport.width);
    await page.screenshot({
      path: `output/playwright/lp-portal/portfolio-performance-${viewport.name}.png`,
      fullPage: true,
    });
    await page.getByRole("tablist", { name: "Portfolio sections" })
      .getByRole("tab", { name: "Investments", exact: true })
      .click();
    await expect(page).toHaveURL(/\/lp$/);

    await page.screenshot({
      path: `output/playwright/lp-portal/portfolio-${viewport.name}.png`,
      fullPage: true,
    });

    if (viewport.width <= 899) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("link", { name: "Investor Updates" }).click();
    await expect(page).toHaveURL(/\/lp\/updates$/);
    await expect(page.getByRole("heading", { name: "Investor Updates" })).toBeVisible();
    if (viewport.width <= 899) await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("link", { name: "Investor Updates" })).toHaveAttribute("aria-current", "page");
    if (viewport.width <= 899) await page.getByRole("button", { name: "Close menu" }).click();
    await expect(page.getByRole("link", { name: /Beyond the Anthropocene: Betting Together on the Post-Labor AI Economy/ })).toBeVisible();
    if (viewport.width >= 1285) {
      const updateTitleLineCount = await page
        .getByRole("link", { name: /Beyond the Anthropocene: Betting Together on the Post-Labor AI Economy/ })
        .locator(".lp-update-row-title")
        .evaluate((element) => {
          const range = document.createRange();
          range.selectNodeContents(element);
          return Array.from(range.getClientRects()).filter((rect) => rect.width > 0).length;
        });
      expect(updateTitleLineCount).toBe(1);
    }
    await expect(page.getByRole("link", { name: "Machine Spirit Capital home" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.screenshot({
      path: `output/playwright/lp-portal/updates-index-${viewport.name}.png`,
      fullPage: true,
    });

    await page.getByRole("link", { name: /Beyond the Anthropocene: Betting Together on the Post-Labor AI Economy/ }).click();
    await expect(page).toHaveURL(/\/lp\/updates\/august-2026$/);
    await expect(page.getByRole("heading", { name: "Beyond the Anthropocene" })).toBeVisible();
    await expect(page.getByText("Betting Together on the Post-Labor AI Economy", { exact: true })).toBeVisible();
    await expect(page.locator(".lp-update-article-copy")).toContainText("$651,762.01");
    await expect(page.locator(".lp-update-article-copy")).toContainText("$731,754.03");
    await expect(page.locator(".lp-update-article-copy")).toContainText("1.12×");
    await expect(page.locator(".lp-update-article-copy")).not.toContainText("1.02×");
    await expect(page.locator(".lp-update-article-copy")).toContainText("at least twice per year");
    await expect(page.locator(".lp-update-article-copy")).toContainText("Our thesis is simple");
    await expect(page.locator(".lp-update-article-copy")).toContainText("1X, Figure AI, Apptronik, and Weave Robotics");
    await expect(page.locator(".lp-update-article-copy")).toContainText("Aalo Atomics and Apollo Atomics");
    await expect(page.locator(".lp-update-article-copy")).toContainText("That is how we will invest from here and how we will report to you");
    await expect(page.locator(".lp-figure-section")).toHaveCount(0);
    const updateCopyBox = await page.locator(".lp-update-article-copy").boundingBox();
    expect(updateCopyBox).not.toBeNull();
    expect(updateCopyBox!.width).toBeLessThanOrEqual(761);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.screenshot({
      path: `output/playwright/lp-portal/update-august-2026-${viewport.name}.png`,
      fullPage: true,
    });

    await page.getByRole("link", { name: "All investor updates", exact: true }).first().click();
    await expect(page).toHaveURL(/\/lp\/updates$/);
    if (viewport.width <= 899) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("link", { name: "Portfolio", exact: true }).click();
    await expect(page).toHaveURL(/\/lp$/);

    await page.goto("/lp/investments/43-blue-origin");
    await expect(page).toHaveURL(/43-blue-origin$/);
    await expect(page.getByRole("heading", { name: "Blue Origin" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Visit Blue Origin website" })).toBeVisible();
    await expect(page.getByText("1.00×", { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.screenshot({
      path: `output/playwright/lp-portal/detail-${viewport.name}.png`,
      fullPage: true,
    });

    await page.goto("/lp/investments/09-h256-series-3");
    await expect(page.getByRole("heading", { name: "Vehicle allocation" })).toBeVisible();
    await expect(page.locator(".lp-vehicle-allocation")).toContainText("$88,000");
    await expect(page.locator(".lp-vehicle-allocation")).toContainText("$112,000");
    await expect(page.locator(".lp-vehicle-allocation")).toContainText("H256 balance · 56% of the vehicle · Atoms or Applied Intuition");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.screenshot({
      path: `output/playwright/lp-portal/detail-h256-${viewport.name}.png`,
      fullPage: true,
    });

    await context.close();
  }
});

test("financial statements tab balances and ties to the SOI", async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.context().clearCookies();
    await signInToFund(page);
    await page.goto("/lp");
    await expect(page).toHaveURL(/\/lp$/);
    await page.waitForLoadState("networkidle");
    await expect(page.getByRole("tab", { name: "Financials" })).toHaveCount(0);
    if (width <= 899) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("navigation", { name: "LP Portal" }).getByRole("link", { name: "Financials" }).click();
    await expect(page).toHaveURL(/\/lp\/financials$/);
    if (width <= 899) await page.getByRole("button", { name: "Open menu" }).click();
    await expect(page.getByRole("link", { name: "Financials" })).toHaveAttribute("aria-current", "page");
    const visibleTree = width <= 899 ? ".cog-mobile-menu .cog-nav-tree a" : ".cog-desktop-nav .cog-nav-tree a";
    await expect(page.locator(visibleTree))

      .toHaveText([/^Portfolio$/, /^Financials$/, /^Investor Updates/]);
    if (width <= 899) await page.getByRole("button", { name: "Close menu" }).click();
    await expect(page.locator(".lp-fin-header")).toHaveCount(0);
    await expect(page.locator(".lp-portal-home")).toHaveCount(0);
    const logo = page.getByRole("link", { name: "Machine Spirit Capital home" });
    await expect(logo).toBeVisible();
    await expect(logo).toHaveAttribute("href", "/");
    await expect(page.getByText("Outer Rim Ventures LLC · Machine Spirit Capital")).toHaveCount(0);
    await expect(page.locator("#lp-panel-balance-sheet .lp-fin-table thead th")).toHaveText(["Item", "Amount"]);
    await expect(page.locator("#lp-panel-balance-sheet tbody tr").first()).toHaveText("Assets");
    await expect(page.locator("#lp-panel-balance-sheet .lp-fin-note")).toContainText(/As of Dec 2, 2026 · USD · Unaudited/);
    await expect(page.locator("#lp-panel-operations .lp-fin-note")).toContainText(/Period ended Dec 2, 2026 · USD · Unaudited/);
    await expect(page.locator("#lp-panel-cash-flow .lp-fin-note")).toContainText(/Period ended Dec 2, 2026 · USD · Unaudited/);
    await expect(page.locator(".lp-summary-grid")).toHaveCount(0);
    await page.waitForLoadState("networkidle");
    const sub = page.getByRole("tablist", { name: "Financial statements" });
    await expect(sub.getByRole("tab")).toHaveText(["Balance Sheet", "P&L", "Cash Flow"]);
    const cents = async (panel: string, label: string) => Number(
      await page.locator(`#lp-panel-${panel} tr[data-label="${label}"] td`).getAttribute("data-cents"),
    );
    expect(await cents("balance-sheet", "Total assets")).toBe(await cents("balance-sheet", "Total liabilities and partners' capital"));
    expect(await cents("balance-sheet", "Contributed capital")).toBe(110_000_000);
    await expect(page.locator("#lp-panel-balance-sheet")).not.toContainText("receivable");
    expect(await cents("balance-sheet", "Expense deposits")).toBe(414_500);
    expect(await cents("balance-sheet", "Investments at value")).toBe(108_344_121);
    expect(await cents("balance-sheet", "Gifted positions, at value")).toBe(4_524_664);
    await expect(page.locator("#lp-panel-balance-sheet")).not.toContainText("Total investments, at value");
    expect(await cents("balance-sheet", "Contributed in kind (gifted positions)")).toBe(0);
    expect(await cents("balance-sheet", "Net unrealized appreciation")).toBe(15_609_047);
    await expect(page.locator("#lp-panel-balance-sheet .lp-fin-note")).toContainText("Gifted positions contributed at $0 cost; shown at fair value; excluded from AUM and fund totals.");
    expect(await cents("balance-sheet", "Due to manager (Joint Chancellery)")).toBe(2_406_951);
    expect(await cents("balance-sheet", "Total liabilities")).toBe(2_821_451);
    expect(await cents("balance-sheet", "Total partners' capital")).toBe(123_156_096);
    expect(await cents("balance-sheet", "Cash")).toBe(17_633_426);
    expect(await cents("operations", "Management fee")).toBe(595_189);
    expect(await cents("operations", "Fund expenses paid by manager (Joint Chancellery)")).toBe(1_811_762);
    expect(await cents("operations", "Net investment loss")).toBe(-2_452_951);
    expect(await cents("operations", "Net increase in partners' capital from operations")).toBe(13_156_096);
    expect(await cents("cash-flow", "Increase in due to manager")).toBe(2_406_951);
    expect(await cents("cash-flow", "Capital contributions")).toBe(110_000_000);
    expect(await cents("cash-flow", "Net cash used in operating activities")).toBe(-92_781_074);
    await expect(page.locator("#lp-panel-balance-sheet")).not.toContainText("top-up");
    const balanceSheetCash = await cents("balance-sheet", "Cash");
    await sub.getByRole("tab", { name: "Cash Flow" }).click();
    await expect(page).toHaveURL(/statement=cash-flow/);
    expect(await cents("cash-flow", "Cash, end of period")).toBe(balanceSheetCash);
    expect(await cents("cash-flow", "Purchases of investments, net")).toBe(-92_735_074);
    expect(await cents("cash-flow", "Investments contributed in kind (gifted at $0 cost)")).toBe(0);
    expect(await page.locator("#lp-panel-cash-flow .lp-fin-row--total td span").evaluate((el) => getComputedStyle(el).backgroundImage.match(/linear-gradient/g)?.length)).toBe(3);
    const overflow = await page.locator(".lp-fin-table:visible").evaluate((el) => el.scrollWidth > el.clientWidth + 1);
    expect(overflow).toBe(false);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1)).toBe(true);
    await page.goto("/lp?section=financials&statement=operations");
    await expect(page).toHaveURL(/\/lp\/financials\?statement=operations$/);
    await expect(page.getByRole("tab", { name: "P&L" })).toHaveAttribute("aria-selected", "true");
  }
});
