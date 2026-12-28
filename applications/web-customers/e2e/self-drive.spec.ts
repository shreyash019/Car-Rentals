import { expect, test, type Page } from "@playwright/test";
import { heading, inDemoControls, logInWithSample, moveForward } from "./helpers";

const DAY_MS = 24 * 3_600_000;
// Far enough away that no sample booking is in the way.
const day = (days: number) => new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10);
const TIMES = `start=${day(60)}T10%3A00&end=${day(62)}T10%3A00`;

const actAs = (page: Page, name: string) =>
  inDemoControls(page, async (panel) => {
    await panel.getByLabel("Use the site as").selectOption({ label: name });
  });

const carsComeBack = (page: Page, how: string) =>
  inDemoControls(page, async (panel) => {
    await panel.getByLabel("Self-drive cars come back").selectOption({ label: how });
  });

/** From the list of free cars to a paid booking. */
async function bookCar(page: Page) {
  await page.goto(`/self-drive?${TIMES}&type=SUV`);
  await expect(page.getByText(/ free: /)).toBeVisible();
  await page.locator("main li h3 a").first().click();
  await page.getByRole("link", { name: "Log in to book" }).click();
  await logInWithSample(page);
  await page.getByRole("button", { name: "Book this car" }).click();
  await expect(heading(page, "Pay for your booking")).toBeVisible();
  await expect(page.getByText(/You get ₹4,900 of the ₹5,000 deposit back/)).toBeVisible();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(page.getByText(/^You paid ₹/)).toBeVisible();
  await page.getByRole("link", { name: "See the booking" }).click();
  await expect(page.getByText(/Bring your original driving licence/)).toBeVisible();
}

test("a self-drive rental from the search to the deposit on the receipt", { tag: "@main" }, async ({ page }) => {
  await bookCar(page);
  await carsComeBack(page, "Damaged");
  for (let i = 0; i < 5; i++) await inDemoControls(page, moveForward);
  await expect(page.getByText(/We sent ₹2,900 of your deposit back/)).toBeVisible();
  await page.getByRole("link", { name: "See the receipt" }).click();
  // Next.js keeps the page before this one, hidden, so look only at the receipt.
  const receipt = page.getByRole("article");
  await expect(receipt.getByRole("heading", { name: "Your deposit" })).toBeVisible();
  await expect(receipt.getByText(/^Damage/)).toBeVisible();
  await expect(receipt.getByText("Scratches on the left door.")).toBeVisible();
  await expect(receipt.getByText("You get back")).toBeVisible();
});

test("cancelling a self-drive booking gives everything back", async ({ page }) => {
  await bookCar(page);
  await page.getByRole("button", { name: "Cancel booking" }).click();
  await page.getByRole("alertdialog").getByRole("button", { name: "Cancel booking" }).click();
  await expect(page.getByText(/^You get ₹.+ back\.$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Cancel booking" })).toBeHidden();
});

test("a rejected licence is sent again, approved, and then the car can be booked", async ({ page }) => {
  await page.goto(`/self-drive/vehicle-14?${TIMES}`);
  await actAs(page, "Customer: Nisha Thomas");
  await page.getByRole("link", { name: "Send your licence" }).click();
  await expect(page.getByRole("status").getByText(/The photo is blurred/)).toBeVisible();
  await page.getByLabel(/Photo or scan/).setInputFiles({ name: "sample.png", mimeType: "image/png", buffer: Buffer.from("sample") });
  await page.getByRole("button", { name: "Send licence" }).click();
  await expect(page.getByText(/sample\.png/)).toBeVisible();
  await inDemoControls(page, (panel) => panel.getByRole("button", { name: "Approve" }).click());
  await expect(page.getByText("Your licence is approved")).toBeVisible();
  await page.getByRole("link", { name: "Back to your car" }).click();
  await page.getByRole("button", { name: "Book this car" }).click();
  await expect(heading(page, "Pay for your booking")).toBeVisible();
});

test("a centre leads to its cars, and filters stay in the link", async ({ page }) => {
  await page.goto("/centres");
  await page.getByRole("link", { name: "Airport Centre" }).click();
  await page.getByRole("link", { name: "Find a free car here" }).click();
  await expect(page).toHaveURL(/\/self-drive\?centre=centre-\d$/);
  await page.getByLabel("Sort by").selectOption({ label: "Best rating first" });
  await expect(page).toHaveURL(/sort=rating/);
  await page.reload();
  await expect(page.getByLabel("Sort by")).toHaveValue("rating");
});
