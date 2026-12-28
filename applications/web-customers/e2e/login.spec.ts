import { expect, test, type Page } from "@playwright/test";

async function logIn(page: Page) {
  await page.getByRole("banner").getByRole("link", { name: "Log in" }).click();
  await expect(page.getByLabel(/^Password/)).toHaveValue("");
  await page.getByLabel(/^Email/).fill("priya@example.com");
  await page.getByLabel(/^Password/).fill("Demo@1234");
  await page.locator("form").getByRole("button", { name: "Log in" }).click();
}

// Next.js keeps visited pages in memory, so every form must also work the second time.
test("log in, log out and log in again without reloading", { tag: "@main" }, async ({ page }) => {
  await page.goto("/");
  for (let round = 0; round < 2; round++) {
    await logIn(page);
    await page.getByRole("button", { name: "Priya" }).click();
    await page.getByRole("menuitem", { name: "Log out" }).click();
    await expect(page.getByRole("banner").getByRole("link", { name: "Log in" })).toBeVisible();
  }
});
