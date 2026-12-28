import type { Page } from "@playwright/test";
import { logInAs } from "@car-rentals/web-kit/e2e";
import { actAs, day, expect, openFromMenu, test, waitForMessagesToClose } from "./all-apps";

const PAPER = { name: "sample.png", mimeType: "image/png", buffer: Buffer.from("sample") };
const PREMIUM_CARS = `/self-drive?start=${day(60)}T10%3A00&end=${day(62)}T10%3A00&type=PREMIUM`;

/** A new partner adds a car with both papers. Nothing is sent yet. */
async function addCar(page: Page) {
  await page.goto("/providers");
  await actAs(page, "Partner: Leela Nair");
  await page.goto("/providers/vehicles/new");
  await page.getByLabel("Make and model").fill("Jaguar XE");
  await page.getByLabel("Number plate").fill("xx 00 zz 0001");
  await page.getByLabel(/^Type/).selectOption({ label: "Premium" });
  await page.getByLabel(/^Year/).selectOption({ index: 1 });
  await page.getByLabel(/^Seats/).selectOption({ label: "5" });
  await page.getByLabel(/^Gearbox/).selectOption({ label: "Automatic" });
  await page.getByLabel(/^Fuel/).selectOption({ label: "Petrol" });
  await page.getByLabel(/^Centre/).selectOption({ label: "Airport Centre" });
  await page.getByLabel(/^Self-drive price/).fill("7500");
  await page.getByRole("button", { name: "Add car" }).click();
  await expect(page.getByText("The car is added")).toBeVisible();
  await page.getByLabel("Vehicle registration").setInputFiles(PAPER);
  await expect(page.getByText(/^Added: sample\.png/)).toHaveCount(1);
  await page.getByLabel("Insurance").setInputFiles(PAPER);
  await expect(page.getByText(/^Added: sample\.png/)).toHaveCount(2);
}

test("an admin approves a new partner and a car, and a customer finds it", { tag: "@main" }, async ({ page }) => {
  await addCar(page);
  await page.getByRole("button", { name: "Send for a check" }).click();
  await expect(page.getByText("We have the papers")).toBeVisible();

  // Now with a real login. The page that was asked for opens afterwards.
  await actAs(page, "Not logged in");
  await page.goto("/admin/partners/verify");
  await page.getByRole("link", { name: "Log in" }).click();
  await logInAs(page, "admin@example.com");
  await expect(page.getByRole("heading", { level: 1, name: "Checks" })).toBeVisible();
  for (const name of ["Jaguar XE", "Coastal Drives"]) {
    await openFromMenu(page, "Checks");
    await page.getByRole("link", { name }).click();
    await page.getByRole("button", { name: "Approve", exact: true }).click();
    await expect(page.getByText(`${name} is approved`)).toBeVisible();
    await expect(page.getByRole("button", { name: "Approve", exact: true })).toBeHidden();
    await waitForMessagesToClose(page);
  }

  await actAs(page, "Customer: Priya Sharma");
  await page.goto(PREMIUM_CARS);
  await expect(page.getByRole("link", { name: "Jaguar XE" })).toBeVisible();
});

test("a new car goes from sent to approved, and both sides see whose turn it is", async ({ page }) => {
  const step = (name: RegExp) => expect(page.getByRole("listitem").and(page.locator("[aria-current=step]"))).toHaveText(name);
  await addCar(page);
  const carUrl = page.url();
  await step(/^1Sent.*Waiting for you$/);
  await page.getByRole("button", { name: "Send for a check" }).click();
  await step(/Being checked.*Waiting for our team$/);
  await page.goto("/providers/dashboard");
  await page.getByRole("region", { name: "Waiting for our team" }).getByRole("link", { name: "Jaguar XE" }).click();
  await expect(page).toHaveURL(carUrl);

  await actAs(page, "Admin: Maya Pinto");
  await page.goto("/admin");
  await page.getByRole("region", { name: "Needs you" }).getByRole("region", { name: /^Checks waiting/ }).getByRole("link", { name: "See all" }).click();
  await page.getByRole("link", { name: "Jaguar XE" }).click();
  await step(/Being checked.*Waiting for you$/);
  await page.getByRole("button", { name: "Approve", exact: true }).click();
  await expect(page.getByText(/^Waiting for/)).toHaveCount(0);

  await actAs(page, "Partner: Leela Nair");
  await page.goto(carUrl);
  await expect(page.getByText("This car is approved")).toBeVisible();
  await expect(page.getByText(/^Waiting for/)).toHaveCount(0);
});

test("an admin blocks a partner, whose cars disappear until the block ends", async ({ page }) => {
  await page.goto("/");
  await actAs(page, "Customer: Priya Sharma");
  await page.goto(PREMIUM_CARS);
  await expect(page.getByRole("link", { name: "BMW 3 Series" })).toBeVisible();

  await actAs(page, "Admin: Maya Pinto");
  await page.goto("/admin/vehicles?q=BMW");
  await page.getByRole("link", { name: "BMW 3 Series" }).click();
  await page.getByRole("link", { name: "The partner" }).click();
  await page.getByRole("button", { name: "Block", exact: true }).click();
  await page.getByLabel(/^Reason/).fill("Two cars were not at the centre in time.");
  await page.getByRole("button", { name: "Block now" }).click();
  await expect(page.getByText("Blocked now")).toBeVisible();
  const partnerUrl = page.url();

  await actAs(page, "Customer: Priya Sharma");
  await page.goto(PREMIUM_CARS);
  // The car of another partner shows that the list is complete.
  await expect(page.getByRole("link", { name: "Mercedes C-Class" })).toBeVisible();
  await expect(page.getByRole("link", { name: "BMW 3 Series" })).toBeHidden();

  await actAs(page, "Admin: Maya Pinto");
  await page.goto(partnerUrl);
  await page.getByRole("button", { name: "Take the block away" }).click();
  await expect(page.getByRole("button", { name: "Block", exact: true })).toBeVisible();
  await actAs(page, "Customer: Priya Sharma");
  await page.goto(PREMIUM_CARS);
  await expect(page.getByRole("link", { name: "BMW 3 Series" })).toBeVisible();
});

