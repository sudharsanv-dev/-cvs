import { expect, test, type APIRequestContext, type Browser, type Page } from "@playwright/test";
import { siteFor } from "../../content";
import { ADMIN_EMAIL, ADMIN_PASSWORD } from "./admin-account";

/**
 * End-to-end journey on real services (playwright.staff.config.ts): a visitor sends a Payroll
 * inquiry, staff find it by receipt reference, claim it and mark it Contacted; permissions,
 * CSRF and the manager-only reassignment are checked against the real Spring Boot API.
 */

test.describe.configure({ mode: "serial" });

const en = siteFor("en");
const payroll = en.collections.services.entries.find((s) => s.slug === "payroll")!;
const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/;
let reference = "";

async function expectNotification(request: APIRequestContext, reference: string, recipient: string) {
  await expect.poll(async () => {
    const response = await request.get("http://127.0.0.1:9426/messages");
    const { messages } = await response.json() as { messages: { data: string; to: string[] }[] };
    return messages.some(message => message.data.includes(reference) && message.to.includes(`<${recipient}>`));
  }, { timeout: 20_000 }).toBe(true);
}

async function signIn(browser: Browser, person: "Alice Staff" | "Bob Staff" | "Maya Manager" | "Eve Outsider") {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/admin");
  // Signed out: /admin forwards to /admin/login, which offers company sign-in next to email + password.
  await page.waitForURL(/\/admin\/login/);
  await page.getByRole("link", { name: "Sign in with company account" }).click();
  await page.waitForURL(/localhost:9400\/authorize/);
  await page.getByRole("button", { name: new RegExp(`^${person}`) }).click();
  await page.waitForURL(/\/admin/);
  return page;
}

async function openByReference(page: Page) {
  await page.getByLabel("Search by receipt reference").fill(reference);
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("button", { name: `Open inquiry ${reference}` }).click();
  await expect(page.getByText(`Reference ${reference}`)).toBeVisible();
}

/** Calls the admin API with the page's session cookie and (optionally) its CSRF token. */
async function adminPost(page: Page, path: string, body?: unknown, withCsrf = true) {
  const csrf = (await page.context().cookies()).find((c) => c.name === "XSRF-TOKEN")?.value ?? "";
  const request: APIRequestContext = page.request;
  return request.post(`/api/v1/admin${path}`, {
    headers: withCsrf ? { "X-XSRF-TOKEN": decodeURIComponent(csrf) } : {},
    data: body,
  });
}

test("visitor: Payroll page → contact form pre-selects Payroll → receipt reference", async ({ page }) => {
  await page.goto(`/services/${payroll.slug}`);
  await page.getByRole("link", { name: en.collectionLabels.consultCta }).first().click();
  await page.waitForURL(/\/contact\?service=payroll/);
  const interest = page.getByLabel(en.ui.contactInterest.label);
  await expect(interest).toHaveValue("payroll");
  await expect(interest.locator("option:checked")).toHaveText(payroll.shortTitle ?? payroll.title);

  await page.locator("#inquiryType").selectOption({ index: 1 });
  await page.locator("#fullName").fill("Staff Journey Visitor");
  await page.locator("#email").fill("journey.visitor@example.com");
  await page.locator("#company").fill("Journey Test Holdings");
  await page.locator("#message").fill("Automated journey test: please help with multi-country payroll.");
  await page.locator("#privacyAccepted").check();
  await page.locator('form button[type="submit"]').click();

  const receipt = page.locator('[role="status"]');
  await expect(receipt).toContainText(UUID, { timeout: 15_000 });
  reference = UUID.exec((await receipt.textContent()) ?? "")![0];
  await expectNotification(page.request, reference, "sales@example.test");
});

test("anonymous visitors cannot read or change the inbox", async ({ page, request }) => {
  expect((await request.get("/api/v1/admin/applications")).status()).toBe(401);
  expect((await request.get("/api/v1/admin/inquiries")).status()).toBe(401);
  expect((await request.get(`/api/v1/admin/inquiries/${reference}`)).status()).toBe(401);
  expect([401, 403]).toContain((await request.post(`/api/v1/admin/inquiries/${reference}/claim`)).status());
  await page.goto("/admin");
  await expect(page.getByRole("link", { name: "Sign in with company account" })).toBeVisible();
  await expect(page.getByText("Journey Test Holdings")).toHaveCount(0);
});

