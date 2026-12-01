import { readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test, type Page } from "@playwright/test";
import { PORTFOLIO } from "../../src/lib/portfolio";

// Rule: a company logo is never an ellipsis, never truncated, never clipped, and
// always a real vector SVG that scales with its cell.

const WIDTHS = [375, 768, 1280, 1920];
const THEMES = ["light", "dark"] as const;

test("every logo source is a pure-vector SVG with a tight viewBox", () => {
  // The LP data module is server-only, so read its logo paths from the source.
  const lpSource = readFileSync(join(process.cwd(), "src/data/lp-investments.ts"), "utf8");
  const lpLogos = [...lpSource.matchAll(/\blogo: "([^"]+)"/g)].map((match) => match[1]);
  expect(lpLogos.length).toBeGreaterThan(50);
  const sources = new Set<string>([...PORTFOLIO.map((company) => company.logo), ...lpLogos]);
  expect(sources.size).toBeGreaterThanOrEqual(PORTFOLIO.length);

  for (const src of sources) {
    expect(src, src).toMatch(/^\/logos\/svg\/[\w-]+\.svg$/);
    const svg = readFileSync(join(process.cwd(), "public", src), "utf8");
    expect(svg, src).toMatch(/^<svg[^>]*\sviewBox="[^"]+"/);
    for (const raster of ["<image", "<text", "<foreignObject", "font-family", "data:image", "<script"]) {
      expect(svg, `${src} must not contain ${raster}`).not.toContain(raster);
    }
  }
});

async function assertLogosNeverTruncate(page: Page, scope: string) {
  const logos = page.locator(`${scope} .company-logo`);
  const count = await logos.count();
  expect(count).toBeGreaterThanOrEqual(PORTFOLIO.length);

  // Images below the fold are lazy: bring each one into view and wait for it.
  for (let index = 0; index < count; index += 1) {
    const image = logos.nth(index).locator("img");
    await image.scrollIntoViewIfNeeded();
    await expect(image).toHaveJSProperty("complete", true);
  }

  const problems = await page.evaluate((selector) => {
    const found: string[] = [];
    for (const logo of document.querySelectorAll<HTMLElement>(`${selector} .company-logo`)) {
      const name = logo.dataset.logoName ?? "?";
      const cell = (logo.closest(".pf-tile-link, .cog-logo-cell") ?? logo.parentElement) as HTMLElement;
      const images = logo.querySelectorAll("img");
      if (images.length !== 1) found.push(`${name}: expected one <img>, found ${images.length}`);
      const image = images[0] as HTMLImageElement | undefined;
      if (!image || !/\.svg(\?|$)/.test(image.getAttribute("src") ?? "") && !/\.svg/.test(decodeURIComponent(image.currentSrc))) {
        found.push(`${name}: logo is not an SVG`);
      }
      if (image && (!image.complete || image.naturalWidth === 0)) found.push(`${name}: SVG did not load`);
      // No text node, so nothing can be ellipsized.
      if ((logo.textContent ?? "").trim() !== "") found.push(`${name}: logo contains text "${logo.textContent}"`);
      // No ellipsis or clipping anywhere between the logo and its cell.
      for (let el: HTMLElement | null = logo; el && el !== cell.parentElement; el = el.parentElement) {
        const style = getComputedStyle(el);
        if (style.textOverflow === "ellipsis") found.push(`${name}: text-overflow: ellipsis on ${el.className}`);
        if (el.scrollWidth > el.clientWidth + 1 && style.overflowX !== "visible") found.push(`${name}: clipped by ${el.className}`);
      }
      // The artwork stays inside its cell and keeps the SVG aspect ratio.
      if (image) {
        const rect = image.getBoundingClientRect();
        const box = cell.getBoundingClientRect();
        if (rect.left < box.left - 0.5 || rect.right > box.right + 0.5 || rect.top < box.top - 0.5 || rect.bottom > box.bottom + 0.5) {
          found.push(`${name}: overflows its cell`);
        }
        const aspect = image.naturalWidth / image.naturalHeight;
        if (Math.abs(rect.width / rect.height - aspect) / aspect > 0.03) found.push(`${name}: aspect ratio distorted`);
        if (rect.width < 24 || rect.height < 8) found.push(`${name}: rendered too small (${rect.width.toFixed(0)}x${rect.height.toFixed(0)})`);
      }
    }
    return found;
  }, scope);
  expect(problems).toEqual([]);
}

for (const theme of THEMES) {
  for (const width of WIDTHS) {
    test(`companies page logos are SVGs that never truncate (${theme}, ${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/companies?theme=${theme}`);
      await page.locator(".pf-tile-logo img").last().scrollIntoViewIfNeeded();
      await assertLogosNeverTruncate(page, ".pf-grid");
    });

    test(`home logo grid is SVGs that never truncate (${theme}, ${width}px)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/?theme=${theme}`);
      await page.locator(".cog-logo-mosaic").scrollIntoViewIfNeeded();
      await assertLogosNeverTruncate(page, ".cog-logo-mosaic");
    });
  }
}
