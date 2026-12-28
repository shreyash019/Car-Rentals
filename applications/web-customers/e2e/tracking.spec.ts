import { expect, test, type Page } from "@playwright/test";
import { MAP_FAILED, breakMapServer, heading, logInWithSample, useSampleMap } from "./helpers";

const TRIP = "/login?next=%2Fbookings%2Fbooking-3%2Ftrack";
const demo = (page: Page) => page.getByRole("region", { name: "Demo trip" });
const press = (page: Page, name: string) => demo(page).getByRole("button", { name, exact: true }).click();
const flip = (page: Page, name: string) => demo(page).getByText(name, { exact: true }).click();
const map = (page: Page) => page.getByRole("figure", { name: "Trip from New Delhi Railway Station to Cyber City" });
const kmLeft = async (page: Page) => parseFloat((await page.getByText(/km to go/).textContent()) ?? "");

/** The sample customer has a trip with a driver on the way. */
async function openTrip(page: Page) {
  await page.goto(TRIP);
  await logInWithSample(page);
  await expect(heading(page, "Your driver is on the way")).toBeVisible();
}

test("a live trip from the driver to the drop", { tag: "@main" }, async ({ page }) => {
  await useSampleMap(page);
  await openTrip(page);
  await expect(map(page).locator(".maplibregl-map")).toBeVisible();
  // Pickup, drop and the car.
  await expect(map(page).locator(".maplibregl-marker")).toHaveCount(3);
  await expect(map(page).getByText("Your car")).toBeVisible();
  await expect(page.getByText("4821")).toBeVisible();

  await press(page, "Start");
  await flip(page, "5 times as fast");
  await expect(heading(page, "Your driver is here")).toBeVisible();
  await expect(heading(page, "You're on your way")).toBeVisible();
  await expect(page.getByText("4821")).toBeHidden();
  await expect(page.getByText(/km to go/)).toBeVisible();

  // The place comes from the time of the trip, so a reload doesn't start it again.
  const before = await kmLeft(page);
  await page.reload();
  await expect(page.getByText(/km to go/)).toBeVisible();
  expect(await kmLeft(page)).toBeLessThanOrEqual(before);

  await expect(heading(page, "You've arrived")).toBeVisible({ timeout: 40_000 });
  await expect(map(page).locator(".maplibregl-marker")).toHaveCount(2);

  await press(page, "Restart trip");
  await expect(heading(page, "Your driver is on the way")).toBeVisible();
});

test("the signal is lost and comes back", async ({ page }) => {
  await useSampleMap(page);
  await openTrip(page);
  await expect(page.getByText(/to go$/)).toBeVisible();
  await flip(page, "Lose the signal");
  await expect(page.getByText(/^Last seen \d+ seconds ago$/)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/We can't see the car right now/)).toBeVisible();

  await flip(page, "Lose the signal");
  await expect(page.getByText(/^Last seen/)).toBeHidden();
  await expect(page.getByText(/We can't see the car right now/)).toBeHidden();
});

test("the map can be moved with the keyboard and goes back to the car", async ({ page }) => {
  await useSampleMap(page);
  await openTrip(page);
  await expect(map(page).locator(".maplibregl-marker")).toHaveCount(3);
  const centre = page.getByRole("button", { name: "Centre on car" });
  await expect(centre).toBeHidden();
  await map(page).locator("canvas").focus();
  await page.keyboard.press("ArrowLeft");
  await centre.press("Enter");
  await expect(centre).toBeHidden();
  await expect(map(page).locator("canvas")).toBeFocused();
});

test("the trip doesn't need the map server", async ({ page }) => {
  await breakMapServer(page);
  await openTrip(page);
  await expect(page.getByText(MAP_FAILED)).toBeVisible();
  await expect(page.getByText(/to go$/)).toBeVisible();
  await expect(page.getByRole("region", { name: "Driver and car" })).toBeVisible();
});
