import { expect, test, type Page } from "@playwright/test";

/**
 * Contact form behaviour (Stage 6 + 8). The inquiry API is mocked with page.route,
 * so these tests never write to MySQL. Fictitious data only.
 */

async function fillValid(page: Page) {
  await page.locator("#inquiryType").selectOption({ index: 1 });
  await page.locator("#fullName").fill("QA Playwright Person");
  await page.locator("#email").fill("qa.playwright@example.com");
  await page.locator("#message").fill("Fictitious automated test inquiry.");
  await page.locator("#privacyAccepted").check();
}

const submit = (page: Page) => page.locator('form button[type="submit"]');
// Next.js adds its own hidden role="alert" route announcer; exclude it.
const ALERT = '[role="alert"]:not(#__next-route-announcer__)';

test("empty submit shows ONE alert (the summary) and focuses it", async ({ page }) => {
  await page.goto("/contact");
  await submit(page).click();
  const summary = page.locator(ALERT);
  await expect(summary).toHaveCount(1);
  await expect(summary).toBeFocused();
  await expect(page.locator('[aria-invalid="true"]')).toHaveCount(5);
  for (const id of ["inquiryType", "fullName", "email", "message", "privacyAccepted"]) {
    await expect(page.locator(`#${id}`)).toHaveAttribute("aria-describedby", `${id}-error`);
  }
});

test("valid submit shows the receipt with the server reference", async ({ page }) => {
  const reference = "11111111-2222-4333-8444-555555555555";
  let sentKey = "";
  await page.route("**/api/v1/inquiries", async (route) => {
    sentKey = route.request().headers()["idempotency-key"] ?? "";
    const body = route.request().postDataJSON();
    expect(body.privacyAccepted).toBe(true);
    expect(body.website ?? "").toBe("");
    await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ referenceId: reference }) });
  });
  await page.goto("/contact");
  await fillValid(page);
  await submit(page).click();
  const receipt = page.locator('[role="status"]');
  await expect(receipt).toBeVisible();
  await expect(receipt).toBeFocused();
  await expect(receipt).toContainText(reference);
  await expect(receipt).not.toContainText(/test mode/i);
  expect(sentKey).toMatch(/^[0-9a-f-]{36}$/);
});

test("server error shows the email/phone fallback, keeps input, and a retry reuses the same key", async ({ page }) => {
  const keys: string[] = [];
  await page.route("**/api/v1/inquiries", async (route) => {
    keys.push(route.request().headers()["idempotency-key"] ?? "");
    await route.fulfill({ status: 503, contentType: "application/problem+json", body: "{}" });
  });
  await page.goto("/contact");
  await fillValid(page);
  await submit(page).click();
  const alert = page.locator(ALERT);
  await expect(alert).toContainText(/couldn.t send/i);
  await expect(alert.locator('a[href^="mailto:"]')).toHaveCount(1);
  await expect(page.locator('[role="status"]')).toHaveCount(0);
  await expect(page.locator("#fullName")).toHaveValue("QA Playwright Person");

  await submit(page).click(); // retry without editing
  await expect.poll(() => keys.length).toBe(2);
  expect(keys[1]).toBe(keys[0]);

  await page.locator("#message").fill("Edited message."); // editing must create a new key
  await submit(page).click();
  await expect.poll(() => keys.length).toBe(3);
  expect(keys[2]).not.toBe(keys[0]);
});

test("rate-limited (429) response shows the fallback, not a receipt", async ({ page }) => {
  await page.route("**/api/v1/inquiries", (route) =>
    route.fulfill({ status: 429, headers: { "Retry-After": "30" }, contentType: "application/problem+json", body: "{}" }),
  );
  await page.goto("/contact");
  await fillValid(page);
  await submit(page).click();
  await expect(page.locator(ALERT)).toContainText(/too many inquiries/i); // 429 now gets its own message (QA-F03);
  await expect(page.locator('[role="status"]')).toHaveCount(0);
});

test("on mobile the form comes before the contact details", async ({ page }, info) => {
  test.skip(info.project.name !== "mobile-375", "mobile only");
  await page.goto("/contact");
  const formTop = await page.locator("form").evaluate((el) => el.getBoundingClientRect().top);
  // Contact details (office cards, local time, email/phone) live in .discovery-intro; on mobile CSS `order`
  // lifts the form above them, so the first details block (.office-stack) must sit below the form.
  const infoTop = await page.locator("#contact .office-stack").evaluate((el) => el.getBoundingClientRect().top);
  expect(formTop).toBeLessThan(infoTop);
});

test("two independent inquiries get different keys via getRandomValues fallback when randomUUID is unavailable", async ({ page }) => {
  const keys: string[] = [];
  await page.route("**/api/v1/inquiries", async (route) => {
    keys.push(route.request().headers()["idempotency-key"] ?? "");
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({ referenceId: "11111111-2222-4333-8444-555555555555" }),
    });
  });

  // Strip crypto.randomUUID on page load to test fallback
  await page.addInitScript(() => {
    // @ts-expect-error test fallback
    delete window.crypto.randomUUID;
  });

  await page.goto("/contact");
  await fillValid(page);
  await submit(page).click();

  await expect(page.locator('[role="status"]')).toBeVisible();
  expect(keys.length).toBe(1);
  expect(keys[0]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);

  // Click reset button to send another inquiry
  await page.locator('button:has-text("Send another inquiry")').click();
  await fillValid(page);
  await submit(page).click();

  await expect(page.locator('[role="status"]')).toBeVisible();
  expect(keys.length).toBe(2);
  expect(keys[1]).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  expect(keys[1]).not.toBe(keys[0]);
});

test("when secure randomness is completely unavailable, shows recoverable error and preserves form data", async ({ page }) => {
  let requestAttempted = false;
  await page.route("**/api/v1/inquiries", async (route) => {
    requestAttempted = true;
    await route.fulfill({ status: 201, body: JSON.stringify({ referenceId: "11111111-2222-4333-8444-555555555555" }) });
  });

  // Override crypto on page load so secure randomness is unavailable
  await page.addInitScript(() => {
    try {
      Object.defineProperty(Crypto.prototype, "randomUUID", { value: undefined, configurable: true });
      Object.defineProperty(Crypto.prototype, "getRandomValues", { value: undefined, configurable: true });
    } catch {}
    try {
      Object.defineProperty(window, "crypto", { value: undefined, configurable: true });
    } catch {}
  });

  await page.goto("/contact");
  await fillValid(page);
  await submit(page).click();

  // Expect recoverable error alert
  const alert = page.locator(ALERT);
  await expect(alert).toBeVisible();
  await expect(alert).toContainText(/couldn.t securely generate/i);
  await expect(alert.locator('a[href^="mailto:"]')).toHaveCount(1);
  // Verify no HTTP request was sent
  expect(requestAttempted).toBe(false);
  // Verify form data is preserved
  await expect(page.locator("#fullName")).toHaveValue("QA Playwright Person");
  await expect(page.locator("#email")).toHaveValue("qa.playwright@example.com");
});
