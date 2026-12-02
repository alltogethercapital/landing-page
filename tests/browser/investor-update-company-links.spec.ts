import { expect, test, type Locator } from "@playwright/test";
import { signInToFund } from "./helpers/lp-session";

function companyHref(name: string) {
  const slug = name.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `/lp?company=${slug}`;
}

const UPDATES: { slug: string; title: string; companies: string[] }[] = [
  {
    slug: "august-2026",
    title: "Beyond the Anthropocene",
    companies: [
      "OpenAI",
      "Starcloud",
      "Anduril",
      "1X",
      "Figure AI",
      "Apptronik",
      "Weave Robotics",
      "Aformic",
      "Budbreak Innovations",
      "Aalo Atomics",
      "Apollo Atomics",
      "Quaise Energy",
      "Exowatt",
    ],
  },
  {
    slug: "september-2026",
    title: "The Work Moves Into the World",
    companies: [
      "Higgsfield",
      "Autostep",
      "CarSignal",
      "TryNearby",
      "Datoric",
      "Familiar Labs",
      "Rasyn",
      "Path Robotics",
      "Ultrasonium",
      "Molagri",
      "Blue Origin",
      "Apptronik",
      "Atomarine",
      "Positron",
      "Anduril",
    ],
  },
  {
    slug: "october-2026",
    title: "Intelligence Meets the Production Line",
    companies: [
      "Chef Robotics",
      "Apptronik",
      "1X",
      "Figure AI",
      "Path Robotics",
      "Aformic",
      "Weave Robotics",
      "Standard Bots",
      "Atomarine",
      "Anduril",
    ],
  },
];

async function firstCompanyLink(copy: Locator, name: string) {
  return copy.locator("a", { hasText: new RegExp(`^${name}$`) }).first();
}

test("links the first mention of each company in every investor update", async ({ page }) => {
  await signInToFund(page);

  for (const update of UPDATES) {
    await page.goto(`/lp/updates/${update.slug}`);
    await expect(page.getByRole("heading", { name: update.title })).toBeVisible();
    await expect(page.locator(".lp-update-article-header a")).toHaveCount(0);
    const copy = page.locator(".lp-update-article-copy");

    for (const name of update.companies) {
      const link = await firstCompanyLink(copy, name);
      await expect(link, `${update.slug} ${name}`).toHaveAttribute("href", companyHref(name));
      await expect(link).toHaveClass(/lp-company-mention/);
      await expect(link).not.toHaveAttribute("target");
    }

    const linkedNames = await copy.locator("a.lp-company-mention").evaluateAll((anchors) =>
      anchors.map((anchor) => anchor.textContent?.trim() ?? ""),
    );
    expect(linkedNames, update.slug).toEqual(update.companies);
  }

  // Second mention of a company stays plain text.
  await page.goto("/lp/updates/october-2026");
  const octoberCopy = page.locator(".lp-update-article-copy");
  await expect(octoberCopy.locator("a", { hasText: /^Chef Robotics$/ })).toHaveCount(1);
  await expect(octoberCopy).toContainText("Apptronik, 1X, Figure AI, Path Robotics");
  await expect(octoberCopy).toContainText("Weave Robotics, Chef Robotics, and Standard Bots");

  // Multiples like 1.12× must not be treated as 1X.
  await page.goto("/lp/updates/september-2026");
  const septemberCopy = page.locator(".lp-update-article-copy");
  await expect(septemberCopy).toContainText("manufacturing process. Molagri is engineering");
  await expect(septemberCopy).toContainText("$15,000.00 correction to Positron");
  await expect(septemberCopy).toContainText("from 1.12× to 1.10×");
  await expect(septemberCopy.locator("a", { hasText: /^1X$/ })).toHaveCount(0);

  await page.goto("/lp/updates/august-2026");
  const augustCopy = page.locator(".lp-update-article-copy");
  await expect(augustCopy).toContainText("Apptronik, and Weave Robotics are competing");
  await expect(augustCopy.locator("a", { hasText: /^Apptronik$/ })).toHaveCount(1);
  await expect(augustCopy).toContainText("the Apptronik SPV was oversubscribed");
});

test("company mentions open the LP company drawer", async ({ page }) => {
  await signInToFund(page);
  await page.goto("/lp/updates/august-2026");
  await page.locator(".lp-update-article-copy a.lp-company-mention", { hasText: /^OpenAI$/ }).click();
  await expect(page).toHaveURL(/\/lp\?company=openai/);
  await expect(page.getByRole("heading", { name: "OpenAI" })).toBeVisible();
});
