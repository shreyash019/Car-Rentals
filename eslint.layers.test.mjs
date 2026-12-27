import { ESLint } from "eslint";
import { describe, expect, it } from "vitest";

const app = new ESLint({ cwd: `${import.meta.dirname}/applications/web-customers` });
const packages = new ESLint({ cwd: import.meta.dirname });

async function brokenRules(eslint, filePath, code) {
  const [result] = await eslint.lintText(code, { filePath });
  return (result?.messages ?? [])
    .map((m) => m.ruleId)
    .filter((rule) => rule === null || /no-restricted/.test(rule));
}

const IMPORTS = "@typescript-eslint/no-restricted-imports";
const VIEW = "features/x/views/a.tsx";
const HOOK = "features/x/hooks/use-a.ts";

describe("layer rules", { timeout: 60_000 }, () => {
  it.each([
    ["a view using state", VIEW, `import { useState } from "react"; export const A = () => useState(1);`, IMPORTS],
    ["a view using a service", VIEW, `import { formatDate } from "@car-rentals/core"; formatDate("");`, IMPORTS],
    ["a view calling a hook", VIEW, `import * as ui from "@car-rentals/ui"; ui.useField({});`, "no-restricted-syntax"],
    ["a view working out a date", VIEW, `export const a = () => new Date();`, "no-restricted-syntax"],
    ["a view reading storage", VIEW, `export const a = () => localStorage.getItem("a");`, "no-restricted-globals"],
    ["a hook using a mock", HOOK, `import { mockGateways } from "@car-rentals/mock-backend"; mockGateways;`, IMPORTS],
    ["a hook using a gateway", HOOK, `import { gateways } from "@/lib/gateways"; gateways;`, IMPORTS],
    ["a hook returning JSX", "features/x/hooks/use-a.tsx", `export const useA = () => <p />;`, "no-restricted-syntax"],
    ["a page loading data", "app/x/page.tsx", `import { services } from "@/lib/services"; services;`, IMPORTS],
    ["a deep feature import", "app/x/page.tsx", `import { A } from "@/features/x/views/a"; A;`, IMPORTS],
    ["another app", HOOK, `import { a } from "../../../../web-admin/lib/a"; a;`, IMPORTS],
  ])("blocks %s", async (_, file, code, rule) => {
    expect(await brokenRules(app, file, code)).toContain(rule);
  });

  it.each([
    ["a normal view", VIEW, `import type { ReactNode } from "react"; import type { PriceView } from "@car-rentals/core"; import { Card } from "@car-rentals/ui"; export const A = ({ a }: { a: ReactNode; p: PriceView }) => <Card>{a}</Card>;`],
    ["a hook with a service", HOOK, `import { useState } from "react"; import { services } from "@/lib/services"; export const useA = () => useState(services);`],
    ["a page with a container", "app/x/page.tsx", `import { A } from "@/features/x"; export default function Page() { return <A />; }`],
    ["the gateway file", "lib/gateways.ts", `import { mockGateways } from "@car-rentals/mock-backend"; export const g = mockGateways;`],
  ])("allows %s", async (_, file, code) => {
    expect(await brokenRules(app, file, code)).toEqual([]);
  });

  it.each([
    ["React in core", "packages/core/src/a.ts", `import { useState } from "react"; useState;`, IMPORTS],
    ["browser storage in core", "packages/core/src/a.ts", `localStorage.clear();`, "no-restricted-globals"],
    ["core in contracts", "packages/contracts/src/a.ts", `import { a } from "@car-rentals/core"; a;`, IMPORTS],
  ])("blocks %s", async (_, file, code, rule) => {
    expect(await brokenRules(packages, file, code)).toContain(rule);
  });
});
