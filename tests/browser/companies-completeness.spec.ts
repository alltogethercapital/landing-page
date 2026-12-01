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
      const image = card.locator(".company-logo-image:not(.company-logo-image--dark-hover)");
      if (await image.count() === 0) continue;

      await card.scrollIntoViewIfNeeded();
      await expect(image).toBeVisible();
      expect(await image.evaluate((node) => getComputedStyle(node).filter)).not.toBe("none");

      await card.locator(".pf-tile-link").hover();
      if (await image.evaluate((node) => node.classList.contains("company-logo-image--baked"))) {
        expect(await image.evaluate((node) => getComputedStyle(node).filter)).not.toBe("none");
      } else {
        // Hover reveals the source logo unfiltered in both themes
        // (company-logos.css). Dark-mode contrast was previously applied at rest.
        await expect(image).toHaveCSS("filter", "none");
      }
      // Artwork stays transparent on the page in both themes. No backing
      // surface is applied (company-logos.css). Skip logos that draw their
      // own tile (baked marks) if a specific background is ever reintroduced.
    }
  }
});

test("keeps Astro Mechanica named and Path Robotics legible", async ({ page }) => {
  await page.goto("/companies");

  const astro = page.locator("#astro-mechanica");
  await expect(astro.getByText("Astro Mechanica", { exact: true })).toBeVisible();

  const pathLogo = page.locator("#path-robotics img").first();
  await expect(pathLogo).toBeVisible();
  await expect(pathLogo).toHaveAttribute("src", /path-robotics\.svg\?v=20260915/);
  await expect(pathLogo).toHaveJSProperty("complete", true);
});

test("keeps icon-only company marks readable as complete lockups", async ({ page }) => {
  await page.goto("/companies");

  for (const company of [
    "Abstract",
    "Raspire",
    "Compresr",
    "Core Automation",
  ]) {
    const card = page.locator(`article[id="${slugify(company)}"]`);
    await expect(card.locator(".company-logo--lockup img").first()).toBeVisible();
    await expect(card.getByText(company, { exact: true })).toBeVisible();
  }

  const logos = page.locator(".pf-tile-logo img");
  for (let index = 0; index < await logos.count(); index += 1) {
    await logos.nth(index).scrollIntoViewIfNeeded();
    await expect(logos.nth(index)).toHaveJSProperty("complete", true);
  }

  const unloadedLogos = await logos.evaluateAll((logos) =>
    logos.filter((logo) => !(logo as HTMLImageElement).complete || (logo as HTMLImageElement).naturalWidth === 0).length,
  );
  expect(unloadedLogos).toBe(0);
});
