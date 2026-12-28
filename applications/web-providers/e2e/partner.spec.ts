import { logInAs } from "@car-rentals/web-kit/e2e";
import { actAs, check, day, expect, inDemoControls, test } from "./both-apps";

const PAPER = { name: "sample.png", mimeType: "image/png", buffer: Buffer.from("sample") };
const search = (from: number, to: number) => `/self-drive?start=${day(from)}T10%3A00&end=${day(to)}T10%3A00&type=PREMIUM`;

test("a new partner signs up, is approved and adds a car that a customer can find", { tag: "@main" }, async ({ page }) => {
  await page.goto("/providers");
  await page.getByRole("main").getByRole("link", { name: "Become a partner" }).click();
  await page.getByLabel("Full name").fill("Omar Aziz");
  await page.getByLabel("Email").fill("omar@example.com");
  await page.getByLabel("Phone number").fill("5550003333");
  await page.getByLabel(/^Password/).fill("Demo@1234");
  await page.getByLabel(/^Repeat password/).fill("Demo@1234");
  await page.getByRole("checkbox", { name: /I accept/ }).check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel(/^Code/).first().pressSequentially("123456");
  await page.getByRole("button", { name: "Continue" }).click();

  await page.getByLabel("Name of the business").fill("Aziz Cars");
  await page.getByLabel("Address").fill("9 Test Street");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("button", { name: "Send for a check" })).toBeVisible();
  // The sign-up goes on where it stopped.
  await page.reload();
  await page.getByLabel("Business registration").setInputFiles(PAPER);
  await expect(page.getByText(/^Added: sample\.png/)).toBeVisible();
  await page.getByRole("button", { name: "Send for a check" }).click();
  await page.getByRole("link", { name: "Go to your dashboard" }).click();

  await page.getByRole("link", { name: "Add a car" }).click();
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
  // Messages can lie over the button we need. They close by themselves, but not while the pointer is on them.
  await page.mouse.move(0, 0);
  await expect(page.getByRole("region", { name: "Notifications" }).getByRole("listitem")).toHaveCount(0);
  await page.getByLabel("Vehicle registration").setInputFiles(PAPER);
  await expect(page.getByText(/^Added: sample\.png/)).toHaveCount(1);
  await page.getByLabel("Insurance").setInputFiles(PAPER);
  await expect(page.getByText(/^Added: sample\.png/)).toHaveCount(2);
  await page.getByRole("button", { name: "Send for a check" }).click();
  await expect(page.getByText("We have the papers")).toBeVisible();

  await check(page, "Car: Jaguar XE, XX 00 ZZ 0001", "Check passed");
  await expect(page.getByText("This car is approved")).toBeVisible();
  await page.goto(search(60, 62));
  await expect(page.getByRole("link", { name: "BMW 3 Series" })).toBeVisible();
  // The business itself is still being checked.
  await expect(page.getByRole("link", { name: "Jaguar XE" })).toBeHidden();
  await check(page, "Partner: Aziz Cars", "Check passed");
  await expect(page.getByRole("link", { name: "Jaguar XE" })).toBeVisible();
});

test("blocked days hide a car from customers until they are free again", async ({ page }) => {
  await page.goto("/providers/vehicles/vehicle-17/availability");
  await actAs(page, "Partner: Asha Verma");
  // Two months ahead, where no sample booking is.
  for (let i = 0; i < 2; i++) await page.getByRole("button", { name: "Next" }).first().click();
  const days = page.getByRole("grid").getByRole("button");
  // The 10th and the 11th.
  await days.nth(9).click();
  await days.nth(10).click();
  await page.getByRole("button", { name: "Block these days" }).click();
  const free = page.getByRole("button", { name: /^Free \d/ });
  await expect(free).toBeVisible();

  const month = new Date(`${day(0).slice(0, 7)}-01T00:00:00Z`);
  month.setUTCMonth(month.getUTCMonth() + 2);
  const at = (date: string) => `${month.toISOString().slice(0, 7)}-${date}T10%3A00`;
  const link = `/self-drive?start=${at("10")}&end=${at("12")}&type=PREMIUM`;
  await page.goto(link);
  await expect(page.getByRole("link", { name: "BMW 3 Series" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Mercedes C-Class" })).toBeHidden();

  await page.goto("/providers/vehicles/vehicle-17/availability");
  await free.click();
  await expect(page.getByText("You haven't blocked any days.")).toBeVisible();
  await page.goto(link);
  await expect(page.getByRole("link", { name: "Mercedes C-Class" })).toBeVisible();
});

test("a rental earns money for the partner when it is finished", async ({ page }) => {
  await page.goto("/providers/dashboard");
  await actAs(page, "Partner: Asha Verma");
  await page.getByRole("link", { name: "Open booking" }).click();
  await expect(page.getByText("You will earn about")).toBeVisible();
  const id = page.url().split("/").at(-1) ?? "";
  await inDemoControls(page, async (panel) => {
    for (let i = 0; i < 3; i++) {
      await panel.getByLabel("Move a booking to its next state").selectOption(id);
      await panel.getByRole("button", { name: "Move forward" }).click();
    }
  });
  await expect(page.getByText("You earned")).toBeVisible();
  // It came back late. That charge is for the partner.
  await expect(page.getByText("Late return, fuel and damage")).toBeVisible();
  await page.goto("/providers/earnings");
  await expect(page.getByRole("table", { name: "Earnings by booking" }).getByRole("row", { name: /^Self-drive Maruti Swift, XX 00 CR 0001/ })).toBeVisible();
});

test("customers are kept out, and the way back works after the login", async ({ page }) => {
  await page.goto("/providers/drivers");
  await page.getByRole("main").getByRole("link", { name: "Log in" }).click();
  await logInAs(page, "partner1@example.com");
  await expect(page.getByRole("link", { name: "Arjun Das" })).toBeVisible();
  await actAs(page, "Customer: Priya Sharma");
  await expect(page.getByText("You're logged in as Priya Sharma")).toBeVisible();
  await page.getByRole("button", { name: "Use another account" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Partner log in" })).toBeVisible();
});
