import { test, expect } from "@playwright/test";

test("forklift transfers both inbound pallets with a visible footprint and empty return", async ({ page }) => {
  await page.addInitScript(() => {
    if (location.origin !== "null") localStorage.setItem("warehouse-studio.career.v1", JSON.stringify({
    schemaVersion: 1, cash: 10, completedShifts: 1, forkliftUnlocked: true, forkliftOwned: true
    }));
  });
  await page.goto("/warehouse-studio.html");
  const status = page.locator("#manualForkliftStatus");
  const truck = page.locator("#manualTruck");
  const receiving = page.locator("#manualReceiving");

  await expect(status).toContainText("ready");
  await expect(truck.locator("[data-forklift]")).toHaveCount(1);
  await truck.locator("[data-forklift]").click();

  await expect(status).toContainText("LOADING");
  await expect(truck).toContainText("RESERVED");
  await expect(receiving).not.toContainText("PAL-01");
  await expect(page.locator("#manualRouteGrid .forklift")).toHaveCount(2);

  await expect(receiving).toContainText("PAL-01", { timeout: 15000 });
  await expect(status).toContainText("RETURN", { timeout: 5000 });
  await expect(status).toContainText("returned empty", { timeout: 15000 });
  await expect(truck).toContainText("PAL-02");

  await expect(truck.locator("[data-forklift]")).toHaveCount(1);
  await truck.locator("[data-forklift]").click();
  await expect(truck).toContainText("RESERVED");
  await expect(receiving).toContainText("PAL-02", { timeout: 15000 });
  await expect(status).toContainText("returned empty", { timeout: 15000 });
  await expect(page.locator("#manualPhase")).toHaveText("SORTING");
  await expect(page.locator("#manualPallets")).toHaveText("0");
});

test("employee FIFO work waits until the forklift has returned empty", async ({ page }) => {
  await page.addInitScript(() => {
    if (location.origin !== "null") localStorage.setItem("warehouse-studio.career.v1", JSON.stringify({
    schemaVersion: 1, cash: 10, completedShifts: 1, forkliftUnlocked: true, forkliftOwned: true
    }));
  });
  await page.goto("/warehouse-studio.html");
  const truck = page.locator("#manualTruck");
  const status = page.locator("#manualForkliftStatus");

  await truck.locator("[data-forklift]").click();
  await truck.locator("[data-unload]").click();
  await expect(page.locator("#manualQueue")).toContainText("TASK-001");
  await expect(status).toContainText("LOADING");

  await expect(page.locator("#manualPhase")).toHaveText("SORTING", { timeout: 20000 });
  await expect(page.locator("#manualQueue")).toContainText("Queue empty", { timeout: 10000 });
  await expect(status).toContainText("returned empty");
  await expect(page.locator("#manualWorkerStatus")).toContainText("receiving");
  await expect(page.locator("#manualTime")).not.toHaveText("0 min");
});

test("forklift remains locked until career progression is earned and purchased", async ({ page }) => {
  await page.goto("/warehouse-studio.html");
  await expect(page.locator("#manualForkliftStatus")).toContainText("FORKLIFT LOCKED");
  await expect(page.locator("#manualPurchaseForklift")).toBeHidden();
  await expect(page.locator("#manualTruck [data-forklift]")).toHaveCount(0);
  await expect(page.locator("#manualCareerStatus")).toContainText("0 completed shifts");
});

test("earned career cash exposes the forklift purchase and enables dispatch", async ({ page }) => {
  await page.addInitScript(() => {
    if (location.origin !== "null") localStorage.setItem("warehouse-studio.career.v1", JSON.stringify({
      schemaVersion: 1, cash: 30, completedShifts: 1, forkliftUnlocked: true, forkliftOwned: false
    }));
  });
  await page.goto("/warehouse-studio.html");
  const purchase = page.locator("#manualPurchaseForklift");
  await expect(purchase).toBeVisible();
  await expect(purchase).toBeEnabled();
  await purchase.click();
  await expect(page.locator("#manualCareerStatus")).toContainText("CAREER · $10");
  await expect(page.locator("#manualCareerStatus")).toContainText("forklift OWNED");
  await expect(purchase).toBeHidden();
  await expect(page.locator("#manualTruck [data-forklift]")).toHaveCount(1);
});

test("completing the manual shift earns cash, unlocks, and funds the forklift purchase", async ({ page }) => {
  await page.clock.install();
  await page.goto("/warehouse-studio.html");

  const truck = page.locator("#manualTruck");
  await expect(page.locator("#manualForkliftStatus")).toContainText("FORKLIFT LOCKED");
  await truck.locator("[data-unload]").first().click();
  await truck.locator("[data-unload]").first().click();
  await page.clock.runFor(60000);
  await expect(page.locator("#manualPhase")).toHaveText("SORTING");
  await expect(page.locator("#manualReceiving [data-sort]")).toHaveCount(6);

  const packageIds = await page.locator("#manualReceiving [data-sort]").evaluateAll(buttons => buttons.map(button => button.dataset.sort));
  for (const id of packageIds) await page.locator('#manualReceiving [data-sort="' + id + '"]').click();
  await page.clock.runFor(120000);
  await expect(page.locator("#manualReceiving [data-stage]")).toHaveCount(6);

  const stagedIds = await page.locator("#manualReceiving [data-stage]").evaluateAll(buttons => buttons.map(button => button.dataset.stage));
  for (const id of stagedIds) await page.locator('#manualReceiving [data-stage="' + id + '"]').click();
  await page.clock.runFor(120000);

  await expect(page.locator("#manualPhase")).toHaveText("COMPLETE");
  await expect(page.locator("#manualCareerStatus")).toContainText("CAREER · $30");
  await expect(page.locator("#manualCareerStatus")).toContainText("1 completed shifts");
  const purchase = page.locator("#manualPurchaseForklift");
  await expect(purchase).toBeVisible();
  await purchase.click();
  await expect(page.locator("#manualCareerStatus")).toContainText("CAREER · $10");
  await expect(page.locator("#manualCareerStatus")).toContainText("forklift OWNED");
  await expect(page.locator("#manualTruck [data-forklift]")).toHaveCount(0);
});
