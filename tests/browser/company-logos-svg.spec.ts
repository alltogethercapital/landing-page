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

test("every logo metric records chroma and brand logos have a non-neutral fill", () => {
  const metricsSource = readFileSync(join(process.cwd(), "src/lib/company-logo-metrics.ts"), "utf8");
  const entries = [...metricsSource.matchAll(/"(\/logos\/svg\/[\w-]+\.svg)": \{[\s\S]*?"name": "([^"]+)"[\s\S]*?"chroma": "([^"]+)"/g)];
  expect(entries.length).toBeGreaterThan(50);

  const hex = /#([0-9a-fA-F]{3,8})\b/g;
  const rgb = /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)/gi;
  const isNeutral = (r: number, g: number, b: number) => Math.max(r, g, b) - Math.min(r, g, b) < 18;
  const parseHex = (h: string) => {
    let s = h.toLowerCase();
    if (s.length === 3) s = s.split("").map((c) => c + c).join("");
    if (s.length >= 8) s = s.slice(0, 6);
    return [parseInt(s.slice(0, 2), 16), parseInt(s.slice(2, 4), 16), parseInt(s.slice(4, 6), 16)] as const;
  };

  let brandCount = 0;
  for (const [, src, name, chroma] of entries) {
    expect(["brand", "mono"].includes(chroma), `${name} chroma ${chroma}`).toBe(true);
    const svg = readFileSync(join(process.cwd(), "public", src), "utf8");
    const colors: Array<[number, number, number]> = [];
    for (const match of svg.matchAll(hex)) colors.push(parseHex(match[1]));
    for (const match of svg.matchAll(rgb)) {
      let r = Number(match[1]), g = Number(match[2]), b = Number(match[3]);
      if (r <= 1 && g <= 1 && b <= 1) { r *= 255; g *= 255; b *= 255; }
      colors.push([r, g, b]);
    }
    const hasBrand = colors.some(([r, g, b]) => !isNeutral(r, g, b));
    if (chroma === "brand") {
      brandCount += 1;
      expect(hasBrand, `${name} is marked brand but its SVG has no chromatic fill`).toBe(true);
    }
  }
  expect(brandCount).toBeGreaterThanOrEqual(10);
});

test("companies page hover reveals official logo colors (light, 1440)", async ({ page }) => {
  test.setTimeout(60_000);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/companies?theme=light");
  const tiles = page.locator(".pf-tile-link");
  const count = await tiles.count();
  expect(count).toBeGreaterThanOrEqual(PORTFOLIO.length);

  const problems: string[] = [];
  for (let index = 0; index < count; index += 1) {
    const tile = tiles.nth(index);
    const logo = tile.locator(".company-logo");
    await tile.scrollIntoViewIfNeeded();
    await tile.hover();
    await expect(tile.locator(".company-logo-image")).toHaveCSS("filter", "none", { timeout: 1000 });
    const info = await logo.evaluate((el) => {
      const image = el.querySelector("img") as HTMLImageElement | null;
      const filter = image ? getComputedStyle(image).filter : "";
      return {
        name: el.getAttribute("data-logo-name") ?? "?",
        chroma: el.getAttribute("data-logo-chroma") ?? "",
        filter,
        width: image?.getBoundingClientRect().width ?? 0,
        height: image?.getBoundingClientRect().height ?? 0,
      };
    });
    if (!/none/i.test(info.filter) && info.filter !== "none") {
      problems.push(`${info.name}: expected filter none on hover, got "${info.filter}"`);
    }
    if (info.name === "Core Automation" && (info.width < 70 || info.height < 55)) {
      problems.push(`Core Automation too small on hover (${info.width.toFixed(0)}x${info.height.toFixed(0)})`);
    }
  }
  expect(problems).toEqual([]);
});

test("Core Automation is legible at desktop and phone widths", async ({ page }) => {
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/companies?theme=light");
    const logo = page.locator('.company-logo[data-logo-name="Core Automation"] img');
    await logo.scrollIntoViewIfNeeded();
    const box = await logo.boundingBox();
    expect(box, `Core Automation missing at ${width}`).not.toBeNull();
    if (width === 1440) {
      expect(box!.width, `desktop width ${box!.width}`).toBeGreaterThanOrEqual(70);
      expect(box!.height, `desktop height ${box!.height}`).toBeGreaterThanOrEqual(55);
    } else {
      expect(box!.width, `phone width ${box!.width}`).toBeGreaterThanOrEqual(48);
      expect(box!.height, `phone height ${box!.height}`).toBeGreaterThanOrEqual(38);
    }
  }
});
