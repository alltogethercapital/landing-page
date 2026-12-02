import { expect, test, type Page } from "@playwright/test";
import { signInToFund } from "./helpers/lp-session";

const INSET = 16;
const GAP = 8; // allow 8–10px gap; compact but not flush

async function measure(page: Page) {
  return page.locator(".lp-allocation-legend li").first().evaluate((li) => {
    const swatch = li.querySelector<HTMLElement>(".lp-allocation-swatch");
    const name = li.querySelector<HTMLElement>(".lp-allocation-name");
    if (!swatch || !name) return null;
    const row = li.getBoundingClientRect();
    const s = swatch.getBoundingClientRect();
    const n = name.getBoundingClientRect();
    return {
      inset: s.left - row.left,
      gap: n.left - s.right,
    };
  });
}

for (const width of [375, 768, 1024, 1440]) {
  test(`allocation swatches have left inset and a gap to the label at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await signInToFund(page);
    await page.goto("/lp?view=fund&theme=light");
    const company = await measure(page);
    expect(company).not.toBeNull();
    expect(company!.inset).toBeGreaterThanOrEqual(INSET - 1);
    expect(company!.inset).toBeLessThanOrEqual(INSET + 1);
    expect(company!.gap).toBeGreaterThanOrEqual(GAP - 1);
    expect(company!.gap).toBeLessThanOrEqual(12);

    await page.getByRole("button", { name: "By sector" }).click();
    const sector = await measure(page);
    expect(sector).not.toBeNull();
    expect(sector!.inset).toBeGreaterThanOrEqual(INSET - 1);
    expect(sector!.gap).toBeGreaterThanOrEqual(GAP - 1);
  });
}
