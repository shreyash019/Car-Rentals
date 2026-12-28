import type { Page } from "@playwright/test";
import { actAs, expect, test } from "./all-apps";

/** The sample cab trip that is finished but not paid. Ravi drove it for Asha. */
const TRIP = "/bookings/booking-40";
const money = (page: Page) => page.getByRole("region", { name: "Money", exact: true });

test("one payment moves the money of the partner and the platform, but not of the driver", { tag: "@main" }, async ({ page }) => {
  const read = async (person: string, path: string) => {
    await actAs(page, person);
    await page.goto(path);
    await expect(money(page)).toBeVisible();
    return money(page).innerText();
  };
  await page.goto("/");
  const partner = await read("Partner: Asha Verma", "/providers/earnings");
  const ravi = page.getByRole("table", { name: "Pay for your drivers" }).getByRole("row", { name: /Ravi Shetty/ });
  const owed = await ravi.innerText();
  const driver = await read("Driver: Ravi Shetty", "/providers/driver/earnings");

  await actAs(page, "Customer: Nisha Thomas");
  await page.goto(TRIP);
  const pay = page.getByRole("link", { name: /^Pay ₹/ });
  const amount = (await pay.innerText()).replace("Pay ", "");
  await read("Admin: Maya Pinto", "/admin/earnings");
  await expect(money(page)).toContainText(`Pending${amount}`);

  await actAs(page, "Customer: Nisha Thomas");
  await page.goto(TRIP);
  await pay.click();
  await page.getByRole("button", { name: /^Pay ₹/ }).click();
  await expect(page.getByText(`You paid ${amount}`)).toBeVisible();

  await read("Admin: Maya Pinto", "/admin/earnings");
  await expect(money(page)).toContainText("Pending₹0");
  expect(await read("Partner: Asha Verma", "/providers/earnings")).not.toBe(partner);
  expect(await ravi.innerText()).toBe(owed);
  expect(await read("Driver: Ravi Shetty", "/providers/driver/earnings")).toBe(driver);
});
