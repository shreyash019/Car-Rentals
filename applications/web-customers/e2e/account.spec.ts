import { expect, test } from "@playwright/test";
import { heading, logInWithSample } from "./helpers";

// Next.js keeps earlier pages in the document, hidden. `getByRole` skips them.

test("a customer finds a past booking in the list", async ({ page }) => {
  await page.goto("/bookings?tab=past&mode=SELF_DRIVE");
  await page.getByRole("main").getByRole("link", { name: "Log in" }).click();
  await logInWithSample(page);
  // The choices survive the login.
  await expect(page).toHaveURL(/\/bookings\?tab=past&mode=SELF_DRIVE$/);
  await expect(page.getByRole("tab", { name: /^Past/ })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("tab", { name: /^Upcoming/ }).click();
  await expect(page).toHaveURL(/tab=upcoming/);
  await page.getByRole("tab", { name: /^Past/ }).click();
  await expect(page).toHaveURL(/tab=past/);
  await page.getByRole("tabpanel").getByRole("link", { name: "Self-drive" }).first().click();
  await expect(page).toHaveURL(/\/bookings\/booking-\d+$/);
  await page.goBack();
  await expect(page).toHaveURL(/tab=past&mode=SELF_DRIVE$/);
});

test("a customer changes the profile, and the header follows", async ({ page }) => {
  await page.goto("/login?next=%2Faccount");
  await logInWithSample(page);
  await expect(heading(page, "Your profile")).toBeVisible();
  await page.getByLabel("Full name").fill("Asha Rao");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Your profile is saved")).toBeVisible();
  await expect(page.getByRole("banner").getByRole("button", { name: /Asha/ })).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Full name")).toHaveValue("Asha Rao");
});

test("a customer reads messages, and the number in the header goes away", async ({ page }) => {
  await page.goto("/login?next=%2Faccount%2Fnotifications");
  await logInWithSample(page);
  const account = page.getByRole("banner").getByRole("button", { name: /new messages/ });
  await expect(account).toBeVisible();
  await page.getByRole("button", { name: "Mark all as read" }).click();
  await expect(page.getByText("You have read everything.")).toBeVisible();
  await expect(account).toBeHidden();
  await page.getByRole("switch", { name: /^SMS/ }).focus();
  await page.keyboard.press("Space");
  await expect(page.getByText("Your choice is saved")).toBeVisible();
  await page.reload();
  await expect(page.getByRole("switch", { name: /^SMS/ })).toBeChecked();
});

test("the sign-up form leads to the policies without losing what was typed", async ({ page, context }) => {
  await page.goto("/register");
  await page.getByLabel("Full name").fill("Asha Rao");
  const [policy] = await Promise.all([context.waitForEvent("page"), page.getByRole("main").getByRole("link", { name: "Privacy Policy" }).click()]);
  await expect(policy.getByRole("heading", { name: "Privacy Policy" })).toBeVisible();
  await expect(page.getByLabel("Full name")).toHaveValue("Asha Rao");
});
