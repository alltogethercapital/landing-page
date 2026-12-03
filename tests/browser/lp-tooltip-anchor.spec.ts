import { expect, test, type Page } from "@playwright/test";
import { signInToFund } from "./helpers/lp-session";
import { TIP_GAP, TIP_VIEW_PAD, anchorTip } from "../../src/lib/lp-anchor-tip";

test("anchorTip defaults above and to the right, then flips on overflow", () => {
  const trigger = { top: 200, right: 120, bottom: 220, left: 100, width: 20, height: 20 };
  const tip = { width: 240, height: 60 };

  const aboveRight = anchorTip(trigger, tip, { width: 1280, height: 800 });
  expect(aboveRight.place).toBe("top-right");
  expect(aboveRight.top).toBe(trigger.top - tip.height - TIP_GAP);
  expect(aboveRight.left).toBe(trigger.right - 4);

  const flipLeft = anchorTip(trigger, tip, { width: 300, height: 800 });
  expect(flipLeft.place).toBe("top-left");
  expect(flipLeft.top).toBe(trigger.top - tip.height - TIP_GAP);
  expect(flipLeft.left + tip.width).toBeLessThanOrEqual(300 - TIP_VIEW_PAD);

  const nearTop = { ...trigger, top: 12, bottom: 32 };
  const flipBelow = anchorTip(nearTop, tip, { width: 1280, height: 800 });
  expect(flipBelow.place).toBe("bottom-right");
  expect(flipBelow.top).toBe(nearTop.bottom + TIP_GAP);
});

async function boxes(page: Page, label: string) {
  const trigger = page.getByLabel(`About ${label}`).first();
  const tip = page.getByRole("tooltip").filter({ hasText: /./ }).first();
  await expect(tip).toBeVisible();
  const triggerBox = await trigger.boundingBox();
  const tipBox = await tip.boundingBox();
  expect(triggerBox).not.toBeNull();
  expect(tipBox).not.toBeNull();
  return { trigger: triggerBox!, tip: tipBox! };
}

function isAbove(tip: { y: number; height: number }, trigger: { y: number }) {
  return tip.y + tip.height <= trigger.y + 2;
}

function isBelow(tip: { y: number }, trigger: { y: number; height: number }) {
  return tip.y >= trigger.y + trigger.height - 2;
}

function attachedHorizontally(
  tip: { x: number; width: number },
  trigger: { x: number; width: number },
) {
  // The bubble shares horizontal space with the trigger, or sits just off one
  // side. Viewport clamping can shift it, so a modest slack is allowed.
  return tip.x < trigger.x + trigger.width + 16 && tip.x + tip.width > trigger.x - 16;
}

for (const width of [375, 768, 1024, 1440]) {
  test(`summary tooltips anchor to the icon and miss the Allocation heading at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: width <= 768 ? 900 : 1100 });
    await signInToFund(page);
    await page.goto("/lp?view=fund&theme=light");
    const label = width <= 1024 ? "Multiple" : "AUM";
    const trigger = page.getByLabel(`About ${label}`).first();
    await expect(trigger).toBeVisible();
    if (width <= 768) {
      await trigger.click();
    } else {
      await trigger.hover();
    }
    const { trigger: t, tip } = await boxes(page, label);
    expect(attachedHorizontally(tip, t)).toBe(true);
    expect(isAbove(tip, t) || isBelow(tip, t)).toBe(true);
    if (t.y - tip.height - 8 >= 8) expect(isAbove(tip, t)).toBe(true);
    else expect(isBelow(tip, t)).toBe(true);

    const heading = page.locator(".lp-allocation-head, #lp-allocation-heading").first();
    const headingBox = await heading.boundingBox();
    expect(headingBox).not.toBeNull();
    const overlapX = tip.x < headingBox!.x + headingBox!.width && tip.x + tip.width > headingBox!.x;
    const overlapY = tip.y < headingBox!.y + headingBox!.height && tip.y + tip.height > headingBox!.y;
    expect(overlapX && overlapY).toBe(false);

    // Compact bubble, not a stretched bar. On a 375px screen the 320px cap
    // can nearly fill the grid, but it must stay capped and on the trigger.
    expect(tip.width).toBeLessThanOrEqual(Math.min(320, width - 16) + 1);
  });
}

test("a right-edge Performance tip flips left and stays on the trigger", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1100 });
  await signInToFund(page);
  await page.goto("/lp?view=fund&section=performance&theme=light");
  const trigger = page.getByLabel("About Multiple column").first();
  await expect(trigger).toBeVisible();
  await trigger.hover();
  const tip = page.getByRole("tooltip").filter({ hasText: /Value ÷ cost/ }).first();
  await expect(tip).toBeVisible();
  const triggerBox = await trigger.boundingBox();
  const tipBox = await tip.boundingBox();
  expect(triggerBox).not.toBeNull();
  expect(tipBox).not.toBeNull();
  expect(isAbove(tipBox!, triggerBox!) || isBelow(tipBox!, triggerBox!)).toBe(true);
  expect(attachedHorizontally(tipBox!, triggerBox!)).toBe(true);
  expect(tipBox!.x + tipBox!.width).toBeLessThanOrEqual(1440 - 6);
});
