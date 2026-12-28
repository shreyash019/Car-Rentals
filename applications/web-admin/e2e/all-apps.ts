import { expect, test as base, type Locator, type Page } from "@playwright/test";

const APPS = { providers: "http://localhost:3111", admin: "http://localhost:3105" };

/**
 * The customer app forwards /providers and /admin to the other apps. Those addresses are fixed in its build, and belong to
 * the dev servers, so the browser forwards to the test servers instead.
 */
export const test = base.extend({
  context: async ({ context }, runTest) => {
    for (const [zone, app] of Object.entries(APPS)) {
      await context.route(new RegExp(`^[a-z]+://[^/]+/${zone}(/|\\?|$)`), async (route) => {
        const { pathname, search } = new URL(route.request().url());
        try {
          await route.fulfill({ response: await route.fetch({ url: `${app}${pathname}${search}` }) });
        } catch {
          // The page was left before the answer came. If the page still needs it, the test fails there.
          await route.abort().catch(() => undefined);
        }
      });
    }
    await runTest(context);
  },
});
export { expect };

/** Opens the demo controls, does something there, and closes them again. */
export async function inDemoControls(page: Page, action: (panel: Locator) => Promise<unknown>) {
  await page.getByRole("button", { name: "Demo controls" }).click();
  const panel = page.getByRole("dialog", { name: "Demo controls" });
  await action(panel);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
}

export const actAs = (page: Page, name: string) => inDemoControls(page, (panel) => panel.getByLabel("Use the site as").selectOption({ label: name }));

/** Messages can lie over the button we need. They close by themselves, but not while the pointer is on them. */
export async function waitForMessagesToClose(page: Page) {
  await page.mouse.move(0, 0);
  await expect(page.getByRole("region", { name: "Notifications" }).getByRole("listitem")).toHaveCount(0);
}

/** Through the menu, which is a button on a phone. */
export async function openFromMenu(page: Page, name: string) {
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  if (await menu.isVisible()) await menu.click();
  await page.getByRole("navigation", { name: "Main menu" }).getByRole("link", { name, exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name, exact: true })).toBeVisible();
}

const DAY_MS = 24 * 3_600_000;
/** e.g. "2027-02-25" in the city. */
export const day = (days: number) => new Date(Date.now() + 5.5 * 3_600_000 + days * DAY_MS).toISOString().slice(0, 10);
