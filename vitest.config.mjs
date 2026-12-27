import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const WEB_CUSTOMERS = "./applications/web-customers";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "logic",
          environment: "node",
          include: ["packages/{contracts,core,mock-backend}/src/**/*.test.ts", "eslint.layers.test.mjs"],
        },
      },
      {
        test: {
          name: "components",
          environment: "jsdom",
          include: ["packages/{ui-package,demo-panel}/src/**/*.test.tsx"],
          setupFiles: ["./vitest.setup.mjs"],
        },
      },
      {
        // Same "@/…" imports as in the app.
        resolve: { alias: { "@": fileURLToPath(new URL(WEB_CUSTOMERS, import.meta.url)) } },
        test: {
          name: "web-customers",
          environment: "jsdom",
          include: [`${WEB_CUSTOMERS}/**/*.test.{ts,tsx}`],
          setupFiles: ["./vitest.setup.mjs", `${WEB_CUSTOMERS}/test/setup.ts`],
          // Screens run on the real mock backend, which answers after a short delay.
          testTimeout: 15_000,
        },
      },
    ],
  },
});
