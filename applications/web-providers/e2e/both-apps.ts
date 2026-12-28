import { expect, test as base, type Locator, type Page } from "@playwright/test";

const PARTNER_APP = "http://localhost:3111";

/**
 * The customer app forwards /providers to the partner app. That address is fixed in its build, and belongs to the
 * dev server, so the browser forwards to the test server instead.
 */
export const test = base.extend({
  context: async ({ context }, runTest) => {
    await context.route(/\/providers(\/|\?|$)/, async (route) => {
      const { pathname, search } = new URL(route.request().url());
      try {
        await route.fulfill({ response: await route.fetch({ url: `${PARTNER_APP}${pathname}${search}` }) });
      } catch {
        // The page was left before the answer came. If the page still needs it, the test fails there.
        await route.abort().catch(() => undefined);
      }
    });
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

/** An admin checks something. The demo controls can do it too, without another login. */
export const check = (page: Page, name: string, result: "Check passed" | "Check failed") =>
  inDemoControls(page, async (panel) => {
    await panel.getByLabel("Partner, driver or car to check").selectOption({ label: name });
    await panel.getByRole("button", { name: result }).click();
  });

const DAY_MS = 24 * 3_600_000;
/** e.g. "2027-02-25" in the city. */
export const day = (days: number) => new Date(Date.now() + 5.5 * 3_600_000 + days * DAY_MS).toISOString().slice(0, 10);
