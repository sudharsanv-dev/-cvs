import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { siteFor } from "../../content";
import { hasDetailPage } from "../../content/site";
import { LOCALE_COOKIE } from "../../lib/i18n";

/**
 * Service interest hand-off (service page → contact form) and homepage insight links.
 * The inquiry API is mocked here; the real API is exercised in api/ tests and tests/staff.
 */

const en = siteFor("en");
const ar = siteFor("ar");
const services = en.collections.services.entries;
const payroll = services.find((s) => s.slug === "payroll")!;

async function fillAndSubmit(page: Page) {
  await page.locator("#inquiryType").selectOption({ index: 1 });
  await page.locator("#fullName").fill("QA Playwright Person");
  await page.locator("#email").fill("qa.playwright@example.com");
  await page.locator("#message").fill("Fictitious automated test inquiry.");
  await page.locator("#privacyAccepted").check();
  await page.locator('form button[type="submit"]').click();
}

async function captureInquiry(page: Page) {
  const sent: Record<string, unknown>[] = [];
  await page.route("**/api/v1/inquiries", async (route) => {
    sent.push(route.request().postDataJSON());
    await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ referenceId: "7f3c1a2b-4d5e-4f60-8a7b-9c0d1e2f3a4b" }) });
  });
  return sent;
}

test("consultation button on a service page carries the service into the contact form", async ({ page }) => {
  const sent = await captureInquiry(page);
  await page.goto(`/services/${payroll.slug}`);
  await page.getByRole("link", { name: en.collectionLabels.consultCta }).first().click();
  await page.waitForURL(/\/contact\?/);
  expect(new URL(page.url()).searchParams.get("service")).toBe("payroll");

  const interest = page.getByLabel(en.ui.contactInterest.label);
  await expect(interest).toHaveValue("payroll");
  await expect(interest.locator("option:checked")).toHaveText(payroll.shortTitle ?? payroll.title);

  // The visitor can change it; the choice they make is what gets sent.
  await interest.selectOption("talent");
  await interest.selectOption("payroll");
  await fillAndSubmit(page);
  await expect(page.locator('[role="status"]')).toContainText("7f3c1a2b");
  expect(sent).toHaveLength(1);
  expect(sent[0]).toMatchObject({ serviceInterest: "payroll", originPath: "/services/payroll", sourcePath: "/contact" });
  expect(sent[0].inquiryType, "inquiry type stays its own field").not.toBe("payroll");
});

test("direct visits to /contact work without a service, and bad parameters are ignored", async ({ page }) => {
  const sent = await captureInquiry(page);
  await page.goto("/contact");
  await expect(page.getByLabel(en.ui.contactInterest.label)).toHaveValue("");
  await fillAndSubmit(page);
  await expect(page.locator('[role="status"]')).toBeVisible();
  expect(sent[0].serviceInterest).toBeUndefined();
  expect(sent[0].originPath).toBeUndefined();

  await page.goto("/contact?service=crypto-mining&from=https%3A%2F%2Fevil.example%2Fx");
  await expect(page.getByLabel(en.ui.contactInterest.label)).toHaveValue("");
  await page.goto("/contact?service=payroll&from=%2F%2Fevil.example");
  await expect(page.getByLabel(en.ui.contactInterest.label)).toHaveValue("payroll");
  await fillAndSubmit(page);
  await expect(page.locator('[role="status"]')).toBeVisible();
  expect(sent.at(-1)?.originPath, "protocol-relative paths are not same-site").toBeUndefined();
});

test("the Arabic contact form shows the pre-selected service in Arabic", async ({ page, context, baseURL }) => {
  await context.addCookies([{ name: LOCALE_COOKIE, value: "ar", url: baseURL ?? "http://localhost:3100" }]);
  await page.goto("/contact?service=payroll&from=%2Fservices%2Fpayroll");
  const interest = page.getByLabel(ar.ui.contactInterest.label);
  await expect(interest).toHaveValue("payroll");
  const arPayroll = ar.collections.services.entries.find((s) => s.slug === "payroll")!;
  await expect(interest.locator("option:checked")).toHaveText(arPayroll.shortTitle ?? arPayroll.title);
});

for (const [lang, site] of [["en", en], ["ar", ar]] as const) {
  test(`homepage "Read insight" buttons open their own article (${lang})`, async ({ page, context, baseURL }) => {
    if (lang === "ar") await context.addCookies([{ name: LOCALE_COOKIE, value: "ar", url: baseURL ?? "http://localhost:3100" }]);
    await page.goto("/");
    const posts = site.home.insights.posts;
    const section = page.locator("#insights");
    const byTitle = (title: string) => new RegExp(title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"));
    for (const post of posts) {
      const article = site.collections.insights.entries.find((e) => e.slug === post.slug);
      expect(article, `post ${post.slug} is a real article`).toBeTruthy();
      // The article page when it has text; otherwise that article's own entry on /insights.
      const prefix = lang === "ar" ? "/ar" : ""; // Arabic pages link to Arabic URLs
      const expected = prefix + (hasDetailPage(article!) ? `/insights/${post.slug}` : `/insights#${post.slug}`);
      await expect(section.getByRole("link", { name: byTitle(post.title) })).toHaveAttribute("href", expected);
      expect((await page.request.get(expected.split("#")[0])).status()).toBe(200);
    }
    // Following one lands on that specific article.
    const target = posts[1];
    const article = site.collections.insights.entries.find((e) => e.slug === target.slug)!;
    await section.getByRole("link", { name: byTitle(target.title) }).click();
    await page.waitForURL(new RegExp(`/insights(/|#)${target.slug}$`));
    if (hasDetailPage(article)) {
      await expect(page.locator("h1")).toHaveText(article.title);
    } else {
      const entry = page.locator(`[id="${target.slug}"]`);
      await expect(entry).toBeInViewport();
      await expect(entry).toContainText(article.title);
    }
  });
}

test("the API's allowed services match the website's service pages", () => {
  const properties = readFileSync("api/src/main/resources/application.properties", "utf8");
  const list = /^inquiry\.services=\$\{INQUIRY_SERVICES:([^}]*)\}/m.exec(properties)?.[1];
  expect(list?.split(",").sort()).toEqual(services.map((s) => s.slug).sort());
});
