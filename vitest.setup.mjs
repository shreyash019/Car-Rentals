import { cleanup } from "@testing-library/react";
import { afterEach } from "vitest";

afterEach(cleanup);

// jsdom has no CSS.escape, which React Aria needs to open overlays.
globalThis.CSS ??= {};
globalThis.CSS.escape ??= (value) => String(value).replace(/[^\w-]/g, "\\$&");
