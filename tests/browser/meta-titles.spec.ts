import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "@playwright/test";
import { LP_INVESTOR_UPDATES } from "../../src/data/lp-investor-updates";
import { ARTICLES } from "../../src/lib/articles";
import { LEGAL_DOCS } from "../../src/lib/legal";

const password = process.env.LP_TEST_PASSWORD || "StagingPortalPassphrase-2026";
const suffix = " | Machine Spirit Cap";

test("uses the page name and Machine Spirit Cap suffix on every page", async ({ page }) => {
  test.setTimeout(180_000);

  const publicPages = [
    { path: "/", name: "Home" },
    { path: "/companies", name: "Our companies" },
    { path: "/founders", name: "Our entrepreneurs" },
    { path: "/team", name: "Our team" },
    { path: "/updates", name: "Updates" },
    ...ARTICLES.map((article) => ({
      path: `/updates/${article.slug}`,
      name: article.title,
    })),
    ...Object.entries(LEGAL_DOCS).map(([slug, doc]) => ({
      path: `/legal/${slug}`,
      name: doc.title,
    })),
  ];

  for (const route of publicPages) {
    await page.goto(route.path);
    await expect(page).toHaveTitle(`${route.name}${suffix}`);
  }

  await page.goto("/lp-login");
  await expect(page).toHaveTitle(`LP Login${suffix}`);
  await page.getByLabel("Access password").fill(password);
  await page.getByRole("button", { name: /Sign in/ }).click();
  await expect(page).toHaveURL(/\/lp$/);
  await expect(page).toHaveTitle(`Portfolio${suffix}`);
  await page.waitForLoadState("networkidle");
  await expect(page.getByRole("button", { name: "Table view" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Graph view" })).toHaveCount(0);
  await expect(page.locator(".lp-company-allocation-view .lp-figure-bar-row")).toHaveCount(61);
  await expect(page.locator(".lp-company-allocation-view .pf-tile")).toHaveCount(0);
  const investmentsSource = readFileSync(join(process.cwd(), "src/data/lp-investments.ts"), "utf8");
  const investmentPaths = [...investmentsSource.matchAll(/\{ id: "([^"]+)"/g)].map(
    (match) => `/lp/investments/${match[1]}`,
  );

  const privatePages = [
    { path: "/lp", name: "Portfolio" },
    { path: "/lp?section=analysis", name: "Insights" },
    { path: "/lp?section=performance", name: "Performance" },
    { path: "/lp/updates", name: "Investor Updates" },
    ...LP_INVESTOR_UPDATES.map((update) => ({
      path: `/lp/updates/${update.slug}`,
      name: update.title,
    })),
  ];

  for (const route of privatePages) {
    await page.goto(route.path);
    await expect(page).toHaveTitle(`${route.name}${suffix}`);
  }

  // Legal-position detail pages (the Investments tab itself opens the company
  // drawer at /lp?company=, not these routes).
  expect(investmentPaths.length).toBeGreaterThan(50);
  for (const path of investmentPaths) {
    await page.goto(path!);
    const pageName = await page.getByRole("heading", { level: 1 }).textContent();
    expect(pageName).not.toBeNull();
    await expect(page).toHaveTitle(`${pageName}${suffix}`);
  }
});
