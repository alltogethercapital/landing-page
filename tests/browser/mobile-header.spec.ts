import { expect, test } from "@playwright/test";

for (const theme of ["light", "dark"] as const) {
  test(`mobile top bar is fully transparent (${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/?theme=${theme}`);
    const style = await page.locator(".cog-mobile-header").evaluate((el) => {
      const cs = getComputedStyle(el);
      return { bg: cs.backgroundColor, blur: cs.backdropFilter, shadow: cs.boxShadow };
    });
    expect(style.bg).toBe("rgba(0, 0, 0, 0)");
    expect(style.blur).toBe("none");
    expect(style.shadow).toBe("none");
  });
}
