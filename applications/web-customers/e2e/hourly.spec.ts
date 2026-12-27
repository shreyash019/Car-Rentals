import { expect, test, type Page } from "@playwright/test";
import { heading, inDemoControls, logInWithSample } from "./helpers";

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
  await page.getByRole("button", { name: "Choose Sedan" }).click();
  await expect(heading(page, "Pay for your booking")).toBeVisible();
  await expect(page.getByText(/We keep this car for you until/)).toBeVisible();
}

test("book a car with a driver and pay the estimate", async ({ page }) => {
  await chooseSedan(page);
  await page.getByRole("button", { name: "Pay ₹1,480" }).click();
  await expect(page.getByText("You paid ₹1,480")).toBeVisible();
  await page.getByRole("link", { name: "See the booking" }).click();
  await expect(heading(page, "Hourly with driver")).toBeVisible();
  await expect(page.getByText("Confirmed").first()).toBeVisible();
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
  await expect(page.getByRole("button", { name: "Choose Sedan" })).toBeVisible();
});
