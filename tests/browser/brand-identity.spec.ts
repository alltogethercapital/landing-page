import { expect, test } from "@playwright/test";

test("uses the wing mark across public and LP surfaces", async ({ page }) => {
  for (const route of ["/", "/companies", "/lp-login"]) {
    await page.goto(route);
    const logo = page.locator('.cog-wordmark-logo[src*="machine-spirit-wing-mark.png"]').first();
    await expect(logo).toBeVisible();
    await expect(logo).toHaveCSS("border-radius", "0px");
    await expect(logo).toHaveCSS("width", "64px");
    await expect(logo).toHaveCSS("height", "31px");
    await expect(page.locator(".cog-theme-toggle")).toHaveCount(1);
  }
});

test("aligns the two-line group wordmark with the desktop navigation", async ({ page }) => {
  await page.goto("/");

  const desktopWordmark = page.locator(".cog-desktop-nav .cog-wordmark");
  await expect(desktopWordmark.locator(".cog-wordmark-line")).toHaveText([
    "MACHINE SPIRIT",
    "GROUP",
  ]);

  const alignment = await page.locator(".cog-desktop-nav").evaluate((nav) => {
    const wordmarkText = nav.querySelector<HTMLElement>(".cog-wordmark-text");
    const symbol = nav.querySelector<HTMLElement>(".cog-wordmark-symbol");
    const firstLink = nav.querySelector<HTMLElement>(".cog-nav-link");
    if (!wordmarkText || !symbol || !firstLink) throw new Error("Missing desktop identity elements");

    const linkText = document.createRange();
    linkText.selectNodeContents(firstLink);
    return {
      wordmarkLeft: wordmarkText.getBoundingClientRect().left,
      navTextLeft: linkText.getBoundingClientRect().left,
      symbolRight: symbol.getBoundingClientRect().right,
    };
  });

  expect(Math.abs(alignment.wordmarkLeft - alignment.navTextLeft)).toBeLessThanOrEqual(1);
  expect(alignment.symbolRight).toBeLessThan(alignment.wordmarkLeft);
});

test("uses a random TV-static background that repaints in place across public pages", async ({ page }) => {
  const hashGrain = () =>
    page.locator(".site-grain--background .site-grain-film").evaluate((canvas: HTMLCanvasElement) => {
      const data = canvas.getContext("2d")!.getImageData(0, 0, canvas.width, canvas.height).data;
      let hash = 0;
      for (let index = 0; index < data.length; index += 16) hash = (hash * 31 + data[index] + data[index + 3]) | 0;
      return hash;
    });
  for (const route of ["/", "/companies", "/founders", "/updates"]) {
    await page.goto(route);
    await expect(page.locator("html")).toHaveAttribute("data-site-theme", "light");
    const grain = page.locator(".site-grain--background .site-grain-film");
    await expect(grain).toHaveCount(1);
    await expect.poll(() => grain.evaluate((canvas: HTMLCanvasElement) => canvas.width)).toBeGreaterThan(1);
    const style = await grain.evaluate((element: HTMLCanvasElement) => {
      const computed = window.getComputedStyle(element);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      return {
        animationName: computed.animationName,
        transform: computed.transform,
        opacity: computed.opacity,
        // CSS pixels per grain cell: 2px grain.
        grainPx: Math.round((element.getBoundingClientRect().width / element.width) * dpr * 10) / 10,
      };
    });
    expect(style).toEqual({ animationName: "none", transform: "none", opacity: "0.08", grainPx: 2 });
    const first = await hashGrain();
    await expect.poll(hashGrain).not.toBe(first);
  }
});