test("non-staff company accounts are refused at sign-in", async ({ browser }) => {
  const page = await signIn(browser, "Eve Outsider");
  // (Next.js also renders a hidden role="alert" route announcer, so match by text.)
  await expect(page.getByRole("alert").filter({ hasText: "not in the staff inbox group" })).toBeVisible();
  expect((await page.request.get("/api/v1/admin/inquiries")).status()).toBe(401);
  await page.context().close();
});

test("staff: Alice finds the reference, claims it and marks it Contacted", async ({ browser }) => {
  const page = await signIn(browser, "Alice Staff");
  // The inbox opens on "Unassigned", where the new inquiry waits.
  await expect(page.getByRole("tab", { name: "Unassigned" })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("button", { name: `Open inquiry ${reference}` })).toBeVisible();

  // A write without the CSRF token is rejected even with a valid session.
  expect((await adminPost(page, `/inquiries/${reference}/claim`, undefined, false)).status()).toBe(403);

  await openByReference(page);
  const panel = page.locator("article", { has: page.getByText(`Reference ${reference}`) });
  await expect(panel).toContainText(payroll.shortTitle ?? payroll.title);
  await expect(panel).toContainText("/services/payroll");
  await expect(panel).toContainText("please help with multi-country payroll");
  await expect(panel.getByText("Unassigned", { exact: true })).toBeVisible();

  await panel.getByRole("button", { name: "Claim" }).click();
  await expect(panel).toContainText("Alice Staff claimed it");
  await panel.getByRole("button", { name: "Mark as contacted" }).click();
  await expect(panel).toContainText("changed status from New to Contacted");
  await expect(panel.locator("dd").filter({ hasText: /^Contacted$/ })).toBeVisible();
  // Email delivery is reported separately and never shown as the customer being contacted.
  await expect(panel.locator("dt", { hasText: "Email notification" })).toBeVisible();

  await page.getByRole("tab", { name: "Assigned to me" }).click();
  await expect(page.getByRole("button", { name: `Open inquiry ${reference}` })).toBeVisible();
  await page.context().close();
});

test("ordinary staff: Bob cannot claim, update or reassign Alice's inquiry", async ({ browser }) => {
  const page = await signIn(browser, "Bob Staff");
  await openByReference(page);
  const panel = page.locator("article", { has: page.getByText(`Reference ${reference}`) });
  await expect(panel.getByRole("button", { name: "Claim" })).toHaveCount(0);
  await expect(panel.getByRole("button", { name: "Close inquiry" })).toHaveCount(0);
  await expect(panel.getByLabel("Owner")).toHaveCount(0);

  const detail = await (await page.request.get(`/api/v1/admin/inquiries/${reference}`)).json();
  expect((await adminPost(page, `/inquiries/${reference}/claim`)).status()).toBe(409);
  expect((await adminPost(page, `/inquiries/${reference}/assign`, { ownerSubject: "bob", version: detail.summary.version })).status()).toBe(403);
  expect((await adminPost(page, `/inquiries/${reference}/status`, { status: "CLOSED", version: detail.summary.version })).status()).toBe(403);
  expect((await page.request.get("/api/v1/admin/staff")).status()).toBe(403);
  expect((await page.request.get("/api/v1/admin/applications")).status()).toBe(403);
  await page.context().close();
});

