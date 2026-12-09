import { test, expect } from "@playwright/test";

test("arrival is a modal with keyboard containment and full background restoration", async ({ page }) => {
  await page.goto("/");
  const dialog = page.locator("#workshopArrival");
  const header = page.locator("header");

  await expect(dialog).toBeVisible();
  await expect(page.locator("#workshopArrivalSkip")).toBeFocused();
  expect(await header.evaluate(element => element.inert)).toBe(true);
  expect(await header.getAttribute("aria-hidden")).toBe("true");
  expect(await page.locator("body").evaluate(element => element.style.overflow)).toBe("hidden");

  await page.keyboard.press("Shift+Tab");
  await expect(page.locator("#workshopArrivalNext")).toBeFocused();
  await page.keyboard.press("Tab");
  await expect(page.locator("#workshopArrivalSkip")).toBeFocused();

  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  expect(await header.evaluate(element => element.inert)).toBe(false);
  expect(await header.getAttribute("aria-hidden")).toBeNull();
  expect(await page.locator("body").evaluate(element => element.style.overflow)).toBe("");
  await expect(page.locator("#workshopReplayArrival")).toBeFocused();
});

test("skip is session-gated and replay resets the five-beat sequence", async ({ page }) => {
  await page.goto("/");
  const dialog = page.locator("#workshopArrival");
  await expect(dialog).toBeVisible();

  await page.getByRole("button", { name: "Skip introduction" }).click();
  await expect(dialog).toBeHidden();
  await page.reload();
  await expect(dialog).toBeHidden();

  await page.getByRole("button", { name: "Replay Workshop arrival introduction" }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveAttribute("data-scene", "threshold");
  await expect(page.locator("#workshopArrivalCaption")).toHaveAttribute("aria-live", "polite");
});

test("reduced motion disables autoplay while preserving manual progression", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.clock.install();
  await page.goto("/");

  const dialog = page.locator("#workshopArrival");
  await expect(dialog).toBeVisible();
  await page.clock.fastForward(30000);
  await expect(dialog).toHaveAttribute("data-scene", "threshold");

  await page.getByRole("button", { name: "Next beat" }).click();
  await expect(dialog).toHaveAttribute("data-scene", "reveal");
});

test("pause holds the arrival and resume advances it on the next beat interval", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  const dialog = page.locator("#workshopArrival");
  await expect(dialog).toBeVisible();

  await page.getByRole("button", { name: "Pause" }).click();
  await page.clock.fastForward(11000);
  await expect(dialog).toHaveAttribute("data-scene", "threshold");

  await page.getByRole("button", { name: "Resume" }).click();
  await page.clock.fastForward(5500);
  await expect(dialog).toHaveAttribute("data-scene", "reveal");
});

test("arrival fits a narrow viewport and never inserts autoplay audio", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await expect(page.locator("#workshopArrival")).toBeVisible();

  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(horizontalOverflow).toBe(false);
  await expect(page.locator("audio")).toHaveCount(0);
});
