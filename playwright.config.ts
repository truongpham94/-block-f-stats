import { existsSync } from "node:fs";
import { defineConfig, devices } from "@playwright/test";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");

const port = 3210;
const baseURL = `http://127.0.0.1:${port}`;
const supabaseURL = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!supabaseURL || new URL(supabaseURL).origin !== "http://127.0.0.1:54321") {
  throw new Error("Browser tests require the disposable local Supabase API at http://127.0.0.1:54321.");
}

export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 60_000,
  expect: { timeout: 12_000 },
  reporter: process.env.CI ? [["line"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: {
    command: `pnpm ${process.env.PLAYWRIGHT_PRODUCTION ? "start" : "dev"} --hostname 127.0.0.1 --port ${port}`,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
