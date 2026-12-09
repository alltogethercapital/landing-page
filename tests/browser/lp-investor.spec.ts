import { expect, test, type Page } from "@playwright/test";
import { isMachineSpiritEmail } from "../../src/lib/lp-email";
import { signInToFund } from "./helpers/lp-session";

test("my position requires a session", async ({ page }) => {
  for (const path of ["/lp?view=me", "/lp/me"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/lp-login/);
  }
  await page.goto("/lp-login");
  await expect(page.getByRole("textbox", { name: "Email", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Get sign-in link/ })).toBeVisible();
  const buttonBefore = await page.getByRole("button", { name: /Get sign-in link/ }).boundingBox();
  await page.locator("#lp-email").evaluate((el) => el.removeAttribute("required"));
  await page.getByRole("button", { name: /Get sign-in link/ }).click();
  await expect(page.locator("#lp-login-error")).toHaveText("Enter a valid email.");
  const buttonAfter = await page.getByRole("button", { name: /Get sign-in link/ }).boundingBox();
  expect(buttonBefore).not.toBeNull();
  expect(buttonAfter).not.toBeNull();
  expect(Math.abs(buttonAfter!.y - buttonBefore!.y)).toBeLessThanOrEqual(1);
  // No Back link: the shared sidebar/header provides navigation.
  await expect(page.locator(".lp-login-back")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Access password" })).toHaveCount(0);
  await expect(page.getByLabel("Access password")).toHaveCount(0);
});

test("a leftover access-password cookie does not open the portal", async ({ page, context }) => {
  await context.addCookies([{
    name: "at_lp_session",
    value: "forged",
    url: "http://localhost:3000/",
  }]);
  await page.goto("/lp");
  await expect(page).toHaveURL(/\/lp-login/);
});

test("staff fund sessions have no view toggle", async ({ page }) => {
  await signInToFund(page);
  await page.goto("/lp?view=me&as=00000000-0000-4000-8000-000000000000");
  await expect(page.getByRole("group", { name: "Portfolio view" })).toHaveCount(0);
  await expect(page.getByLabel("Viewing as")).toHaveCount(0);
  await expect(page.getByRole("definition").first()).toHaveText("$1,100,000");
});

async function expectThemeFavicons(page: Page, theme: "dark" | "light") {
  const hrefs = await page.locator('link[rel="icon"][type="image/svg+xml"]').evaluateAll((elements) => (
    elements.map((element) => element.getAttribute("href"))
  ));
  expect(hrefs.length).toBeGreaterThan(0);
  expect(hrefs.every((href) => href?.endsWith(`/brand/favicon/${theme}.svg`))).toBe(true);
}


test("the login loader stays centered in the email field", async ({ page }) => {
  await page.route("**/api/lp/magic", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 30_000));
    await route.abort();
  });
  await page.goto("/lp-login");
  await page.getByRole("textbox", { name: "Email", exact: true }).fill("someone@example.com");
  await page.getByRole("button", { name: /Get sign-in link/ }).click();
  const loader = page.getByRole("status", { name: "Sending sign-in link" });
  await expect(loader).toBeVisible();
  // The loader replaces the "Get sign-in link" label inside the submit button.
  const buttonBox = await page.locator(".lp-login-input-row button[type=submit]").boundingBox();
  const loaderBox = await loader.boundingBox();
  expect(buttonBox).not.toBeNull();
  expect(loaderBox).not.toBeNull();
  const buttonCenter = buttonBox!.x + buttonBox!.width / 2;
  const loaderCenter = loaderBox!.x + loaderBox!.width / 2;
  expect(Math.abs(loaderCenter - buttonCenter)).toBeLessThanOrEqual(3);
});

test("defaults to light theme, swaps a matching favicon on toggle, and remembers the choice", async ({ page }) => {
  await page.goto("/lp-login");
  await expect(page.locator("html")).toHaveAttribute("data-site-theme", "light");
  await expectThemeFavicons(page, "light");
  await page.getByRole("button", { name: /Switch to dark mode/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-site-theme", "dark");
  await expectThemeFavicons(page, "dark");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-site-theme", "dark");
  await page.getByRole("button", { name: /Switch to light mode/ }).click();
  await expect(page.locator("html")).toHaveAttribute("data-site-theme", "light");
  await expectThemeFavicons(page, "light");
});

test("first paint is already light, before any client script hydrates", async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: true });
  const page = await context.newPage();
  const themes: string[] = [];
  await page.exposeFunction("recordTheme", (value: string) => themes.push(value));
  await page.addInitScript(() => {
    new MutationObserver(() => {
      const theme = document.documentElement.dataset.siteTheme;
      if (theme) (window as unknown as { recordTheme: (v: string) => void }).recordTheme(theme);
    }).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ["data-site-theme"] });
  });
  await page.goto("/");
  await expect(page.locator("html")).toHaveAttribute("data-site-theme", "light");
  expect(themes.filter((theme) => theme !== "light")).toEqual([]);
  await context.close();
});

test("?theme= still overrides the light default", async ({ page }) => {
  await page.goto("/?theme=dark");
  await expect(page.locator("html")).toHaveAttribute("data-site-theme", "dark");
});

test("email sign-in never reveals whether an address is an LP", async ({ page }) => {
  await page.goto("/lp-login");
  await page.getByRole("textbox", { name: "Email", exact: true }).fill("not-an-lp@example.com");
  await page.getByRole("button", { name: /Get sign-in link/ }).click();
  await expect(page.locator(".lp-login-sent .lp-login-status")).toHaveText("Check your email.");
  await expect(page.getByRole("textbox", { name: "Email", exact: true })).toHaveCount(0);
});

test("allowlist accepts only exact machinespirit.com addresses and rejects lookalikes", () => {
  expect(isMachineSpiritEmail("accounts@machinespirit.com")).toBe(true);
  expect(isMachineSpiritEmail("Accounts@MachineSpirit.COM")).toBe(true);
  expect(isMachineSpiritEmail("dev+ops@machinespirit.com")).toBe(true);
  expect(isMachineSpiritEmail("nina.v@example.com")).toBe(false);
  expect(isMachineSpiritEmail("walt.e@example.net")).toBe(false);
  expect(isMachineSpiritEmail("bob.m@example.net")).toBe(false);
  expect(isMachineSpiritEmail("quinn.m@example.net")).toBe(false);
  expect(isMachineSpiritEmail("@machinespirit.com")).toBe(false);
  expect(isMachineSpiritEmail("machinespirit.com")).toBe(false);
});
