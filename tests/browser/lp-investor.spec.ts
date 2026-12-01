import { expect, test } from "@playwright/test";
import { isMachineSpiritEmail } from "../../src/lib/lp-email";
import { signInToFund } from "./helpers/lp-session";

test("my position requires a session", async ({ page }) => {
  for (const path of ["/lp?view=me", "/lp/me"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/lp-login/);
  }
  await page.goto("/lp-login");
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByRole("button", { name: /Send sign-in link/ })).toBeVisible();
  await expect(page.getByText("We'll email you a one-time link.")).toBeVisible();
  await expect(page.getByRole("link", { name: /back/i })).toHaveAttribute("href", "/");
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
  await expect(page.getByRole("definition").first()).toHaveText("$950,000");
});

test("email sign-in never reveals whether an address is an LP", async ({ page }) => {
  await page.goto("/lp-login");
  await page.getByLabel("Email").fill("not-an-lp@example.com");
  await page.getByRole("button", { name: /Send sign-in link/ }).click();
  await expect(page.getByRole("status")).toHaveText("Check your email.");
  await expect(page.getByLabel("Email")).toHaveCount(0);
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
