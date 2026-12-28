import type { Page } from "@playwright/test";
import { findAccessibilityProblems, findKeyboardProblems } from "@car-rentals/web-kit/e2e";
import { actAs, expect, test } from "./all-apps";

const ADMIN_PAGES = [
  "/admin",
  "/admin/partners/verify",
  "/admin/partners/accounts",
  "/admin/partners/accounts/partner-1",
  "/admin/drivers",
  "/admin/customers",
  "/admin/customers/user-1",
  "/admin/vehicles",
  "/admin/vehicles/vehicle-1",
  "/admin/bookings",
  "/admin/bookings/booking-3",
  "/admin/earnings",
  "/admin/payments",
  "/admin/deposits",
  "/admin/pricing",
  "/admin/centres",
  "/admin/centres/centre-1",
  "/admin/offers",
  "/admin/support",
  "/admin/support/problem-2",
  "/admin/audit",
  "/admin/partners/verify/partner-5",
  "/admin/roles",
];

/** Opens the page and waits for the data. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Loading…" }).filter({ visible: true })).toHaveCount(0);
}

for (const theme of ["light", "dark"]) {
  test(`everyone can read and use the pages, ${theme}`, async ({ page }) => {
    await page.addInitScript((mode) => localStorage.setItem("theme-mode", mode), theme);
    await page.goto("/admin/login");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect.soft(await findAccessibilityProblems(page), "/admin/login").toEqual([]);
    await actAs(page, "Admin: Maya Pinto");
    for (const path of ADMIN_PAGES) {
      await open(page, path);
      expect.soft(await findAccessibilityProblems(page), path).toEqual([]);
    }
    await page.goto("/");
    await actAs(page, "Centre staff: Rahul Sen");
    await open(page, "/admin/centre-desk");
    expect.soft(await findAccessibilityProblems(page), "/admin/centre-desk").toEqual([]);
  });
}

test("the keyboard reaches everything, and the focus is always visible", async ({ page }) => {
  await page.goto("/");
  await actAs(page, "Admin: Maya Pinto");
  for (const path of ["/admin/bookings", "/admin/pricing"]) {
    await open(page, path);
    expect.soft(await findKeyboardProblems(page), path).toEqual([]);
  }
});
