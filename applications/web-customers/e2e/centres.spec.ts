import { expect, test, type Page } from "@playwright/test";
import { MAP_FAILED, breakMapServer, useSampleMap } from "./helpers";

const map = (page: Page) => page.getByRole("figure", { name: "Our centres" });

test("the centres are on a real map that works with the keyboard", async ({ page }) => {
  await useSampleMap(page);
  await page.goto("/centres");
  const canvas = map(page).getByRole("region", { name: "Our centres" });
  await expect(canvas).toBeVisible();
  // MapLibre's own class must still be there when the map is ready, or its styles are lost.
  await expect(map(page).locator(".maplibregl-map")).toBeVisible();
  await expect(map(page).getByText("© OpenStreetMap")).toBeVisible();
  await expect(map(page).locator(".maplibregl-marker")).toHaveCount(6);

  // The first pin moves when the map does.
  const pin = map(page).locator(".maplibregl-marker").first();
  const before = await pin.boundingBox();
  await map(page).getByRole("button", { name: "Zoom in" }).press("Enter");
  await expect.poll(async () => (await pin.boundingBox())?.y).not.toBe(before?.y);
  await expect(page.getByText(MAP_FAILED)).toBeHidden();
});

test("without the map server, the page still shows every centre", async ({ page }) => {
  await breakMapServer(page);
  await page.goto("/centres");
  await expect(page.getByText(MAP_FAILED)).toBeVisible();
  await expect(map(page).getByRole("listitem")).toHaveCount(6);
  await page.getByRole("link", { name: "Airport Centre" }).click();
  await expect(page.getByRole("link", { name: "Find a free car here" })).toBeVisible();
});
