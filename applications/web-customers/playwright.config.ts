import { defineConfig } from "@playwright/test";

const PORT = 3101;

/** Runs on the production build. Use `task test:e2e`, which builds first. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
    { name: "phone", use: { viewport: { width: 360, height: 740 } } },
    // The engine of Safari, on an iPhone-sized screen. Only the main trips.
    { name: "safari", grep: /@main/, use: { browserName: "webkit", viewport: { width: 390, height: 844 } } },
  ],
  webServer: { command: `pnpm start -p ${PORT}`, url: `http://localhost:${PORT}`, reuseExistingServer: !process.env.CI },
});
