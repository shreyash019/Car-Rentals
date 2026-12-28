import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

/** Tests of one app. They run on the real mock backend, which answers after a short delay. */
const app = (name) => ({
  // Same "@/…" imports as in the app.
  resolve: { alias: { "@": fileURLToPath(new URL(`./applications/${name}`, import.meta.url)) } },
  test: {
    name,
    environment: "jsdom",
    include: [`./applications/${name}/**/*.test.{ts,tsx}`],
    setupFiles: ["./vitest.setup.mjs", "./packages/web-kit/src/testing/setup.ts"],
    testTimeout: 15_000,
  },
});

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "logic",
          environment: "node",
          include: ["packages/{contracts,core,mock-backend,web-kit}/src/**/*.test.ts", "eslint.layers.test.mjs", "text-sizes.test.mjs"],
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
      app("web-customers"),
      app("web-providers"),
      app("web-admin"),
    ],
  },
});
