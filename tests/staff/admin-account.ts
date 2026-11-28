/**
 * Test-only bootstrap administrator for the staff journey (playwright.staff.config.ts passes these as
 * ADMIN_BOOTSTRAP_EMAIL / ADMIN_BOOTSTRAP_PASSWORD to the API that runs on the isolated test database).
 * Never use these values outside local and CI test runs.
 */
export const ADMIN_EMAIL = "ada.admin@example.test";
export const ADMIN_PASSWORD = "Staff-Journey-2026!";
