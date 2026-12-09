import { expect, test, type Page } from "@playwright/test";
import { mkdirSync } from "node:fs";
import { signInToFund } from "./helpers/lp-session";

const SHOTS = "/workspace/msc-viewas-2026-12-01";

async function openPreview(page: Page, theme: "dark" | "light" = "dark") {
  await signInToFund(page);
  await page.goto(`/lp/e2e-view-as?theme=${theme}&view=me`);
  await expect(page.getByRole("button", { name: /Viewing as/i })).toBeVisible();
}

test("staff fund sessions have no view-as picker on the fund portal", async ({ page }) => {
  await signInToFund(page);
  await page.goto("/lp");
  await expect(page.getByRole("button", { name: /Viewing as/i })).toHaveCount(0);
  await expect(page.locator("select")).toHaveCount(0);
});

test("the view-as picker is a themed listbox, not a native select", async ({ page }) => {
  await openPreview(page);
  const trigger = page.getByRole("button", { name: /Viewing as/i });
  await expect(trigger).toBeVisible();
  await expect(page.locator(".lp-view-as select")).toHaveCount(0);
  await expect(page.locator("select")).toHaveCount(0);

  const bar = page.locator(".lp-view-bar");
  const tabs = page.getByRole("group", { name: "Portfolio view" });
  const barBox = await bar.boundingBox();
  const tabsBox = await tabs.boundingBox();
  const triggerBox = await trigger.boundingBox();
  expect(barBox).not.toBeNull();
  expect(tabsBox).not.toBeNull();
  expect(triggerBox).not.toBeNull();
  expect(tabsBox!.y).toBeGreaterThanOrEqual(barBox!.y - 1);
  expect(triggerBox!.x).toBeGreaterThan(tabsBox!.x + tabsBox!.width);
  expect(Math.abs((tabsBox!.y + tabsBox!.height / 2) - (triggerBox!.y + triggerBox!.height / 2))).toBeLessThanOrEqual(8);

  await trigger.click();
  const list = page.getByRole("listbox", { name: /Viewing as/i });
  await expect(list).toBeVisible();
  const names = [
    "Galactic Imperium LLC",
    "Hisham El-Husseini",
    "Bogdan Andriychenko",
    "El-Husseini Living Trust",
    "Paul R Neir",
    "Siddhant Kasat",
  ];
  for (const name of names) {
    const option = page.getByRole("option", { name });
    await expect(option).toBeVisible();
    const overflow = await option.evaluate((el) => {
      const style = getComputedStyle(el);
      return {
        overflow: style.overflow,
        textOverflow: style.textOverflow,
        wrap: style.whiteSpace,
        truncated: el.scrollWidth > el.clientWidth + 1,
      };
    });
    expect(overflow.textOverflow).not.toBe("ellipsis");
    expect(overflow.wrap).toBe("nowrap");
    expect(overflow.truncated).toBe(false);
  }

  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(trigger).toContainText(/Hisham El-Husseini/i);
  await expect(list).toBeHidden();

  await trigger.click();
  await expect(list).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(list).toBeHidden();

  await trigger.click();
  await expect(list).toBeVisible();
  await page.locator(".lp-summary-grid").click();
  await expect(list).toBeHidden();
});

test("the view-as picker fits and stays on one line at 375px", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await openPreview(page);
  const trigger = page.getByRole("button", { name: /Viewing as/i });
  const box = await trigger.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x + box!.width).toBeLessThanOrEqual(375);
  const wrap = await trigger.evaluate((el) => getComputedStyle(el).whiteSpace);
  expect(wrap).toBe("nowrap");
  await trigger.click();
  const option = page.getByRole("option", { name: "El-Husseini Living Trust" });
  await expect(option).toBeVisible();
  const truncated = await option.evaluate((el) => el.scrollWidth > el.clientWidth + 1);
  expect(truncated).toBe(false);
});

test("view-as screenshots in both themes, open and closed", async ({ page }) => {
  mkdirSync(SHOTS, { recursive: true });
  for (const theme of ["dark", "light"] as const) {
    for (const [label, width, height] of [
      ["desktop", 1280, 800],
      ["mobile", 375, 812],
    ] as const) {
      await page.setViewportSize({ width, height });
      await openPreview(page, theme);
      const trigger = page.getByRole("button", { name: /Viewing as/i });
      await page.waitForTimeout(200);
      await page.screenshot({
        path: `${SHOTS}/${theme}-${label}-closed.png`,
        fullPage: false,
      });
      await trigger.click();
      await expect(page.getByRole("listbox", { name: /Viewing as/i })).toBeVisible();
      await page.waitForTimeout(200);
      await page.screenshot({
        path: `${SHOTS}/${theme}-${label}-open.png`,
        fullPage: false,
      });
    }
  }
});

test("the view-as picker shows only on My position, and the chosen LP survives a trip to Fund", async ({ page }) => {
  await openPreview(page);
  const picker = page.getByRole("button", { name: /Viewing as/i });
  await picker.click();
  await page.getByRole("option", { name: "Bogdan Andriychenko" }).click();
  await expect(picker).toContainText("Bogdan Andriychenko");

  await page.getByRole("button", { name: "Fund", exact: true }).click();
  await expect(picker).toHaveCount(0);
  await expect(page.locator(".lp-view-as")).toHaveCount(0);

  await page.getByRole("button", { name: "My position", exact: true }).click();
  await expect(picker).toBeVisible();
  await expect(picker).toContainText("Bogdan Andriychenko");
});
