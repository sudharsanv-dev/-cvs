import { defineConfig } from "@playwright/test";
import { ADMIN_EMAIL, ADMIN_PASSWORD } from "./tests/staff/admin-account";

/**
 * Full staff-inbox journey against REAL services (no mocks):
 *   test identity provider (tools/test-idp, :9400) → Spring Boot API (:8090) on the isolated
 *   test database cvs_inquiry_test → production Next.js build (:3100, rewrites /api/v1 to :8090).
 *
 *   npx playwright test -c playwright.staff.config.ts
 *
 * Needs local MySQL with cvs_inquiry_test and api/.env.local DB credentials (see DEPLOYMENT.md).
 * Uses a test IdP, test database and a loopback SMTP capture service. A test-only first
 * administrator (tests/staff/admin-account.ts) is bootstrapped for the email + password journey.
 */
const SITE = "http://localhost:3100";
// Own ports, so a locally running dev API on 8080/8081 is left alone.
const API = "http://localhost:8090";

export default defineConfig({
  testDir: "tests/staff",
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 60_000,
  reporter: [["list"]],
  use: { baseURL: SITE, viewport: { width: 1440, height: 900 }, channel: "msedge", trace: "retain-on-failure" },
  webServer: [
    {
      command: "node tools/smtp-sink.mjs",
      url: "http://127.0.0.1:9426/messages",
      env: { SMTP_PORT: "9425", HTTP_PORT: "9426", SINK_HOST: "127.0.0.1" },
      reuseExistingServer: false,
    },
    {
      command: "node tools/test-idp/server.mjs",
      url: "http://localhost:9400/.well-known/openid-configuration",
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: process.platform === "win32" ? ".\\gradlew.bat bootRun --console=plain" : "./gradlew bootRun --console=plain",
      cwd: "api",
      url: `${API}/api/v1/public/health`,
      reuseExistingServer: false,
      timeout: 300_000,
      env: {
        SERVER_PORT: "8090",
        MANAGEMENT_SERVER_PORT: "8091",
        DB_URL: "jdbc:mysql://localhost:3306/cvs_inquiry_test?characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true",
        SITE_ORIGINS: SITE,
        INQUIRY_MAIL_ENABLED: "true",
        SPRING_MAIL_HOST: "127.0.0.1",
        SPRING_MAIL_PORT: "9425",
        INQUIRY_MAIL_FROM: "website@example.test",
        INQUIRY_MAIL_TO: "sales@example.test",
        CAREERS_MAIL_TO: "recruiting@example.test",
        INQUIRY_OUTBOX_DELAY_MS: "500",
        STAFF_OIDC_ISSUER_URI: "http://localhost:9400",
        STAFF_OIDC_CLIENT_ID: "cvs-staff-inbox",
        STAFF_OIDC_CLIENT_SECRET: "local-test-secret",
        STAFF_OIDC_REDIRECT_URI: `${SITE}/api/v1/auth/login/oauth2/code/staff`,
        STAFF_OIDC_ROLES_CLAIM: "groups",
        STAFF_OIDC_STAFF_VALUES: "cvs-staff",
        STAFF_OIDC_MANAGER_VALUES: "cvs-managers",
        STAFF_COOKIE_SECURE: "false", // local http only
        // First administrator for the email + password journey (test-only values, test database only).
        ADMIN_BOOTSTRAP_EMAIL: ADMIN_EMAIL,
        ADMIN_BOOTSTRAP_PASSWORD: ADMIN_PASSWORD,
        ADMIN_BOOTSTRAP_NAME: "Ada Admin",
      },
    },
    {
      command: "npm run build:qa && npm run start:qa",
      url: SITE,
      reuseExistingServer: false,
      timeout: 300_000,
      // EMPLOYEE_PORTAL_URL: test-only value so Employee Corner shows "Internal Login" (hidden when unset).
      env: { NEXT_DIST_DIR: ".next-qa", INQUIRY_API_URL: API, EMPLOYEE_PORTAL_URL: "https://portal.example.test/" },
    },
  ],
});
