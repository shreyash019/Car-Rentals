import { expect, test, type Locator, type Page } from "@playwright/test";

/** Opens the demo controls, does something there, and closes them again. */
async function inDemoControls(page: Page, action: (panel: Locator) => Promise<unknown>) {
  await page.getByRole("button", { name: "Demo controls" }).click();
  const panel = page.getByRole("dialog", { name: "Demo controls" });
  await action(panel);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
}

const press = (name: string) => (panel: Locator) => panel.getByRole("button", { name }).click();
const heading = (page: Page, name: string) => page.getByRole("heading", { name });

async function bookSedan(page: Page) {
  await page.goto("/cab?pickup=station&drop=market");
  await page.getByRole("link", { name: "Choose Sedan" }).click();
  await page.getByRole("link", { name: "Log in to confirm" }).click();
  await page.getByRole("button", { name: "Fill in a sample login" }).click();
  await page.locator("form").getByRole("button", { name: "Log in" }).click();
  await page.getByRole("button", { name: "Confirm Sedan" }).click();
  await expect(heading(page, "Finding a driver")).toBeVisible();
}

async function finishTrip(page: Page) {
  await expect(heading(page, "Your driver is on the way")).toBeVisible();
  for (const next of ["Your driver is here", "You're on your way", "You've arrived"]) {
    await inDemoControls(page, press("Move forward"));
    await expect(heading(page, next)).toBeVisible();
  }
}

test("a cab trip from the home page to the rating", async ({ page }) => {
  await page.goto("/");
  for (const [field, place] of [["Pickup", "Central Railway Station"], ["Drop", "Old Market Square"]] as const) {
    await page.getByRole("combobox", { name: field }).first().fill(place);
    await page.getByRole("option", { name: place }).click();
  }
  await page.getByRole("button", { name: "See cab prices" }).click();
  await expect(page).toHaveURL("/cab?pickup=station&drop=market");

  await bookSedan(page);
  await finishTrip(page);

  await page.getByRole("link", { name: "Pay ₹95" }).click();
  await page.getByRole("button", { name: "Pay ₹95" }).click();
  await expect(page.getByText("You paid ₹95")).toBeVisible();

  await page.getByRole("link", { name: "See the receipt" }).click();
  await expect(page.getByRole("article")).toContainText("Old Market Square");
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
  await page.getByRole("link", { name: "Pay ₹95" }).click();
  await page.getByRole("button", { name: "Pay ₹95" }).click();
  await expect(page.getByText("The payment didn't go through")).toBeVisible();

  await inDemoControls(page, (panel) => panel.getByLabel("Payment result").selectOption("Stays unclear"));
  await page.getByRole("link", { name: "Try again" }).click();
  await page.getByRole("button", { name: "Pay ₹95" }).click();
  await expect(page.getByText("We're still waiting for the result")).toBeVisible();

  await inDemoControls(page, (panel) => panel.getByLabel("Payment result").selectOption("Succeeds"));
  await expect(page.getByText("You paid ₹95")).toBeVisible();
});

test("no driver, then a cancelled search", async ({ page }) => {
  await page.goto("/");
  await inDemoControls(page, (panel) => panel.getByText("No driver found", { exact: true }).click());
  await bookSedan(page);
  await expect(heading(page, "No driver is free right now")).toBeVisible();

  await page.getByRole("link", { name: "Search again" }).click();
  await expect(page).toHaveURL("/cab?pickup=station&drop=market");
  await page.getByRole("link", { name: "Choose Sedan" }).click();
  await page.getByRole("button", { name: "Confirm Sedan" }).click();
  await page.getByRole("button", { name: "Cancel trip" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel trip" }).click();
  await expect(heading(page, "This trip was cancelled")).toBeVisible();
});