test("an admin changes a price, which changes new prices and no booking", async ({ page }) => {
  await page.goto("/");
  await actAs(page, "Admin: Maya Pinto");
  await page.goto("/admin/bookings?tab=past&mode=CAB&q=Priya");
  await page.getByRole("link", { name: "Cab" }).first().click();
  const money = page.getByRole("region", { name: "Price and payments" });
  await expect(money).toBeVisible();
  const before = await money.innerText();
  const bookingUrl = page.url();

  await openFromMenu(page, "Prices");
  const sedan = page.getByRole("region", { name: "Cab" }).getByRole("group", { name: "Sedan" });
  await expect(sedan.getByLabel("Base fare")).toHaveValue("60");
  await sedan.getByLabel("Base fare").fill("99.50");
  await page.getByRole("button", { name: "Save prices" }).click();
  await expect(page.getByText("The new prices are saved")).toBeVisible();
  await waitForMessagesToClose(page);

  await openFromMenu(page, "History");
  await expect(page.getByText("Cab, Sedan, base fare: ₹60 → ₹99.50")).toBeVisible();
  await page.goto(bookingUrl);
  await expect(money).toBeVisible();
  expect(await money.innerText()).toBe(before);

  await actAs(page, "Customer: Priya Sharma");
  await page.goto("/pricing");
  await expect(page.getByRole("row", { name: /Sedan.*₹99\.50/ })).toBeVisible();
});

test("a customer reports a problem, an admin answers, and the customer sees it", async ({ page }) => {
  await page.goto("/");
  await actAs(page, "Customer: Priya Sharma");
  await page.goto("/bookings/booking-6");
  await page.getByRole("link", { name: "Report a problem" }).click();
  await page.getByLabel(/What is it about/).selectOption({ label: "A driver" });
  await page.getByLabel(/What happened/).fill("The driver took a much longer way.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(page.getByText("Waiting for an answer")).toBeVisible();
  await waitForMessagesToClose(page);

  await actAs(page, "Admin: Maya Pinto");
  await page.goto("/admin");
  const problems = page.getByRole("region", { name: /^Problems without an answer/ });
  await expect(problems.getByText("The driver took a much longer way.")).toBeVisible();
  await problems.getByRole("link", { name: "Priya Sharma" }).click();
  await page.getByLabel("Answer", { exact: true }).fill("We are sorry. We talk to the driver today.");
  await page.getByRole("button", { name: "Send answer" }).click();
  await expect(page.getByText("Answered", { exact: true })).toBeVisible();

  await actAs(page, "Customer: Priya Sharma");
  await page.goto("/account/notifications");
  await page.getByRole("link", { name: "We answered your problem" }).first().click();
  await expect(page.getByText("We are sorry. We talk to the driver today.")).toBeVisible();
  await page.getByRole("button", { name: "My problem is solved" }).click();
  await expect(page.getByText("This problem is closed.")).toBeVisible();
});

test("centre staff find the way to their desk, and customers see nothing", async ({ page }) => {
  await page.goto("/admin");
  await expect(page.getByText("Log in to see this page")).toBeVisible();
  await actAs(page, "Centre staff: Rahul Sen");
  await expect(page.getByRole("heading", { name: "This page is for admins" })).toBeVisible();
  await openFromMenu(page, "Centre desk");
  await actAs(page, "Customer: Priya Sharma");
  await expect(page.getByText("You're logged in as Priya Sharma")).toBeVisible();
  await expect(page.getByRole("link", { name: "Checks" })).toHaveCount(0);
});

test("one login opens the right pages for every role", { tag: "@main" }, async ({ page }) => {
  for (const [email, name, title, door] of [
    ["partner1@example.com", "Asha", "Dashboard", "Partner log in"],
    ["arjun@example.com", "Arjun", "Your day", "Driver log in"],
    ["admin@example.com", "Maya", "Overview", "Staff log in"],
    ["centre@example.com", "Rahul", "Centre desk", "Staff log in"],
  ] as const) {
    await page.goto("/login");
    await logInAs(page, email);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await page.getByRole("banner").getByRole("button", { name }).click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(page.getByRole("heading", { level: 1, name: door })).toBeVisible();
  }
});

test("someone with the wrong account changes it and comes back", async ({ page }) => {
  await page.goto("/login");
  await logInAs(page, "partner1@example.com");
  await expect(page.getByRole("heading", { level: 1, name: "Dashboard" })).toBeVisible();
  await page.goto("/admin/audit");
  await expect(page.getByText("You're logged in as Asha Verma")).toBeVisible();
  await page.getByRole("button", { name: "Use another account" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Staff log in" })).toBeVisible();
  await logInAs(page, "admin@example.com");
  await expect(page.getByRole("heading", { level: 1, name: "History" })).toBeVisible();
});
