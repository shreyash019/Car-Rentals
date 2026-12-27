import { expect, type Locator, type Page } from "@playwright/test";

/** Opens the demo controls, does something there, and closes them again. */
export async function inDemoControls(page: Page, action: (panel: Locator) => Promise<unknown>) {
  await page.getByRole("button", { name: "Demo controls" }).click();
  const panel = page.getByRole("dialog", { name: "Demo controls" });
  await action(panel);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
}

export const heading = (page: Page, name: string) => page.getByRole("heading", { name });

/** On the login page. */
export async function logInWithSample(page: Page) {
  await page.getByRole("button", { name: "Fill in a sample login" }).click();
  await page.locator("form").getByRole("button", { name: "Log in" }).click();
}

/** For `inDemoControls`: the newest booking goes to its next state. */
export const moveForward = (panel: Locator) => panel.getByRole("button", { name: "Move forward" }).click();
