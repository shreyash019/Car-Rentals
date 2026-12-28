import type { Page } from "@playwright/test";

/** On the login page, with a sample account. */
export async function logInAs(page: Page, email: string): Promise<void> {
  await page.getByLabel(/^Email/).fill(email);
  await page.getByLabel(/^Password/).fill("Demo@1234");
  await page.locator("form").getByRole("button", { name: "Log in" }).click();
}

// Accessibility checks for the browser tests. They find common mistakes, not every one.

const NEEDS_NAME = "button|link|textbox|searchbox|spinbutton|combobox|checkbox|radio|switch|slider|tab|menuitem|img|dialog";
const WITHOUT_NAME = new RegExp(`^\\s*- '?(?:${NEEDS_NAME})(?! ")(?=$|:| \\[)`);

/** Names and headings, as a screen reader gets them. */
function checkOutline(outline: string): string[] {
  const lines = outline.split("\n");
  const nameless = lines.filter((line) => WITHOUT_NAME.test(line)).map((line) => `no name: ${line.trim()}`);
  const levels = lines.flatMap((line) => /- '?heading .*\[level=(\d)\]/.exec(line)?.[1] ?? []).map(Number);
  const mainHeadings = levels.filter((level) => level === 1).length;
  const jumps = levels.filter((level, i) => level > (levels[i - 1] ?? 0) + 1).map((level) => `a heading of level ${level} skips a level`);
  return [...nameless, ...(mainHeadings === 1 ? [] : [`${mainHeadings} main headings`]), ...jumps];
}

/** Runs in the browser: weak colors, links that look like text, and sideways scroll. */
function checkLooks(): string[] {
  type Color = [red: number, green: number, blue: number, alpha: number];
  const problems = new Set<string>();
  const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  const known = new Map<string, Color>();
  const toColor = (css: string): Color => {
    const color = known.get(css);
    if (color || !pen) return color ?? [0, 0, 0, 0];
    pen.clearRect(0, 0, 1, 1);
    pen.fillStyle = css;
    pen.fillRect(0, 0, 1, 1);
    const [red = 0, green = 0, blue = 0, alpha = 0] = pen.getImageData(0, 0, 1, 1).data;
    known.set(css, [red, green, blue, alpha / 255]);
    return [red, green, blue, alpha / 255];
  };
  const mix = (top: Color, below: Color): Color => {
    const part = (i: 0 | 1 | 2) => top[i] * top[3] + below[i] * (1 - top[3]);
    return [part(0), part(1), part(2), 1];
  };
  const light = ([red, green, blue]: Color) => {
    const part = (value: number) => (value / 255 <= 0.04045 ? value / 255 / 12.92 : ((value / 255 + 0.055) / 1.055) ** 2.4);
    return 0.2126 * part(red) + 0.7152 * part(green) + 0.0722 * part(blue);
  };
  /** Undefined over a picture: the color there isn't known. */
  const colorBehind = (element: Element | null): Color | undefined => {
    if (!element) return [255, 255, 255, 1];
    const { backgroundImage, backgroundColor } = getComputedStyle(element);
    if (backgroundImage !== "none") return undefined;
    const color = toColor(backgroundColor);
    if (color[3] === 1) return color;
    const below = colorBehind(element.parentElement);
    return below && mix(color, below);
  };

  const texts = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (texts.nextNode()) {
    const element = texts.currentNode.parentElement;
    const text = texts.currentNode.textContent?.trim();
    if (!element || !text || !element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    if (element.closest(":disabled, [aria-disabled=true], [aria-hidden=true], script, style, noscript, svg")) continue;
    const style = getComputedStyle(element);
    const behind = colorBehind(element);
    if (!behind || element.getBoundingClientRect().width <= 1) continue;
    const [a, b] = [light(mix(toColor(style.color), behind)), light(behind)];
    const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = parseFloat(style.fontSize);
    const isLarge = size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700);
    if (contrast < (isLarge ? 3 : 4.5)) problems.add(`weak color (${contrast.toFixed(2)}): ${text.slice(0, 40)}`);
  }

  for (const link of document.querySelectorAll("p a")) {
    const isInText = link.textContent?.trim() !== link.closest("p")?.textContent?.trim();
    if (isInText && link.checkVisibility() && !getComputedStyle(link).textDecorationLine.includes("underline")) {
      problems.add(`a link in a text without a line: ${link.textContent}`);
    }
  }
  if (document.documentElement.scrollWidth > window.innerWidth) problems.add("scrolls sideways");
  return [...problems];
}

/** Everything wrong with the open page. Empty is good. */
export async function findAccessibilityProblems(page: Page): Promise<string[]> {
  return [...checkOutline(await page.locator("body").ariaSnapshot()), ...(await page.evaluate(checkLooks))];
}

type Stop = { name: string; look: string; isCovered: boolean };

/** Presses Tab through the page: every stop must look different with the focus on it, and nothing may cover it. */
export async function findKeyboardProblems(page: Page, stops = 40): Promise<string[]> {
  const problems = new Set<string>();
  let last: Stop | undefined;
  for (let i = 0; i <= stops; i++) {
    await page.keyboard.press("Tab");
    // Colors and shadows change slowly.
    await page.waitForTimeout(200);
    const { stop, lastLook } = await page.evaluate(() => {
      const PARTS = "data-e2e-focused";
      const look = (parts: Element[]) =>
        parts
          .flatMap((part) => [getComputedStyle(part), getComputedStyle(part, "::after")])
          .map((s) => `${s.outlineStyle} ${s.outlineWidth} ${s.boxShadow}`)
          .join();
      const lastParts = [...document.querySelectorAll(`[${PARTS}]`)];
      const lastLook = look(lastParts);
      for (const part of lastParts) part.removeAttribute(PARTS);

      const element = document.activeElement;
      if (!element || element === document.body) return { lastLook };
      // Hidden inputs, e.g. of radio buttons, show the focus on the label around them.
      const shown = element.getBoundingClientRect().width > 4 ? element : (element.closest("label") ?? element.parentElement ?? element);
      for (const part of [element, shown, shown.parentElement]) part?.setAttribute(PARTS, "");
      const { left, top, width, height } = shown.getBoundingClientRect();
      const onTop = document.elementFromPoint(left + width / 2, top + height / 2);
      return {
        lastLook,
        stop: {
          name: (element.getAttribute("aria-label") || element.textContent?.trim() || element.id || element.tagName).slice(0, 40),
          look: look([...document.querySelectorAll(`[${PARTS}]`)]),
          isCovered: !onTop || !(shown.contains(onTop) || onTop.contains(shown)),
        },
      };
    });
    if (last && last.look === lastLook) problems.add(`no visible focus: ${last.name}`);
    if (!stop) break;
    if (stop.isCovered) problems.add(`covered: ${stop.name}`);
    last = stop;
  }
  return [...problems];
}
