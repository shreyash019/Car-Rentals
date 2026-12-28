import { expect, test, type Page } from "@playwright/test";
import { findAccessibilityProblems, findKeyboardProblems } from "@car-rentals/web-kit/e2e";
import { logInWithSample, readToTheEnd, useSampleMap } from "./helpers";

const DAY = new Date(Date.now() + 3 * 24 * 3_600_000).toISOString().slice(0, 10);
const PUBLIC_PAGES = [
  "/",
  "/cab",
  "/cab?pickup=station&drop=market",
  "/cab/confirm?pickup=station&drop=market&type=SEDAN",
  `/hourly?pickup=airport&start=${DAY}T10:00&minutes=240&km=40`,
  "/self-drive",
  "/self-drive/vehicle-2",
  "/centres",
  "/centres/centre-2",
  "/offers",
  "/pricing",
  "/help",
  "/privacy",
  "/login",
  "/register",
  "/forgot-password",
  "/no-such-page",
];
/** Sample bookings: 3 is a cab on its way, 6 is finished, 22 is a late self-drive car. */
const OWN_PAGES = [
  "/bookings",
  "/bookings/booking-3",
  "/bookings/booking-3/track",
  "/bookings/booking-22",
  "/bookings/booking-6/receipt",
  "/account",
  "/account/documents",
  "/account/payments",
  "/account/notifications",
  "/account/problems",
  "/account/problems/new",
];

/** Opens the page and waits for the data. */
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  if (path === "/") await readToTheEnd(page);
  await expect(page.getByRole("status").filter({ hasText: "Loading…" }).filter({ visible: true })).toHaveCount(0);
}

test.beforeEach(({ page }) => useSampleMap(page));

for (const theme of ["light", "dark"]) {
  test.describe(theme, () => {
    test.beforeEach(({ page }) => page.addInitScript((mode) => localStorage.setItem("theme-mode", mode), theme));

    test("everyone can read and use the public pages", async ({ page }) => {
      for (const path of PUBLIC_PAGES) {
        await open(page, path);
        expect.soft(await findAccessibilityProblems(page), path).toEqual([]);
      }
    });

    test("everyone can read and use the pages after the login", async ({ page }) => {
      await page.goto("/login");
      await logInWithSample(page);
      await expect(page).not.toHaveURL(/login/);
      for (const path of OWN_PAGES) {
        await open(page, path);
        expect.soft(await findAccessibilityProblems(page), path).toEqual([]);
      }
    });
  });
}

test("the keyboard reaches everything, and the focus is always visible", async ({ page }) => {
  for (const path of ["/", "/cab?pickup=station&drop=market", "/self-drive", "/self-drive/vehicle-2", "/register"]) {
    await open(page, path);
    expect.soft(await findKeyboardProblems(page), path).toEqual([]);
  }
});
