import { defineConfig, devices } from "@playwright/test";

const baseURL = process.env.E2E_BASE_URL ?? "http://localhost:3000";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: [["list"]],
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "mocked", testIgnore: /\.live\.spec\.ts$/, use: { ...devices["Desktop Chrome"] } },
    { name: "live", testMatch: /\.live\.spec\.ts$/, use: { ...devices["Desktop Chrome"] }, timeout: 90_000 },
  ],
  webServer: { command: "npm run dev", url: baseURL, reuseExistingServer: true, timeout: 120_000 },
});
