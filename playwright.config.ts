import { defineConfig, devices } from "@playwright/test";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: { baseURL: "http://127.0.0.1:3100", trace: "retain-on-failure" },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "node backend/node_modules/tsx/dist/cli.mjs backend/tests/e2e/server.mts",
      url: "http://127.0.0.1:4100/health",
      reuseExistingServer: false,
      timeout: 120000,
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
      url: "http://127.0.0.1:3100",
      env: { WORKSPHERE_API_URL: "http://127.0.0.1:4100", WORKSPHERE_NEXT_DIST_DIR: ".next-e2e" },
      reuseExistingServer: false,
      timeout: 120000,
    },
  ],
});
