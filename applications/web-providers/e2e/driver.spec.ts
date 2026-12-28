import type { Page } from "@playwright/test";
import { actAs, expect, inDemoControls, test } from "./both-apps";

const heading = (page: Page, name: string | RegExp) => page.getByRole("heading", { name });
const PRIYA = "Customer: Priya Sharma";

/** The next cab request goes to a real person in this test, not to a sample driver. */
const waitForDrivers = (page: Page) => inDemoControls(page, (panel) => panel.getByLabel("Cab requests").selectOption({ label: "Wait for the driver" }));

async function bookHatchback(page: Page) {
  await page.goto("/");
  await waitForDrivers(page);
  await actAs(page, PRIYA);
  await page.goto("/cab?pickup=station&drop=market");
  await page.locator("label", { hasText: "Hatchback" }).click();
  await page.getByRole("link", { name: /^Confirm Hatchback - ₹/ }).click();
  await page.getByRole("button", { name: "Book Hatchback" }).click();
  await expect(heading(page, "Finding a driver")).toBeVisible();
  return page.url();
}

async function startWithCode(page: Page, code: string) {
  await page.getByRole("textbox", { name: /Start code/ }).click();
  await page.keyboard.type(code);
  await page.getByRole("button", { name: "Start trip" }).click();
}

test("a cab trip with a customer and a driver, from the request to the payment", { tag: "@main" }, async ({ page }) => {
  const trip = await bookHatchback(page);

  await page.goto("/providers/driver");
  await actAs(page, "Driver: Arjun Das");
  await expect(heading(page, "New trip request")).toBeVisible();
  await page.getByRole("button", { name: "Accept" }).click();
  await expect(heading(page, "Pick up Priya")).toBeVisible();
  await page.getByRole("button", { name: "I have arrived" }).click();
  await expect(heading(page, "Wait for Priya")).toBeVisible();
  const driverPage = page.url();

  await page.goto(trip);
  await actAs(page, PRIYA);
  await expect(heading(page, "Your driver is here")).toBeVisible();
  const code = await page.getByText(/^\d{4}$/).innerText();
  expect(code).toMatch(/^\d{4}$/);

  await page.goto(driverPage);
  await actAs(page, "Driver: Arjun Das");
  await startWithCode(page, code === "0000" ? "0001" : "0000");
  await expect(page.getByText("This isn't the right code. Ask the customer again.")).toBeVisible();
  await expect(page.getByRole("textbox", { name: /Start code/ })).toHaveValue("");
  await startWithCode(page, code);
  await expect(heading(page, "Drive Priya to Khan Market")).toBeVisible();
  await page.getByRole("button", { name: "Finish trip" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Finish trip" }).click();
  await expect(heading(page, "Trip finished")).toBeVisible();
  await expect(page.getByText("You earned")).toBeVisible();

  await page.goto(trip);
  await actAs(page, PRIYA);
  await page.getByRole("link", { name: /^Pay ₹/ }).click();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(page.getByText(/^You paid ₹/)).toBeVisible();
});

test("after a no, the next driver gets the request", async ({ page }) => {
  const trip = await bookHatchback(page);
  await page.goto("/providers/driver");
  await actAs(page, "Driver: Arjun Das");
  await page.getByRole("button", { name: "No, thanks" }).click();
  await expect(page.getByText("Waiting for a trip")).toBeVisible();

  await page.goto(trip);
  await actAs(page, PRIYA);
  await expect(heading(page, "Finding a driver")).toBeVisible();
  // The other drivers answer by themselves again, so the next one takes it.
  await inDemoControls(page, (panel) => panel.getByLabel("Cab requests").selectOption({ label: "Drivers answer by themselves" }));
  await expect(heading(page, "Your driver is on the way")).toBeVisible();
  await expect(page.getByText("Arjun Das")).toBeHidden();
});

test("an hourly trip with more km, and the customer pays the difference", async ({ page }) => {
  await page.goto("/providers/driver");
  await actAs(page, "Driver: Ravi Shetty");
  await page.getByRole("main").getByRole("link", { name: /for Aman/ }).click();
  await startWithCode(page, "7350");
  await expect(heading(page, "Drive Aman")).toBeVisible();
  await page.getByLabel(/^Distance driven/).fill("90");
  await page.getByRole("button", { name: "Finish trip" }).click();
  await expect(heading(page, "Trip finished")).toBeVisible();

  await page.goto("/bookings/booking-13");
  await actAs(page, "Customer: Aman Gupta");
  await page.getByRole("link", { name: /^Pay ₹/ }).click();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(page.getByText("You paid ₹480")).toBeVisible();
});

test("a driver finds the pages from the partner site, and gets a sample request", async ({ page }) => {
  await page.goto("/providers");
  await page.getByRole("link", { name: "Driver log in" }).click();
  await expect(heading(page, "Driver log in")).toBeVisible();
  await page.getByRole("button", { name: "Fill in a sample login" }).click();
  await page.locator("form").getByRole("button", { name: "Log in" }).click();
  await expect(heading(page, "Your day")).toBeVisible();
  await inDemoControls(page, (panel) => panel.getByRole("button", { name: "Send a trip request" }).click());
  await expect(heading(page, "New trip request")).toBeVisible();
  const menu = page.getByRole("navigation", { name: "Main menu" }).filter({ visible: true });
  for (const [link, title] of [["Trips", "Trips"], ["Earnings", "Earnings"], ["Licence", "Driving licence"]] as const) {
    await menu.getByRole("link", { name: link }).click();
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
  }
  await page.goto("/providers/dashboard");
  await expect(heading(page, "This page is for partners")).toBeVisible();
});
