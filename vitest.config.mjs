import { defineConfig } from "vitest/config";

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
    ],
  },
});
