import { defineConfig } from "@playwright/test";
import { existsSync } from "node:fs";

if (existsSync(".env.playwright.local"))
  process.loadEnvFile(".env.playwright.local");

export default defineConfig({
  testDir: "tests",
  expect: { timeout: 15_000 },
  testIgnore: ["**/database.test.mjs"],
  use: {
    baseURL: "http://127.0.0.1:3100",
    browserName: "chromium",
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE,
    },
  },
  projects: [
    { name: "1920x1080", use: { viewport: { width: 1920, height: 1080 } } },
    { name: "1440x900", use: { viewport: { width: 1440, height: 900 } } },
    { name: "1366x768", use: { viewport: { width: 1366, height: 768 } } },
    {
      name: "390x844",
      use: {
        viewport: { width: 390, height: 844 },
        isMobile: true,
        hasTouch: true,
      },
    },
  ],
  webServer: {
    command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
    url: "http://127.0.0.1:3100",
    reuseExistingServer: !process.env.CI,
  },
});
