import { defineConfig } from "@playwright/test";

const CUSTOMERS = 3101;
const PARTNERS = 3111;
const ADMIN = 3105;
const reuseExistingServer = !process.env.CI;

/** Runs on the production builds of all three apps. Use `task test:e2e`, which builds first. */
export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  timeout: 60_000,
  expect: { timeout: 15_000 },
  reporter: "list",
  // One address for all apps, as for real users, so they share the sample data. See e2e/all-apps.ts.
  use: { baseURL: `http://localhost:${CUSTOMERS}`, trace: "retain-on-failure" },
  projects: [
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
    { name: "phone", use: { viewport: { width: 360, height: 740 } } },
    // The engine of Safari, on an iPhone-sized screen. Only the main trips.
    { name: "safari", grep: /@main/, use: { browserName: "webkit", viewport: { width: 390, height: 844 } } },
  ],
  webServer: [
    { command: `pnpm start -p ${CUSTOMERS}`, cwd: "../web-customers", url: `http://localhost:${CUSTOMERS}`, reuseExistingServer },
    { command: `pnpm start -p ${PARTNERS}`, cwd: "../web-providers", url: `http://localhost:${PARTNERS}/providers`, reuseExistingServer },
    { command: `pnpm start -p ${ADMIN}`, url: `http://localhost:${ADMIN}/admin`, reuseExistingServer },
  ],
});
