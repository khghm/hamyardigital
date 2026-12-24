import { defineConfig, devices } from "@playwright/test";

const BASE_URL = process.env.E2E_BASE_URL || "http://127.0.0.1:3300";

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: false,
  workers: 1,
  // next dev compiles routes on demand; a compile that overlaps a request can cause a transient 5xx.
  // Retries absorb that dev-only flake (the HTML report marks retried tests). Slow CI runners hit it more often.
  retries: process.env.CI ? 2 : 1,
  timeout: 120_000,
  expect: { timeout: 15_000 },
  reporter: [["list"], ["html", { outputFolder: "playwright-report", open: "never" }]],
  use: {
    baseURL: BASE_URL,
    locale: "fa-IR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    actionTimeout: process.env.CI ? 45_000 : 20_000,
  },
  projects: [
    {
      name: "desktop-chromium",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 1000 } },
      testIgnore: /mobile\.spec\.ts/,
    },
    {
      name: "mobile-chromium",
      use: { ...devices["Pixel 7"], viewport: { width: 390, height: 844 } },
      testMatch: /mobile\.spec\.ts/,
    },
  ],
  webServer: {
    command: "RATE_LIMIT_FACTOR=50 npm run dev",
    url: `${BASE_URL}/api/health`,
    reuseExistingServer: true,
    timeout: 180_000,
  },
});
