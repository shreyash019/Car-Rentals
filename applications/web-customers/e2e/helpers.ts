import { expect, type Locator, type Page } from "@playwright/test";
import { logInAs } from "@car-rentals/web-kit/e2e";

/** Opens the demo controls, does something there, and closes them again. */
export async function inDemoControls(page: Page, action: (panel: Locator) => Promise<unknown>) {
  await page.getByRole("button", { name: "Demo controls" }).click();
  const panel = page.getByRole("dialog", { name: "Demo controls" });
  await action(panel);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
}

/** Scrolls down like a reader, because the parts of the home page load when someone comes near. */
export async function readToTheEnd(page: Page) {
  await page.evaluate(async () => {
    const isAtEnd = () => window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
    for (let i = 0; i < 60 && !isAtEnd(); i++) {
      window.scrollBy({ top: window.innerHeight / 2, behavior: "instant" });
      await new Promise((resolve) => setTimeout(resolve, 60));
    }
  });
}

export const heading = (page: Page, name: string) => page.getByRole("heading", { name });

/** On the login page. */
export const logInWithSample = (page: Page) => logInAs(page, "priya@example.com");

/** For `inDemoControls`: the newest booking goes to its next state. */
export const moveForward = (panel: Locator) => panel.getByRole("button", { name: "Move forward" }).click();

const MAP_SERVER = "https://tiles.openfreemap.org/**";
export const MAP_FAILED = /The map couldn't load/;

/** A tiny map style, so tests never need the internet. */
const STYLE = {
  version: 8,
  sources: { roads: { type: "geojson", data: { type: "FeatureCollection", features: [] }, attribution: "© OpenStreetMap" } },
  layers: [
    { id: "land", type: "background" },
    { id: "roads", type: "line", source: "roads" },
  ],
};

export const useSampleMap = (page: Page) => page.route(MAP_SERVER, (route) => route.fulfill({ json: STYLE }));
export const breakMapServer = (page: Page) => page.route(MAP_SERVER, (route) => route.abort());
