import { test, expect } from "@playwright/test";

test("forklift transfers both inbound pallets with a visible footprint and empty return", async ({ page }) => {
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
