import AxeBuilder from "@axe-core/playwright";
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { siteFor } from "../../content";
import { LOCALE_COOKIE } from "../../lib/i18n";
import { publicPaths } from "../../lib/seo";

/**
 * English / Arabic (Qatar) (Entry 31): every page in Arabic, the header toggle, RTL-only
 * regressions, the assistant's lead capture (emailed by the inquiry backend) and the Home
 * section navigator. Strings come from the content files, so copy edits don't break tests.
 */

const ar = siteFor("ar");
const en = siteFor("en");
const ARABIC = /[؀-ۿ]/;

async function useArabic(context: BrowserContext, baseURL: string | undefined) {
  await context.addCookies([{ name: LOCALE_COOKIE, value: "ar", url: baseURL ?? "http://localhost:3100" }]);
}

function watchErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}

test.describe("Arabic (Qatar) pages", () => {
  for (const path of publicPaths()) {
    test(`ar ${path}`, async ({ page, context, baseURL }) => {
      await useArabic(context, baseURL);
      const errors = watchErrors(page);
      const response = await page.goto(path === "/" ? "/ar" : `/ar${path}`, { waitUntil: "networkidle" }); // EN URLs stay English (R-15)
      expect(response?.status()).toBe(200);

      const html = page.locator("html");
      await expect(html).toHaveAttribute("lang", "ar-QA");
      await expect(html).toHaveAttribute("dir", "rtl");
      await expect(page.locator("h1")).toHaveCount(1);
      expect(await page.locator("h1").innerText(), "heading is translated").toMatch(ARABIC);

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, "horizontal scroll (px)").toBeLessThanOrEqual(0);
      expect(errors, "console errors").toEqual([]);

      const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
      const serious = axe.violations
        .filter((v) => v.impact === "serious" || v.impact === "critical")
        .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.nodes[0]?.target.join(" ")}`);
      expect(serious, "serious/critical accessibility issues").toEqual([]);
    });
  }
});

test("language toggle switches English ⇄ Arabic URLs (/services ⇄ /ar/services, cookie kept)", async ({ page, context }) => {
  await page.goto("/services", { waitUntil: "networkidle" });
  const html = page.locator("html");
  await expect(html).toHaveAttribute("dir", "ltr");

  // Accessible name starts with the visible language name (WCAG 2.5.3).
  await page.getByRole("button", { name: new RegExp(`^${en.ui.language.switchText}`) }).click();
  await expect(html).toHaveAttribute("dir", "rtl");
  await expect(html).toHaveAttribute("lang", "ar-QA");
  await expect(page.locator("h1")).toHaveText(ar.collections.services.title);
  await expect(page).toHaveURL(/\/ar\/services$/);
  const cookie = (await context.cookies()).find((c) => c.name === LOCALE_COOKIE);
  expect(cookie?.value).toBe("ar");

  // The choice survives a reload.
  await page.reload({ waitUntil: "networkidle" });
  await expect(html).toHaveAttribute("dir", "rtl");

  await page.getByRole("button", { name: new RegExp(`^${ar.ui.language.switchText}`) }).click();
  await expect(html).toHaveAttribute("dir", "ltr");
  await expect(html).toHaveAttribute("lang", "en-IN");
  await expect(page.locator("h1")).toHaveText(en.collections.services.title);
  await expect(page).toHaveURL(/\/services$/);
  expect(new URL(page.url()).pathname).toBe("/services");
});

test("Arabic has its own crawlable URLs with hreflang, and English URLs stay English without a cookie", async ({ page, request }) => {
  // A crawler (no cookie) gets English on the plain URL and Arabic on /ar/.
  const enHtml = await (await request.get("/about", { headers: { cookie: "" } })).text();
  expect(enHtml).toContain('lang="en-IN"');
  const arHtml = await (await request.get("/ar/about", { headers: { cookie: "" } })).text();
  expect(arHtml).toContain('lang="ar-QA"');
  // <link> tags as {rel, hreflang, path} (attribute order and case independent).
  const links = (html: string) =>
    [...html.matchAll(/<link\b[^>]*>/gi)].map(([tag]) => {
      const attr = (name: string) => tag.match(new RegExp(`\\b${name}="([^"]*)"`, "i"))?.[1];
      return { rel: attr("rel"), lang: attr("hreflang"), path: attr("href") ? new URL(attr("href")!, "http://x").pathname : undefined };
    });
  for (const html of [enHtml, arHtml]) {
    const alt = links(html).filter((l) => l.rel === "alternate");
    expect(alt.find((l) => l.lang === "en")?.path).toBe("/about");
    expect(alt.find((l) => l.lang === "ar")?.path).toBe("/ar/about");
    expect(alt.find((l) => l.lang === "x-default")?.path).toBe("/about");
  }
  expect(links(arHtml).find((l) => l.rel === "canonical")?.path).toBe("/ar/about");
  expect(links(enHtml).find((l) => l.rel === "canonical")?.path).toBe("/about");

  // Internal links on an Arabic page stay on Arabic URLs.
  await page.goto("/ar/services", { waitUntil: "networkidle" });
  const hrefs = await page.locator("header a[href^='/'], footer a[href^='/']").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  expect(hrefs.length).toBeGreaterThan(3);
  expect(hrefs.filter((h) => h !== "/ar" && !h!.startsWith("/ar/") && !h!.startsWith("/api/")), "non-Arabic internal links").toEqual([]);
});

