import { expect, test, type Page } from "@playwright/test";
import { heading, readToTheEnd } from "./helpers";

const story = (page: Page) => page.getByRole("region", { name: "How it works" });
const steps = (page: Page) => story(page).getByRole("listitem");
/** How many steps people can see. The others are see-through until the car gets there. */
const countSeen = (page: Page) => steps(page).evaluateAll((all) => all.filter((step) => getComputedStyle(step).opacity === "1").length);
const scrollBy = (page: Page, screens: number) => page.evaluate((part) => window.scrollBy({ top: window.innerHeight * part, behavior: "instant" }), screens);
const topOf = (page: Page) => heading(page, "How it works").evaluate((title) => Math.round(title.getBoundingClientRect().top));

/** Scrolls until the story stands in the middle between the header and the end of the screen, where the page waits. */
async function openStory(page: Page) {
  await page.goto("/");
  await expect.poll(() => countSeen(page)).toBe(0);
  await story(page).evaluate((section) => {
    const { top, height } = section.getBoundingClientRect();
    window.scrollBy({ top: top - (64 + document.documentElement.clientHeight - height) / 2, behavior: "instant" });
  });
}

test("the car stops at each step while the page scrolls, and then the page goes on", { tag: "@main" }, async ({ page }) => {
  const pageHeight = () => page.evaluate(() => document.documentElement.scrollHeight);
  await openStory(page);
  const top = await topOf(page);
  const longPage = await pageHeight();
  for (const seen of [1, 2, 3]) {
    await scrollBy(page, seen === 1 ? 0.33 : 0.4);
    await expect.poll(() => countSeen(page)).toBe(seen);
    expect(Math.abs((await topOf(page)) - top), `the page waits at step ${seen}`).toBeLessThan(2);
  }
  // The road for the trip is gone without a jump, so the way up is normal.
  await expect.poll(pageHeight).toBeLessThan(longPage - 500);
  expect(Math.abs((await topOf(page)) - top)).toBeLessThan(2);
  await scrollBy(page, -0.1);
  expect(await topOf(page)).toBeGreaterThan(top + 40);
  expect(await countSeen(page)).toBe(3);

  // On the way out nothing changes. Once it is out, it is ready to play again.
  const leave = (pixels: number) =>
    story(page).evaluate((section, left) => window.scrollBy({ top: section.getBoundingClientRect().top - (window.innerHeight - left), behavior: "instant" }), pixels);
  await leave(80);
  await page.waitForTimeout(300);
  expect(await countSeen(page)).toBe(3);
  await leave(-20);
  await expect.poll(() => countSeen(page)).toBe(0);
});

test("the story is only as high as its content, with the next part right below it", async ({ page }) => {
  await openStory(page);
  await scrollBy(page, 0.2);
  const gap = await story(page).evaluate((section) => (section.nextElementSibling?.getBoundingClientRect().top ?? NaN) - section.getBoundingClientRect().bottom);
  expect(Math.abs(gap)).toBeLessThan(1);
  // Nothing but the normal space of a section above the title and below the last step.
  const space = await story(page).evaluate((section) => {
    const frame = section.getBoundingClientRect();
    const normal = parseFloat(getComputedStyle(section.firstElementChild ?? section).paddingTop);
    return {
      normal,
      above: section.querySelector("h2")!.getBoundingClientRect().top - frame.top - normal,
      below: frame.bottom - section.querySelector("ol")!.getBoundingClientRect().bottom - normal,
    };
  });
  expect(space.normal).toBeLessThanOrEqual(64);
  expect(Math.abs(space.above)).toBeLessThan(1);
  expect(Math.abs(space.below)).toBeLessThan(1);
});

test("the Tab key ends the trip, so the next link comes into view", async ({ page }) => {
  await openStory(page);
  await scrollBy(page, 0.2);
  await story(page).evaluate((section) => {
    section.tabIndex = -1;
    section.focus({ preventScroll: true });
  });
  await page.keyboard.press("Tab");
  await expect.poll(() => countSeen(page)).toBe(3);
  await expect(page.locator(":focus")).toBeInViewport();
});

test("the cars in the footer wait at the red light, and people can stop them", async ({ page }) => {
  await page.goto("/help");
  const stop = page.getByRole("button", { name: "Stop the cars" });
  await stop.scrollIntoViewIfNeeded();
  const places = () => page.locator("[data-traffic-car]").evaluateAll((cars) => cars.map((car) => Math.round(car.getBoundingClientRect().left)).join());
  const start = await places();
  await expect.poll(places).not.toBe(start);
  await expect(page.locator('[data-light="red"]')).toBeAttached({ timeout: 15_000 });
  await stop.click();
  const stopped = await places();
  await page.waitForTimeout(500);
  expect(await places()).toBe(stopped);
  await page.getByRole("button", { name: "Let the cars drive" }).click();
  await expect.poll(places, { timeout: 10_000 }).not.toBe(stopped);
});

test("people who want less motion see all steps at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(heading(page, "Common questions")).toBeVisible();
  expect(await countSeen(page)).toBe(3);
});

test("parts of the home page load when someone comes near", async ({ page }) => {
  await page.goto("/");
  await expect(heading(page, "Offers")).toBeVisible();
  const code = page.getByText("SAMPLE10");
  await page.waitForTimeout(1500);
  await expect(code).toHaveCount(0);
  await readToTheEnd(page);
  await expect(code).toBeVisible();
});
