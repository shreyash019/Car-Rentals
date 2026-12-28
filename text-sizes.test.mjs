import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const FOLDERS = ["applications/web-customers", "applications/web-providers", "applications/web-admin", "packages/web-kit/src", "packages/demo-panel/src", "packages/ui-package/src"];
const SKIP = /node_modules|\.next|\.test\.tsx$|e2e/;

const files = FOLDERS.flatMap((folder) =>
  readdirSync(folder, { recursive: true })
    .map((file) => join(folder, file))
    .filter((file) => file.endsWith(".tsx") && !SKIP.test(file)),
);

/** Every piece of code that breaks a rule, with its file. */
const find = (pattern) => files.flatMap((file) => [...readFileSync(file, "utf8").matchAll(pattern)].map(([code]) => `${file}: ${code}`));

/** The rules are in section 3 of packages/ui-package/README.md. */
describe("one text size for each job", () => {
  it("looks at all the code", () => expect(files.length).toBeGreaterThan(200));

  it("uses only the sizes of the brand guide", () => {
    expect(find(/\btext-(xs|sm|base|lg|xl|\dxl|h[4-6]|body-lg|\[[\d.]+(px|r?em)\])(?![\w-])/g)).toEqual([]);
  });

  it("page titles are never made smaller or larger by hand, except the hero of a start page", () => {
    expect(find(/<h1\b[^>]*\btext-(h\d|body|small|caption)\b[^>]*>/g)).toEqual([]);
  });

  it("section titles look like a section (h2) or like an item (text-h3), and items always the same", () => {
    expect(find(/<h2\b[^>]*\btext-(display|h1|h2|body|small|caption)\b[^>]*>/g)).toEqual([]);
    expect(find(/<h3\b[^>]*\btext-(display|h\d|body|small|caption)\b[^>]*>/g)).toEqual([]);
  });
});
