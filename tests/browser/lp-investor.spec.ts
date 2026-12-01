import { expect, test } from "@playwright/test";

test("per-LP view requires an email-link session", async ({ page }) => {
  await page.goto("/lp/me");
  await expect(page).toHaveURL(/\/lp-login\?method=email/);
  await expect(page.getByLabel("Email link")).toBeVisible();
  await expect(page.getByRole("button", { name: /Send link/ })).toBeVisible();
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
