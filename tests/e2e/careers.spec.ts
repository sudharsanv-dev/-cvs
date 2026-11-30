import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { siteFor } from "../../content";
import { LOCALE_COOKIE } from "../../lib/i18n";

/**
 * Online job applications on /careers. The API is mocked here (its storage, CV checks and
 * recruiting email are covered by api/ CareersApplicationIntegrationTest).
 */

const en = siteFor("en").careers;
const ar = siteFor("ar").careers;
const PDF = Buffer.from("%PDF-1.7\n%%EOF");

async function openApply(page: Page, index = 0) {
  await page.goto("/careers");
  const job = en.openings[index];
  await page.getByRole("button", { name: `${en.applyCta} · ${job.title}` }).click();
  const dialog = page.getByRole("dialog", { name: en.apply.title });
  await expect(dialog).toBeVisible();
  return { dialog, job };
}

test("Apply opens an on-site form and sends the application with the CV", async ({ page }) => {
  let sent: { key?: string; body: string; type?: string } | undefined;
  await page.route("**/api/v1/careers/apply", async (route) => {
    sent = { key: route.request().headers()["idempotency-key"], body: route.request().postDataBuffer()?.toString("latin1") ?? "", type: route.request().headers()["content-type"] };
    await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ applicationReference: "3a9c7e10-1b2d-4c3e-8f40-5a6b7c8d9e0f" }) });
  });
  const { dialog, job } = await openApply(page);
  await expect(dialog).toContainText(job.title);

  await dialog.getByLabel(en.apply.name).fill("Test Candidate");
  await dialog.getByLabel(en.apply.email).fill("candidate@example.com");
  await dialog.getByLabel(en.apply.linkedin).fill("https://www.linkedin.com/in/test");
  await dialog.getByLabel(en.apply.resume, { exact: true }).setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: PDF });
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: en.apply.submit }).click();

  await expect(dialog.getByRole("status")).toContainText(en.apply.success);
  await expect(dialog.getByRole("status")).toContainText("3a9c7e10-1b2d-4c3e-8f40-5a6b7c8d9e0f");
  expect(sent?.key).toMatch(/^[0-9a-f-]{36}$/);
  expect(sent?.type).toContain("multipart/form-data");
  for (const part of [`name="jobSlug"\r\n\r\n${job.slug}`, `name="candidateName"\r\n\r\nTest Candidate`, `name="privacyAccepted"\r\n\r\ntrue`, `filename="cv.pdf"`, "%PDF-1.7"]) {
    expect(sent?.body).toContain(part);
  }

  // Closing returns focus to the Apply button that opened it.
  await dialog.getByRole("button", { name: en.apply.close }).last().click();
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("button", { name: `${en.applyCta} · ${job.title}` })).toBeFocused();
});

test("the form checks required fields, CV type and size before sending", async ({ page }) => {
  let calls = 0;
  await page.route("**/api/v1/careers/apply", (route) => {
    calls++;
    return route.fulfill({ status: 201, body: "{}" });
  });
  const { dialog } = await openApply(page, 1);
  // Linked error summary (same pattern as Contact): one entry per invalid field, focus on the summary.
  const alert = dialog.getByRole("alert");
  await dialog.getByRole("button", { name: en.apply.submit }).click();
  await expect(alert).toBeFocused();
  await expect(alert.getByRole("link")).toHaveText([en.apply.errors.name, en.apply.errors.email, en.apply.errors.resume, en.apply.errors.privacy]);

  await dialog.getByLabel(en.apply.name).fill("Test Candidate");
  await dialog.getByLabel(en.apply.email).fill("candidate@example.com");
  await dialog.getByRole("checkbox").check();
  await dialog.getByLabel(en.apply.resume, { exact: true }).setInputFiles({ name: "cv.exe", mimeType: "application/octet-stream", buffer: Buffer.from("MZ") });
  await dialog.getByRole("button", { name: en.apply.submit }).click();
  await expect(alert.getByRole("link")).toHaveText([en.apply.errors.resumeType]);

  await dialog.getByLabel(en.apply.resume, { exact: true }).setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: Buffer.alloc(5 * 1024 * 1024 + 1) });
  await dialog.getByRole("button", { name: en.apply.submit }).click();
  await expect(alert.getByRole("link")).toHaveText([en.apply.errors.resumeSize]);
  expect(calls).toBe(0);
});

test("server problems keep the form and say what to do", async ({ page }) => {
  await page.route("**/api/v1/careers/apply", (route) => route.fulfill({ status: 429, contentType: "application/problem+json", body: "{}" }));
  const { dialog } = await openApply(page);
  await dialog.getByLabel(en.apply.name).fill("Test Candidate");
  await dialog.getByLabel(en.apply.email).fill("candidate@example.com");
  await dialog.getByLabel(en.apply.resume, { exact: true }).setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: PDF });
  await dialog.getByRole("checkbox").check();
  await dialog.getByRole("button", { name: en.apply.submit }).click();
  await expect(dialog.getByRole("alert")).toHaveText(en.apply.errors.rateLimited);
  await expect(dialog.getByLabel(en.apply.name)).toHaveValue("Test Candidate");
});

test("the application form is translated on the Arabic site", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: LOCALE_COOKIE, value: "ar", url: baseURL ?? "http://localhost:3100" }]);
  await page.goto("/ar/careers");
  await page.getByRole("button", { name: new RegExp(`^${ar.applyCta}`) }).first().click();
  const dialog = page.getByRole("dialog", { name: ar.apply.title });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: ar.apply.submit })).toBeVisible();
});

test("the API's open positions match the website's openings", () => {
  const properties = readFileSync("api/src/main/resources/application.properties", "utf8");
  const api = [...properties.matchAll(/^careers\.jobs\.([a-z0-9-]+)=(.+)$/gm)].map((m) => [m[1], m[2].trim()]);
  expect(Object.fromEntries(api)).toEqual(Object.fromEntries(en.openings.map((o) => [o.slug, o.title])));
});
