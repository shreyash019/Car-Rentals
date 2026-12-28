import { expect, test, type Page } from "@playwright/test";
import { heading, inDemoControls, logInWithSample, moveForward } from "./helpers";

const DAY_MS = 24 * 3_600_000;
// Far enough away that no sample booking is in the way.
const date = new Date(Date.now() + 60 * DAY_MS).toISOString().slice(0, 10);
const RESULTS = `/hourly?pickup=airport&start=${date}T10%3A00&minutes=240&km=40`;

/** From the prices to the checkout, with a login on the way. */
async function chooseSedan(page: Page) {
  await page.goto(RESULTS);
  await page.getByRole("link", { name: "Log in to book" }).first().click();
  await logInWithSample(page);
  await expect(page).toHaveURL(RESULTS);
  await page.locator("label", { hasText: "Sedan" }).click();
  await page.getByRole("button", { name: "Choose Sedan" }).click();
  await expect(heading(page, "Pay for your booking")).toBeVisible();
  await expect(page.getByText(/We keep this car for you until/)).toBeVisible();
}

async function payEstimate(page: Page) {
  await page.getByRole("button", { name: "Pay ₹1,480" }).click();
  await expect(page.getByText("You paid ₹1,480")).toBeVisible();
  await page.getByRole("link", { name: "See the booking" }).click();
  await expect(page.getByText(/You get a driver before the start/)).toBeVisible();
}

const tripsEnd = (page: Page, how: RegExp) =>
  inDemoControls(page, async (panel) => {
    const select = panel.getByLabel("Hourly trips end");
    await select.selectOption({ label: (await select.locator("option", { hasText: how }).textContent()) ?? "" });
  });

/** Confirmed → driver → on the way → finished. */
async function finishTrip(page: Page) {
  for (let i = 0; i < 3; i++) await inDemoControls(page, moveForward);
}

test("an hourly trip from the payment to the receipt, with more time and a difference to pay", { tag: "@main" }, async ({ page }) => {
  await chooseSedan(page);
  await payEstimate(page);

  await inDemoControls(page, moveForward);
  await page.getByRole("link", { name: "Follow your trip" }).click();
  await expect(heading(page, "Your driver is ready")).toBeVisible();
  await expect(page.getByText("Start code", { exact: true })).toBeVisible();

  await inDemoControls(page, moveForward);
  await expect(heading(page, "You're on your way")).toBeVisible();
  await expect(page.getByText("Your car", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel trip" })).toBeHidden();

  await page.getByRole("button", { name: "Extend booking" }).click();
  const dialog = page.getByRole("dialog", { name: "Extend your booking" });
  await dialog.getByLabel("Extra time").selectOption("1 hour");
  await expect(dialog).toContainText("₹250 more");
  await dialog.getByRole("button", { name: "Extend booking" }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText(/drives you until .*3:00 pm/)).toBeVisible();

  await tripsEnd(page, /late/);
  await inDemoControls(page, moveForward);
  await expect(heading(page, "Your trip is finished")).toBeVisible();
  // 1 hour more, then 50 minutes late (charged as 1 hour) and 10 km more.
  await page.getByRole("link", { name: "Pay ₹620" }).click();
  await expect(page.getByText("Already paid")).toBeVisible();
  await page.getByRole("button", { name: "Pay ₹620" }).click();
  await expect(page.getByText("You paid ₹620")).toBeVisible();
  await page.getByRole("link", { name: "See the receipt" }).click();
  await expect(page.getByText("You paid ₹1,480 before the trip and ₹620 after it.")).toBeVisible();
  // The payment page, which is still in the document, shows the same facts.
  await expect(page.getByRole("article").getByText("5 h 50 min, charged as 6 hours")).toBeVisible();
  await expect(heading(page, "Rate your driver")).toBeVisible();
});

test("a shorter trip gives money back", async ({ page }) => {
  await chooseSedan(page);
  await payEstimate(page);
  await tripsEnd(page, /early/);
  await finishTrip(page);
  await expect(page.getByText("You paid ₹1,480 before the trip, so you get ₹245 back.")).toBeVisible();
  await expect(page.getByText("Partly refunded")).toBeVisible();
  await expect(page.getByRole("link", { name: "See the receipt" })).toBeVisible();
});

test("no driver is free, so the booking is cancelled and refunded", async ({ page }) => {
  await chooseSedan(page);
  await payEstimate(page);
  await inDemoControls(page, (panel) => panel.getByText("No driver found", { exact: true }).click());
  await inDemoControls(page, moveForward);
  await expect(page.getByText(/no driver was free for this trip.*₹1,480 back/)).toBeVisible();
  await expect(page.getByText("Refunded")).toBeVisible();
});

test("cancel a paid booking and get the money back", async ({ page }) => {
  await chooseSedan(page);
  await payEstimate(page);
  await page.getByRole("button", { name: "Cancel booking" }).click();
  const dialog = page.getByRole("alertdialog");
  await expect(dialog).toContainText("You get ₹1,480 back.");
  await dialog.getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText("Refunded")).toBeVisible();
});

test("the payment fails once, then the car is taken", async ({ page }) => {
  await chooseSedan(page);
  await inDemoControls(page, (panel) => panel.getByLabel("Payment result").selectOption("Fails"));
  await page.getByRole("button", { name: "Pay ₹1,480" }).click();
  await expect(page.getByText(/We keep your car until/)).toBeVisible();

  await inDemoControls(page, (panel) => panel.getByText("Car taken during checkout", { exact: true }).click());
  await page.getByRole("link", { name: "Try again" }).click();
  await page.getByRole("button", { name: "Pay ₹1,480" }).click();
  await expect(page.getByText("We couldn't keep this car")).toBeVisible();

  await page.getByRole("link", { name: "Search again" }).click();
  await expect(page).toHaveURL(RESULTS);
  await expect(page.getByRole("radio", { name: /^Sedan/ })).toBeVisible();
});
