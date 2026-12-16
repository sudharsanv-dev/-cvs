import { readFileSync } from "node:fs";
import type { BrowserContext, Locator, Page, Route } from "@playwright/test";
import { siteFor } from "../../content";
import { LOCALE_COOKIE, type Locale } from "../../lib/i18n";
import { expect, test } from "./fixtures/careers-api";

/**
 * Careers page and online job applications.
 *
 * The open roles are read on the server (GET /api/v1/careers/openings), so each test leases the
 * openings API state it needs from the local stub (fixtures/careers-stub-api.mjs) through the `api`
 * fixture. POST /api/v1/careers/apply is sent by the browser and is mocked with page.route (its
 * storage, CV checks, idempotency and recruiting email are covered by api/ tests).
 */

const en = siteFor("en").careers;
const ar = siteFor("ar").careers;
const PDF = Buffer.from("%PDF-1.7\n%%EOF");
const locales = [["en", siteFor("en")], ["ar", siteFor("ar")]] as const;

const prefix = (locale: Locale) => (locale === "ar" ? "/ar" : "");

async function useLocale(context: BrowserContext, locale: Locale, baseURL: string | undefined) {
  if (locale === "ar") await context.addCookies([{ name: LOCALE_COOKIE, value: "ar", url: baseURL ?? "http://localhost:3100" }]);
}

async function openApply(page: Page, index = 0) {
  await page.goto("/careers");
  const job = en.openings[index];
  await page.getByRole("button", { name: `${en.applyCta} · ${job.title}` }).click();
  const dialog = page.getByRole("dialog", { name: en.apply.title });
  await expect(dialog).toBeVisible();
  return { dialog, job };
}

async function fillValid(dialog: Locator, t: typeof en.apply) {
  await dialog.getByLabel(t.name).fill("Test Candidate");
  await dialog.getByLabel(t.email).fill("candidate@example.com");
  await dialog.getByLabel(t.resume, { exact: true }).setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: PDF });
  await dialog.getByRole("checkbox").check();
}

