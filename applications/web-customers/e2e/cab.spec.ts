import { expect, test, type Locator, type Page } from "@playwright/test";
import { MAP_FAILED, breakMapServer, heading, inDemoControls, logInWithSample, moveForward, useSampleMap } from "./helpers";

const press = (name: string) => (panel: Locator) => panel.getByRole("button", { name }).click();

async function chooseSedan(page: Page) {
  await page.locator("label", { hasText: "Sedan" }).click();
  await page.getByRole("link", { name: /^Confirm Sedan - ₹/ }).click();
}

async function bookSedan(page: Page) {
  await page.goto("/cab?pickup=station&drop=market");
  await chooseSedan(page);
  await page.getByRole("link", { name: "Log in to book" }).click();
  await logInWithSample(page);
  await page.getByRole("button", { name: "Book Sedan" }).click();
  await expect(heading(page, "Finding a driver")).toBeVisible();
}

async function finishTrip(page: Page) {
  await expect(heading(page, "Your driver is on the way")).toBeVisible();
  for (const next of ["Your driver is here", "You're on your way", "You've arrived"]) {
    await inDemoControls(page, moveForward);
    await expect(heading(page, next)).toBeVisible();
  }
}

test("a cab trip from the home page to the rating", { tag: "@main" }, async ({ page }) => {
  await page.goto("/");
  for (const [field, place] of [["Pickup", "New Delhi Railway Station"], ["Drop", "Khan Market"]] as const) {
    await page.getByRole("combobox", { name: field }).first().fill(place);
    await page.getByRole("option", { name: place }).first().click();
  }
  await page.getByRole("button", { name: "See cab prices" }).click();
  await expect(page).toHaveURL("/cab?pickup=station&drop=market");

  await bookSedan(page);
  await finishTrip(page);

  await page.getByRole("link", { name: "Pay ₹151" }).click();
  await page.getByRole("button", { name: "Pay ₹151" }).click();
  await expect(page.getByText("You paid ₹151")).toBeVisible();

  await page.getByRole("link", { name: "See the receipt" }).click();
  await expect(page.getByRole("article")).toContainText("Khan Market");
  await page.locator("label", { hasText: "5 stars" }).click();
  await page.getByRole("button", { name: "Send rating" }).click();
  await expect(heading(page, "Your rating")).toBeVisible();
});

test("a cab trip where things go wrong", async ({ page }) => {
  await bookSedan(page);

  await expect(heading(page, "Your driver is on the way")).toBeVisible();
  await inDemoControls(page, press("Driver cancels"));
  await expect(heading(page, "Finding another driver")).toBeVisible();
  await finishTrip(page);

  await inDemoControls(page, (panel) => panel.getByLabel("Payment result").selectOption("Fails"));
  await page.getByRole("link", { name: "Pay ₹151" }).click();
  await page.getByRole("button", { name: "Pay ₹151" }).click();
  await expect(page.getByText("The payment didn't go through")).toBeVisible();

  await inDemoControls(page, (panel) => panel.getByLabel("Payment result").selectOption("Stays unclear"));
  await page.getByRole("link", { name: "Try again" }).click();
  await page.getByRole("button", { name: "Pay ₹151" }).click();
  await expect(page.getByText("We're still waiting for the result")).toBeVisible();

  await inDemoControls(page, (panel) => panel.getByLabel("Payment result").selectOption("Succeeds"));
  await expect(page.getByText("You paid ₹151")).toBeVisible();
});

test("no driver, then a cancelled search", async ({ page }) => {
  await page.goto("/");
  await inDemoControls(page, (panel) => panel.getByText("No driver found", { exact: true }).click());
  await bookSedan(page);
  await expect(heading(page, "No driver is free right now")).toBeVisible();

  await page.getByRole("link", { name: "Search again" }).click();
  await expect(page).toHaveURL("/cab?pickup=station&drop=market");
  await chooseSedan(page);
  await page.getByRole("button", { name: "Book Sedan" }).click();
  await page.getByRole("button", { name: "Cancel trip" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel trip" }).click();
  await expect(heading(page, "This trip was cancelled")).toBeVisible();
});

test("the map shows the way on the price page and the confirm page", async ({ page }) => {
  await useSampleMap(page);
  const map = page.getByRole("figure", { name: "Your trip from pickup to drop" });
  await page.goto("/cab");
  await expect(page.getByRole("figure", { name: "Map of the city" }).locator(".maplibregl-map")).toBeVisible();
  await page.goto("/cab?pickup=station&drop=noida-market");
  await expect(map.locator(".maplibregl-map")).toBeVisible();
  await expect(map.locator(".maplibregl-marker")).toHaveCount(2);
  await expect(page.getByText("Your trip is about 16.2 km.")).toBeVisible();
  await expect(map.getByText(/Approximate route/)).toBeHidden();

  await chooseSedan(page);
  await expect(page).toHaveURL(/\/cab\/confirm/);
  await expect(map.locator(".maplibregl-map")).toBeVisible();

  // Any two places have a way by road, not only the well-known ones.
  await page.goto("/cab?pickup=sector-29-gurugram&drop=dlf-mall-of-india");
  await expect(page.getByRole("radio", { name: /^Sedan/ })).toBeVisible();
  await expect(map.locator(".maplibregl-map")).toBeVisible();
  await expect(map.getByText(/Approximate route/)).toBeHidden();
});

test("prices don't need the map server", async ({ page }) => {
  await breakMapServer(page);
  await page.goto("/cab?pickup=station&drop=tech-park");
  await expect(page.getByText(MAP_FAILED)).toBeVisible();
  await expect(page.getByRole("radio", { name: /^Sedan/ })).toBeVisible();
});