test("Employee Corner links on desktop and mobile; manager can review an application and its CV", async ({ page, request }) => {
  for (const width of [375, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/careers");
    if (width === 375) await page.getByRole("button", { name: "Open menu" }).click();
    await page.getByRole("button", { name: "Employee Corner" }).click();
    await expect(page.getByRole("link", { name: "Internal Login" })).toHaveAttribute("href", /^https:\/\//);
    await page.getByRole("link", { name: "Admin Login" }).click();
    await expect(page.getByRole("heading", { name: "Admin Login" })).toBeVisible();
  }

  const key = crypto.randomUUID();
  const candidate = `Recruiting test ${key.slice(0, 8)}`;
  const pdf = Buffer.from("%PDF-1.7\nTest CV\n%%EOF");
  const response = await request.post("/api/v1/careers/apply", {
    headers: { "Idempotency-Key": key },
    multipart: {
      jobSlug: "senior-hcm-functional-consultant", candidateName: candidate, email: "candidate@example.com",
      privacyAccepted: "true", privacyNoticeVersion: "2026-11", sourcePath: "/careers",
      resume: { name: "test-cv.pdf", mimeType: "application/pdf", buffer: pdf },
    },
  });
  expect(response.status()).toBe(201);
  const { applicationReference } = await response.json();
  await expectNotification(request, applicationReference, "recruiting@example.test");
  const resume = `/api/v1/admin/applications/${applicationReference}/resume`;
  expect((await request.get(resume)).status()).toBe(401);
  await page.getByRole("link", { name: "Sign in with company account" }).click();
  await page.getByRole("button", { name: /^Maya Manager/ }).click();
  await page.getByRole("button", { name: "Career applications" }).click();
  const row = page.locator("details").filter({ hasText: candidate });
  await row.locator("summary").click();
  await row.getByLabel("Application status").selectOption("REVIEWING");
  await expect(row.locator("summary")).toContainText("Reviewing");
  // Status changes are audited with the actor and time.
  await expect(row).toContainText("Maya Manager changed status from New to Reviewing");
  expect(await (await page.request.get(resume)).body()).toEqual(pdf);
  await page.reload();
  await page.getByRole("button", { name: "Career applications" }).click();
  await expect(row.locator("summary")).toContainText("Reviewing");
});

test("admin: email + password sign-in sees contact inquiries and career applications", async ({ browser }) => {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto("/admin");
  await page.waitForURL(/\/admin\/login/);
  const submit = page.getByRole("button", { name: "Sign in", exact: true });

  // Wrong credentials: one generic message (never says whether the email exists), fields marked invalid.
  await page.getByLabel("Email").fill("nobody@example.test");
  await page.getByLabel("Password", { exact: true }).fill("not-the-password");
  await submit.click();
  await expect(page.getByRole("alert").filter({ hasText: "Email or password is incorrect." })).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveAttribute("aria-invalid", "true");

  await page.getByLabel("Email").fill(ADMIN_EMAIL);
  await page.getByLabel("Password", { exact: true }).fill(ADMIN_PASSWORD);
  await submit.click();
  await page.waitForURL(/\/admin$/);

  // The bootstrap administrator starts with a temporary password: until it is changed the API only
  // serves /me and /profile. Change it (A → B), then back (B → A) so later runs sign in the same way.
  const profile = await (await page.request.get("/api/v1/admin/profile")).json() as { mustChangePassword: boolean };
  if (profile.mustChangePassword) {
    await expect(page.getByRole("button", { name: "Contact inquiries" })).toHaveAttribute("aria-pressed", "false");
    const blocked = await page.request.get("/api/v1/admin/inquiries?view=unassigned");
    expect(blocked.status()).toBe(403);
    expect((await blocked.json()).code).toBe("password_change_required");
    // Read the CSRF cookie per call: re-issuing the session may rotate it.
    const change = async (currentPassword: string, newPassword: string) => {
      const csrf = decodeURIComponent((await context.cookies()).find((c) => c.name === "XSRF-TOKEN")?.value ?? "");
      return page.request.post("/api/v1/admin/profile/password", { headers: { "X-XSRF-TOKEN": csrf }, data: { currentPassword, newPassword } });
    };
    const interim = `${ADMIN_PASSWORD}-rotated`;
    expect((await change(ADMIN_PASSWORD, interim)).status()).toBe(200);
    expect((await change(interim, ADMIN_PASSWORD)).status()).toBe(200);
    expect((await page.request.get("/api/v1/admin/inquiries?view=unassigned")).status()).toBe(200);
    await page.reload();
  }
  await expect(page.getByRole("button", { name: "Contact inquiries" })).toBeVisible();
  await page.getByRole("button", { name: "Contact inquiries" }).click();
  await page.getByRole("button", { name: "Career applications" }).click();
  await expect(page.locator("details").first()).toBeVisible();

  // Already signed in: the sign-in page forwards to the panel.
  await page.goto("/admin/login");
  await page.waitForURL(/\/admin$/);
  await page.getByRole("button", { name: "Sign out" }).click();
  await page.waitForURL(/\/admin\/login/);
  expect((await page.request.get("/api/v1/admin/me")).status()).toBe(401);
  await context.close();
});

test("manager: Maya reassigns the inquiry to Bob, recorded in the history", async ({ browser }) => {
  const page = await signIn(browser, "Maya Manager");
  await openByReference(page);
  const panel = page.locator("article", { has: page.getByText(`Reference ${reference}`) });
  await panel.getByLabel("Owner").selectOption({ label: "Bob Staff" });
  await panel.getByRole("button", { name: "Reassign" }).click();
  await expect(panel).toContainText("Maya Manager reassigned it to Bob Staff");
  await expect(panel.locator("dd").filter({ hasText: /^Bob Staff$/ })).toBeVisible();
  await page.context().close();
});