test("Apply opens an on-site form and sends the application with the CV", async ({ page, api }) => {
  await api("live");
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

test("the form checks required fields, CV type and size before sending", async ({ page, api }) => {
  await api("live");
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

test("server problems keep the form and say what to do", async ({ page, api }) => {
  await api("live");
  await page.route("**/api/v1/careers/apply", (route) => route.fulfill({ status: 429, contentType: "application/problem+json", body: "{}" }));
  const { dialog } = await openApply(page);
  await fillValid(dialog, en.apply);
  await dialog.getByRole("button", { name: en.apply.submit }).click();
  await expect(dialog.getByRole("alert")).toHaveText(en.apply.errors.rateLimited);
  await expect(dialog.getByLabel(en.apply.name)).toHaveValue("Test Candidate");
});

test("the application form is translated on the Arabic site", async ({ page, context, baseURL, api }) => {
  await api("live");
  await useLocale(context, "ar", baseURL);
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

for (const [locale, site] of locales) {
  const page$ = site.careersPage;
  const t = site.careers.apply;

  test.describe(`openings availability (${locale})`, () => {
    test("LIVE: every role the API confirms gets an Apply button", async ({ page, context, baseURL, api }) => {
      await api("live");
      await useLocale(context, locale, baseURL);
      await page.goto(`${prefix(locale)}/careers`);
      const roles = page.locator("#car-role-list > li");
      await expect(roles).toHaveCount(site.careers.openings.length);
      await expect(page.locator(".car-apply")).toHaveCount(site.careers.openings.length);
      await expect(page.locator("#car-openings-state")).toHaveCount(0);
      await expect(page.locator(".car-hub").first()).toContainText(page$.hubAction.replace("{city}", site.offices[0].city));
    });

    test("LIVE EMPTY: says there are no open roles and offers no Apply button", async ({ page, context, baseURL, api }) => {
      await api("empty");
      await useLocale(context, locale, baseURL);
      await page.goto(`${prefix(locale)}/careers`);
      const notice = page.locator("#car-openings-state");
      await expect(notice).toHaveAttribute("data-state", "empty");
      await expect(notice.getByRole("heading", { name: page$.availability.empty.title })).toBeVisible();
      await expect(notice).toContainText(page$.availability.empty.text);
      await expect(notice.getByRole("link", { name: page$.availability.cta })).toHaveAttribute("href", /^mailto:/);
      await expect(page.locator(".car-apply, #car-role-list")).toHaveCount(0);
      await expect(page.getByRole("button", { name: new RegExp(`^${site.careers.applyCta}`) })).toHaveCount(0);
      // Hub buttons no longer promise open positions in a city.
      await expect(page.locator(".car-hub").first()).toContainText(page$.availability.hubAction.replace("{city}", site.offices[0].city));
    });

    for (const mode of ["unavailable", "invalid"] as const) {
      test(`UNAVAILABLE (${mode === "invalid" ? "invalid answer" : "API error"}): fallback roles are never offered for online application`, async ({ page, context, baseURL, api }) => {
        await api(mode);
        await useLocale(context, locale, baseURL);
        await page.goto(`${prefix(locale)}/careers`);
        const notice = page.locator("#car-openings-state");
        await expect(notice).toHaveAttribute("data-state", "unavailable");
        await expect(notice.getByRole("heading", { name: page$.availability.unavailable.title })).toBeVisible();
        await expect(notice).toContainText(page$.availability.unavailable.text);
        // Alternative path: email the CV to recruiting.
        await expect(notice.getByRole("link", { name: page$.availability.cta })).toHaveAttribute("href", `mailto:${site.brand.email}?subject=${encodeURIComponent(site.careers.emailSubject)}`);
        // No role from content/site.ts is presented as open, and nothing can open the apply dialog.
        await expect(page.locator(".car-apply, #car-role-list, dialog")).toHaveCount(0);
        for (const role of site.careers.openings) await expect(page.getByText(role.title, { exact: true })).toHaveCount(0);
        await expect(page.locator(".car-hub").first()).toContainText(page$.availability.hubAction.replace("{city}", site.offices[0].city));
      });
    }

    test("UNAVAILABLE → Check again → LIVE: retry makes a fresh API request and recovers without a full page reload", async ({ page, context, baseURL, api, apiRequests }) => {
      await api("unavailable");
      await useLocale(context, locale, baseURL);
      await page.goto(`${prefix(locale)}/careers`);
      await page.evaluate(() => { (window as unknown as { __noReload: number }).__noReload = 1; });

      const retry = page.getByRole("button", { name: page$.availability.retry });
      await expect(retry).toBeVisible();
      const beforeRetryCalls = await apiRequests();
      await retry.click();
      await expect.poll(() => apiRequests()).toBeGreaterThan(beforeRetryCalls);
      await expect(page.locator("#car-openings-state")).toHaveAttribute("data-state", "unavailable");
      await expect(retry).toBeEnabled();

      await api("live");
      const beforeRecoverCalls = await apiRequests();
      await retry.click();
      await expect.poll(() => apiRequests()).toBeGreaterThan(beforeRecoverCalls);
      await expect(page.locator("#car-role-list > li")).toHaveCount(site.careers.openings.length);
      await expect(page.locator(".car-apply")).toHaveCount(site.careers.openings.length);
      await expect(page.locator("#car-openings-state")).toHaveCount(0);
      await expect(page.locator(".car-hub").first()).toContainText(page$.hubAction.replace("{city}", site.offices[0].city));
      expect(await page.evaluate(() => (window as unknown as { __noReload: number }).__noReload)).toBe(1);
    });

    test("apply errors: closed role, changed details and an unreachable service each get their own message", async ({ page, context, baseURL, api }) => {
      await api("live");
      await useLocale(context, locale, baseURL);
      const keys: string[] = [];
      const answers: ((route: Route) => Promise<void>)[] = [
        (route) => route.fulfill({ status: 422, contentType: "application/problem+json", body: JSON.stringify({ status: 422, detail: "Unknown position." }) }),
        (route) => route.fulfill({ status: 422, contentType: "application/problem+json", body: JSON.stringify({ status: 422, detail: "Idempotency key belongs to a different application." }) }),
        (route) => route.abort("connectionrefused"),
        (route) => route.fulfill({ status: 503, contentType: "application/problem+json", body: JSON.stringify({ status: 503, detail: "Service temporarily unavailable." }) }),
        // The site's own proxy answering because the API is down (not an API problem+json).
        (route) => route.fulfill({ status: 500, contentType: "text/plain", body: "Internal Server Error" }),
        (route) => route.fulfill({ status: 500, contentType: "application/problem+json", body: JSON.stringify({ status: 500, detail: "Could not process request." }) }),
      ];
      await page.route("**/api/v1/careers/apply", (route) => {
        keys.push(route.request().headers()["idempotency-key"]);
        return answers[keys.length - 1](route);
      });
      await page.goto(`${prefix(locale)}/careers`);
      await page.locator(".car-apply").first().click();
      const dialog = page.getByRole("dialog", { name: t.title });
      await expect(dialog).toBeVisible();
      await fillValid(dialog, t);
      const submit = dialog.getByRole("button", { name: t.submit });
      const alert = dialog.locator("p[role=alert]");

      for (const expected of [t.errors.positionClosed, t.errors.keyConflict, t.errors.network, t.errors.network, t.errors.network, t.errors.server]) {
        const before = keys.length;
        await submit.click();
        await expect.poll(() => keys.length).toBe(before + 1);
        await expect(alert).toHaveText(expected);
      }
      // Same key for retries of the same form, a fresh one after the changed-details conflict.
      expect(keys[1]).toBe(keys[0]);
      expect(keys[2]).not.toBe(keys[1]);
      expect(keys[3]).toBe(keys[2]);
      // The details are kept for the next attempt.
      await expect(dialog.getByLabel(t.name)).toHaveValue("Test Candidate");
    });

    test("Life at Cloud Vantage jumps to Why join us and moves keyboard focus there", async ({ page, context, baseURL, api }) => {
      await api("live");
      await useLocale(context, locale, baseURL);
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.goto(`${prefix(locale)}/careers`);
      const link = page.getByRole("link", { name: page$.lifeCta, exact: true });
      await expect(link).toHaveAttribute("href", "#why-join");
      // An arrow-down (scroll) icon, not a play button.
      await expect(link.locator("svg path")).toHaveAttribute("d", "M12 5v14M6 13l6 6 6-6");
      await link.focus();
      await page.keyboard.press("Enter");
      const heading = page.locator("#car-why-title");
      await expect(heading).toBeFocused();
      await expect(heading).toHaveAttribute("tabindex", "-1");
      await expect(heading).toBeInViewport();
      await expect(page).toHaveURL(/#why-join$/);
      // The next Tab continues inside "Why join us", not back in the hero.
      expect(await page.evaluate(() => document.activeElement?.closest("section")?.id)).toBe("why-join");
    });
  });
}