test("hero counters reach their final value in Arabic (taller RTL headline)", async ({ page, context, baseURL }) => {
  await useArabic(context, baseURL);
  await page.goto("/", { waitUntil: "networkidle" });
  const first = en.home.trustStrip.stats[0].value; // e.g. "100+"
  const target = String(parseInt(first, 10));
  const counter = page.locator('#hero-stats [aria-hidden="true"] > span').first();
  await counter.scrollIntoViewIfNeeded();
  await expect.poll(() => counter.textContent(), { timeout: 8000 }).toBe(target);
});

test.describe("assistant in Arabic", () => {
  test.skip(({ isMobile }) => isMobile, "covered at desktop size");

  test("chat lead is sent through the inquiry API with the conversation and consent", async ({ page, context, baseURL }) => {
    await useArabic(context, baseURL);
    const question = "هل تقدمون خدمات الرواتب في قطر؟";
    await page.route("**/api/assistant/chat", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ reply: "نعم، يسعدنا مساعدتكم. [صفحة التواصل](/contact)" }) }),
    );
    let payload: Record<string, unknown> | undefined;
    let idempotencyKey: string | undefined;
    await page.route("**/api/v1/inquiries", async (route) => {
      payload = route.request().postDataJSON();
      idempotencyKey = route.request().headers()["idempotency-key"];
      await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ referenceId: "11111111-2222-4333-8444-555555555555" }) });
    });

    await page.goto("/", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: new RegExp(`^${ar.ui.assistant.launcher}`) }).click();
    const dialog = page.getByRole("dialog", { name: ar.ui.assistant.title });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("textbox", { name: ar.ui.assistant.inputLabel }).fill(question);
    await dialog.getByRole("button", { name: ar.ui.assistant.sendLabel }).click();
    await expect(dialog.getByText("نعم، يسعدنا مساعدتكم.")).toBeVisible();

    await dialog.getByRole("button", { name: new RegExp(ar.ui.assistant.lead.open) }).click();
    // Consent and a valid email are required before anything is sent.
    await dialog.getByRole("button", { name: ar.ui.assistant.lead.submit }).click();
    await expect(dialog.getByRole("alert")).toHaveText(ar.ui.assistant.lead.required);
    expect(payload).toBeUndefined();

    await dialog.getByLabel(ar.ui.assistant.lead.name).fill("سارة أحمد");
    await dialog.getByLabel(ar.ui.assistant.lead.email).fill("sara@example.com");
    await dialog.getByRole("checkbox").check();
    await dialog.getByRole("button", { name: ar.ui.assistant.lead.submit }).click();
    await expect(dialog.getByRole("status")).toContainText(ar.ui.assistant.lead.success);
    await expect(dialog.getByRole("status")).toContainText("11111111-2222-4333-8444-555555555555");

    expect(idempotencyKey).toMatch(/^[0-9a-f-]{36}$/);
    expect(payload).toMatchObject({
      inquiryType: "AI assistant lead",
      fullName: "سارة أحمد",
      email: "sara@example.com",
      privacyAccepted: true,
      privacyNoticeVersion: en.contactPage.privacyNoticeVersion,
    });
    const message = String(payload?.message);
    expect(message).toContain("Site language: Arabic");
    expect(message).toContain(`Visitor: ${question}`);
    expect(message.length).toBeLessThanOrEqual(5000);
  });

  test("the conversation survives closing the panel and following a chat link", async ({ page }) => {
    await page.route("**/api/assistant/chat", (route) =>
      route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ reply: "See our [Services page](/services)." }) }),
    );
    await page.goto("/", { waitUntil: "networkidle" });
    const launcher = page.getByRole("button", { name: en.ui.assistant.launcherOpenLabel });
    await launcher.click();
    const dialog = page.getByRole("dialog", { name: en.ui.assistant.title });
    await dialog.getByRole("textbox", { name: en.ui.assistant.inputLabel }).fill("Which services?");
    await dialog.getByRole("button", { name: en.ui.assistant.sendLabel }).click();

    // A link inside the chat navigates client-side and closes the panel.
    await dialog.getByRole("link", { name: "Services page" }).click();
    await page.waitForURL("**/services");
    await expect(dialog).toBeHidden();

    // Reopening shows the same conversation.
    await launcher.click();
    await expect(dialog.getByText("Which services?")).toBeVisible();
  });
});

test("Arabic site navigation opens the industries page", async ({ page, context, baseURL, isMobile }) => {
  await useArabic(context, baseURL);
  await page.goto("/");
  if (isMobile) await page.getByRole("button", { name: ar.ui.nav.openMenu }).click();
  const nav = page.getByRole("navigation", { name: isMobile ? ar.ui.nav.mobileLabel : ar.ui.nav.primaryLabel, exact: true });
  await nav.locator('a[href="/ar/industries"]').click();
  await page.waitForURL("**/ar/industries");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.locator("h1")).toHaveText(ar.home.industries.title);
});
