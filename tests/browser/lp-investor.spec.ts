import { expect, test } from "@playwright/test";

const password = process.env.LP_TEST_PASSWORD || "StagingPortalPassphrase-2026";

test("my position requires a session", async ({ page }) => {
  for (const path of ["/lp?view=me", "/lp/me"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/lp-login/);
  }
  await page.goto("/lp-login?method=email");
  await expect(page.getByLabel("Email link")).toBeVisible();
  await expect(page.getByRole("button", { name: /Send link/ })).toBeVisible();
});

test("password sessions see the fund only, with no view toggle", async ({ page }) => {
  await page.goto("/lp-login");
  await page.getByLabel("Access password").fill(password);
  await page.getByRole("button", { name: /Sign in/ }).click();
  await expect(page).toHaveURL(/\/lp$/);
  await page.goto("/lp?view=me&as=00000000-0000-4000-8000-000000000000");
  await expect(page.getByRole("group", { name: "Portfolio view" })).toHaveCount(0);
  await expect(page.getByLabel("Viewing as")).toHaveCount(0);
  await expect(page.getByRole("definition").first()).toHaveText("$950,000");
});

test("email sign-in never reveals whether an address is an LP", async ({ page }) => {
  await page.goto("/lp-login?method=email");
  await page.getByLabel("Email link").fill("not-an-lp@example.com");
  await page.getByRole("button", { name: /Send link/ }).click();
  await expect(page).toHaveURL(/sent=1/);
  await expect(page.getByRole("status")).toHaveText("Check your email.");
});

test("password and email sign-in switch in place", async ({ page }) => {
  await page.goto("/lp-login");
  await expect(page.getByLabel("Access password")).toBeVisible();
  await page.getByRole("link", { name: "Email link" }).click();
  await expect(page.getByLabel("Email link")).toBeVisible();
});
