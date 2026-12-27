import { describe, expect, it } from "vitest";
import { safeNext, withNext } from "./safe-next";

describe("the page after login", () => {
  it("keeps pages of this site", () => {
    expect(safeNext("/cab?pickup=station&drop=market")).toBe("/cab?pickup=station&drop=market");
  });
  it.each([null, "", "cab", "https://example.com", "//example.com", "/\\example.com", "/\t/example.com", "javascript:alert(1)"])(
    "goes home for %j",
    (next) => expect(safeNext(next)).toBe("/"),
  );
  it("is added to links only when needed", () => {
    expect(withNext("/login", "/")).toBe("/login");
    expect(withNext("/login", "/cab?a=1")).toBe("/login?next=%2Fcab%3Fa%3D1");
    expect(withNext("/verify?id=1", "/cab")).toBe("/verify?id=1&next=%2Fcab");
  });
});
