import type { Page } from "@playwright/test";
import { findAccessibilityProblems, findKeyboardProblems } from "@car-rentals/web-kit/e2e";
import { actAs, expect, test } from "./both-apps";

const PAGES = {
  "Not logged in": ["/providers", "/providers/login", "/providers/onboarding"],
  "Partner: Asha Verma": [
    "/providers/dashboard",
    "/providers/vehicles",
    "/providers/vehicles/new",
    "/providers/vehicles/vehicle-1",
    "/providers/vehicles/vehicle-1/availability",
    "/providers/drivers",
    "/providers/drivers/driver-1",
    "/providers/bookings",
    "/providers/earnings",
    "/providers/documents",
    "/providers/settings",
    "/providers/roles",
  ],
  "Driver: Arjun Das": ["/providers/driver", "/providers/driver/trips", "/providers/driver/earnings", "/providers/driver/documents", "/providers/roles"],
};

/** Opens the page and waits for the data. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("status").filter({ hasText: "Loading…" }).filter({ visible: true })).toHaveCount(0);
}

for (const theme of ["light", "dark"]) {
  test(`everyone can read and use the pages, ${theme}`, async ({ page }) => {
    await page.addInitScript((mode) => localStorage.setItem("theme-mode", mode), theme);
    for (const [user, paths] of Object.entries(PAGES)) {
      await page.goto("/providers");
      await actAs(page, user);
      for (const path of paths) {
        await open(page, path);
        expect.soft(await findAccessibilityProblems(page), path).toEqual([]);
      }
    }
  });
}

test("the keyboard reaches everything, and the focus is always visible", async ({ page }) => {
  await page.goto("/providers");
  await actAs(page, "Partner: Asha Verma");
  for (const path of ["/providers/vehicles", "/providers/vehicles/new"]) {
    await open(page, path);
    expect.soft(await findKeyboardProblems(page), path).toEqual([]);
  }
  await actAs(page, "Driver: Arjun Das");
  await open(page, "/providers/driver/trips");
  expect.soft(await findKeyboardProblems(page), "/providers/driver/trips").toEqual([]);
});
