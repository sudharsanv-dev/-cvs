import { defineConfig } from "@playwright/test";

/**
 * QA suite (Stage 9). Runs against a PRODUCTION build on port 3100, built into
 * .next-qa so a running dev server (.next on 3050) is never disturbed.
 * Uses the Microsoft Edge already installed on Windows (no browser download).
 * The inquiry API is mocked in the browser, so tests never write to MySQL.
 */
// QA_PORT / QA_DIST_DIR let two local runs coexist (each builds into its own folder). CI uses the defaults.
const qaPort = Number(process.env.QA_PORT ?? 3100);
// The whole suite chats with the assistant from one client address, so the per-client limiter
// (lib/assistant/rate-limit.ts, default 30/min) is loosened here; its logic is tested in audit-fixes.spec.ts.
const qaEnv = { NEXT_DIST_DIR: process.env.QA_DIST_DIR ?? ".next-qa", ASSISTANT_RATE_PER_MINUTE: "600" };

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  workers: process.env.CI ? 2 : 2,
  retries: 0,
  // CI also writes an HTML report to playwright-report/ (uploaded on failure by .github/workflows/ci.yml).
  // Traces/screenshots land in the default outputDir test-results/, which CI uploads too.
  reporter: process.env.CI
    ? [["list"], ["html", { open: "never", outputFolder: "playwright-report" }]]
    : [["list"]],
  use: {
    baseURL: `http://localhost:${qaPort}`,
    channel: "msedge",
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop-1440", use: { viewport: { width: 1440, height: 900 } } },
    { name: "mobile-375", use: { viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true } },
  ],
  webServer: {
    command: qaPort === 3100 ? "npm run build:qa && npm run start:qa" : `npm run build:qa && npx next start -p ${qaPort}`,
    url: `http://localhost:${qaPort}`,
    env: qaEnv,
    timeout: 300_000,
    reuseExistingServer: false,
  },
});
