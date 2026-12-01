import { expect, test } from "@playwright/test";
import { PORTFOLIO, slugify } from "../../src/lib/portfolio";

test("lists every public portfolio company exactly once", async ({ page }) => {
  await page.goto("/companies");

  const cards = page.locator(".pf-tile");
  await expect(cards).toHaveCount(PORTFOLIO.length);

  for (const company of PORTFOLIO) {
    const card = page.locator(`article[id="${slugify(company.name)}"]`);
    await expect(card).toHaveCount(1);
    await expect(card.getByRole("link", { name: `Visit ${company.name}` })).toBeVisible();
  }
});

test("keeps refunded and pending names off the public portfolio", async ({ page }) => {
  await page.goto("/companies");

  // Corgi, Sourcerer and Allia Health were refunded before closing; Prometheus
  // is pending inside H256 and Applied Intuition is not a fund position.
  for (const id of ["corgi", "sourcerer", "allia-health", "prometheus", "applied-intuition"]) {
    await expect(page.locator(`#${id}`)).toHaveCount(0);
  }
});

test("keeps every sourced logo monochrome at rest and reveals source color on engagement", async ({ page }) => {
  test.setTimeout(120_000);

  for (const theme of ["light", "dark"] as const) {
    await page.goto(`/companies?theme=${theme}`);

    const cards = page.locator(".pf-tile");
    for (let index = 0; index < await cards.count(); index += 1) {
      const card = cards.nth(index);
      const image = card.locator(".company-logo-image");

      await card.scrollIntoViewIfNeeded();
      await expect(image).toBeVisible();
      expect(await image.evaluate((node) => getComputedStyle(node).filter)).not.toBe("none");

      await card.locator(".pf-tile-link").hover();
      const tone = await card.locator(".company-logo").getAttribute("data-logo-tone");
      if (theme === "dark" && tone === "dark") {
        // Near-black inks are reversed so they stay visible on the dark page.
        await expect(image).toHaveCSS("filter", /invert\(1\)/);
      } else {
        await expect(image).toHaveCSS("filter", "none");
      }
    }
  }
});

test("names every company through its logo and keeps Path Robotics legible", async ({ page }) => {
  await page.goto("/companies");

  const astro = page.locator("#astro-mechanica");
  await expect(astro.getByRole("link", { name: "Visit Astro Mechanica" })).toBeVisible();
  await expect(astro.locator("[data-logo-name='Astro Mechanica']")).toHaveCount(1);

  const pathLogo = page.locator("#path-robotics img").first();
  await expect(pathLogo).toBeVisible();
  await expect(pathLogo).toHaveAttribute("src", /\/logos\/svg\/path-robotics\.svg/);
  await expect(pathLogo).toHaveJSProperty("complete", true);
});

test("loads every company logo", async ({ page }) => {
  await page.goto("/companies");

  const logos = page.locator(".pf-tile-logo img");
  await expect(logos).toHaveCount(PORTFOLIO.length);
  for (let index = 0; index < await logos.count(); index += 1) {
    await logos.nth(index).scrollIntoViewIfNeeded();
    await expect(logos.nth(index)).toHaveJSProperty("complete", true);
  }

  const unloadedLogos = await logos.evaluateAll((logos) =>
    logos.filter((logo) => !(logo as HTMLImageElement).complete || (logo as HTMLImageElement).naturalWidth === 0).length,
  );
  expect(unloadedLogos).toBe(0);
});
