import type { Page } from "@playwright/test";
import { actAs, day, expect, openFromMenu, test, waitForMessagesToClose } from "./all-apps";

const PHOTO = { name: "sample.png", mimeType: "image/png", buffer: Buffer.from("sample") };
const STAFF = "Centre staff: Rahul Sen";
const PRIYA = "Customer: Priya Sharma";
const MINUTE_MS = 60_000;

/** The next Next.js page keeps the last one hidden, so everything is looked up by role or inside the visible form. */
async function fillRecord(page: Page, form: "Handover" | "Return", { km, fuel }: { km: string; fuel: string }) {
  const fields = page.getByRole("form", { name: form });
  await fields.getByLabel(/^Km on the car/).fill(km);
  await fields.getByLabel(/^Fuel or battery/).selectOption({ label: fuel });
  await fields.getByLabel(/^Photos of the car/).setInputFiles(PHOTO);
}

const openCustomer = (page: Page, section: RegExp) => page.getByRole("region", { name: section }).getByRole("link", { name: "Priya Sharma" }).click();
const step = (page: Page, name: string) => expect(page.getByRole("heading", { level: 2, name })).toBeVisible();

test("a car is booked, handed over, taken back in good condition, and the deposit is paid back", { tag: "@main" }, async ({ page }) => {
  // The browser's clock can jump to the day of the rental.
  await page.clock.install();
  await page.goto("/");
  await actAs(page, PRIYA);
  await page.goto(`/self-drive/vehicle-13?start=${day(60)}T10%3A00&end=${day(62)}T10%3A00`);
  await page.getByRole("button", { name: "Book this car" }).click();
  await expect(page.getByText(/A late return costs ₹500 for each day that has started/)).toBeVisible();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await page.getByRole("link", { name: "See the booking" }).click();
  await expect(page.getByText(/Bring your original driving licence/)).toBeVisible();
  const bookingId = new URL(page.url()).pathname.split("/").pop();
  const desk = `/admin/centre-desk/${bookingId}`;

  await actAs(page, STAFF);
  await page.goto(`${desk}/handover`);
  await page.getByRole("button", { name: "The car is ready" }).click();
  await expect(page.getByText(/^You can hand it over from .*, 9:00 am\.$/)).toBeVisible();

  const start = Date.parse(`${day(60)}T10:00:00+05:30`);
  await page.clock.fastForward(start - 30 * MINUTE_MS - Date.now());
  await page.reload();
  await step(page, "Hand over the car");
  await page.getByLabel("I checked the original driving licence").check();
  await fillRecord(page, "Handover", { km: "24350", fuel: "Full" });
  await page.getByRole("button", { name: "Hand over the car" }).click();
  await step(page, "The handover is done");
  await waitForMessagesToClose(page);

  await page.getByRole("link", { name: "Go to the return" }).click();
  await step(page, "Take the car back");
  await fillRecord(page, "Return", { km: "24512", fuel: "Full" });
  await page.getByRole("button", { name: "Take the car back" }).click();
  await page.getByLabel("No new damage").check();
  await page.getByRole("button", { name: "See what the customer gets back" }).click();
  await expect(page.getByText("₹4,900")).toBeVisible();
  await page.getByRole("button", { name: "Finish the inspection" }).click();
  await step(page, "The inspection is finished");

  await actAs(page, PRIYA);
  await page.goto(`/bookings/${bookingId}`);
  await expect(page.getByRole("region", { name: "At the return" }).getByText("162 km", { exact: true })).toBeVisible();
  // Nobody has to do anything for the refund.
  await page.clock.fastForward(2 * MINUTE_MS);
  await page.reload();
  await expect(page.getByText(/We sent ₹4,900 of your deposit back/)).toBeVisible();
});

test("a car comes back late with less fuel and damage, and the customer sees every charge", async ({ page }) => {
  await page.goto("/admin");
  await actAs(page, STAFF);
  await page.getByRole("link", { name: "Go to the centre desk" }).click();
  await openCustomer(page, /^Late cars/);
  await expect(page.getByText("This car is late")).toBeVisible();
  const bookingId = new URL(page.url()).pathname.split("/").at(-2);

  await fillRecord(page, "Return", { km: "1", fuel: "3/4" });
  await page.getByRole("button", { name: "Take the car back" }).click();
  await expect(page.getByText(/^This is lower than at the handover/)).toBeVisible();
  await page.getByLabel(/^Km on the car/).fill("24900");
  await page.getByRole("button", { name: "Take the car back" }).click();
  await page.getByLabel("There is new damage").check();
  await page.getByLabel(/^Cost of the damage/).fill("1500");
  await page.getByLabel(/^What is damaged/).fill("Scratches on the left door.");
  await page.getByRole("button", { name: "See what the customer gets back" }).click();
  await expect(page.getByText("2 eighths of a tank × ₹400")).toBeVisible();
  await page.getByRole("button", { name: "Finish the inspection" }).click();
  await step(page, "The inspection is finished");

  await actAs(page, PRIYA);
  await page.goto(`/bookings/${bookingId}`);
  const deposit = page.getByRole("region", { name: "Your deposit" });
  await expect(deposit.getByText("1 day × ₹500")).toBeVisible();
  await expect(deposit.getByText("Scratches on the left door.")).toBeVisible();
  await page.getByRole("link", { name: "Report a problem" }).click();
  await expect(page.getByLabel(/What happened/)).toBeVisible();
});

test("a handover is refused, and the customer gets everything back", async ({ page }) => {
  await page.goto("/admin");
  await actAs(page, STAFF);
  await page.goto("/admin/centre-desk");
  await openCustomer(page, /^Pick-ups today/);
  await step(page, "Get the car ready");
  const bookingId = new URL(page.url()).pathname.split("/").at(-2);
  await page.getByRole("button", { name: "Refuse the handover" }).click();
  await page.getByLabel(/^Reason/).fill("The licence belongs to another person.");
  await page.getByRole("button", { name: "Refuse and cancel the booking" }).click();
  await step(page, "The booking is cancelled");
  await waitForMessagesToClose(page);

  await actAs(page, "Admin: Maya Pinto");
  await page.goto("/admin");
  await openFromMenu(page, "History");
  // The filter has the same words, so look at the row.
  await expect(page.getByRole("listitem").filter({ hasText: "Refused a handover" }).getByText(/^Rahul Sen · /)).toBeVisible();

  await actAs(page, PRIYA);
  await page.goto(`/bookings/${bookingId}`);
  await expect(page.getByText(/^The licence belongs to another person\. You get ₹.+ back\.$/)).toBeVisible();
});
