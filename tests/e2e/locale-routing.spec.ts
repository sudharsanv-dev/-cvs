import { expect, test, type APIResponse, type Page } from "@playwright/test";
import { siteFor } from "../../content";
import { LOCALE_COOKIE } from "../../lib/i18n";
import { gotoReady } from "./fixtures/ready";

/**
 * Locale routing in proxy.ts: /ar/... is rewritten onto the shared routes, English URLs stay English,
 * only the bare "/" honours the saved Arabic cookie, unknown slugs get a localized 404 and every page
 * response carries a CSP nonce. Loopback-bound servers (next dev/start -H 127.0.0.1, standalone
 * HOSTNAME=127.0.0.1) take a different internal path through the proxy; those startup modes are
 * covered by tools/test-locale-modes.mjs.
 */

const en = siteFor("en");
const ar = siteFor("ar");
const ARABIC = /[؀-ۿ]/;
const AR_COOKIE = { cookie: `${LOCALE_COOKIE}=ar` };

const htmlTag = async (res: APIResponse) => {
  const tag = (await res.text()).match(/<html\b[^>]*>/i)?.[0] ?? "";
  return { lang: tag.match(/\blang="([^"]*)"/)?.[1], dir: tag.match(/\bdir="([^"]*)"/)?.[1] };
};

async function expectLangDir(page: Page, lang: string, dir: string) {
  const html = page.locator("html");
  await expect(html).toHaveAttribute("lang", lang);
  await expect(html).toHaveAttribute("dir", dir);
}

test.describe("locale routing (HTTP)", () => {
  test.skip(({ isMobile }) => isMobile, "server responses do not depend on the viewport");

  test("English deep links stay English with the saved Arabic cookie", async ({ request }) => {
    for (const path of ["/about", "/services", "/services/payroll", "/contact"]) {
      const res = await request.get(path, { headers: AR_COOKIE, maxRedirects: 0 });
      expect(res.status(), path).toBe(200);
      expect(await htmlTag(res), path).toEqual({ lang: "en-IN", dir: "ltr" });
    }
  });

  test("Arabic URLs render Arabic with and without the cookie and never redirect", async ({ request }) => {
    for (const path of ["/ar", "/ar/about", "/ar/services", "/ar/services/payroll"]) {
      for (const headers of [{ cookie: "" }, AR_COOKIE]) {
        const res = await request.get(path, { headers, maxRedirects: 0 });
        expect(res.status(), `${path} ${headers.cookie}`).toBe(200);
        expect(res.headers()["location"], `${path} must not redirect`).toBeUndefined();
        expect(await htmlTag(res), path).toEqual({ lang: "ar-QA", dir: "rtl" });
      }
    }
  });

  test('"/" with the Arabic cookie redirects to /ar exactly once and keeps the query', async ({ request }) => {
    const first = await request.get("/", { headers: AR_COOKIE, maxRedirects: 0 });
    expect(first.status()).toBe(307);
    expect(new URL(first.headers()["location"], "http://x").pathname).toBe("/ar");
    const second = await request.get("/ar", { headers: AR_COOKIE, maxRedirects: 0 });
    expect(second.status()).toBe(200);

    const withQuery = await request.get("/?x=1&y=two", { headers: AR_COOKIE, maxRedirects: 0 });
    expect(withQuery.status()).toBe(307);
    const loc = new URL(withQuery.headers()["location"], "http://x");
    expect(loc.pathname + loc.search).toBe("/ar?x=1&y=two");

    const noCookie = await request.get("/", { headers: { cookie: "" }, maxRedirects: 0 });
    expect(noCookie.status()).toBe(200);
    expect(await htmlTag(noCookie)).toEqual({ lang: "en-IN", dir: "ltr" });
  });

  test("the query string survives the /ar rewrite (read by the server-rendered page)", async ({ request }) => {
    // The contact page reads ?service= on the server and pre-selects that option.
    const selected = (html: string) => /<option\b(?=[^>]*\bvalue="payroll")(?=[^>]*\bselected\b)[^>]*>/.test(html);
    const withQuery = await request.get("/ar/contact?service=payroll", { maxRedirects: 0 });
    expect(withQuery.status()).toBe(200);
    expect(await htmlTag(withQuery)).toEqual({ lang: "ar-QA", dir: "rtl" });
    expect(selected(await withQuery.text()), "service pre-selected from the query").toBe(true);
    const without = await request.get("/ar/contact", { maxRedirects: 0 });
    expect(selected(await without.text()), "control: nothing pre-selected without the query").toBe(false);
  });

  test("unknown slugs get a localized HTTP 404 in each language", async ({ request }) => {
    const cases = [
      { path: "/services/no-such-service", lang: "en-IN", dir: "ltr", title: en.ui.notFound.title },
      { path: "/insights/no-such-post", lang: "en-IN", dir: "ltr", title: en.ui.notFound.title },
      { path: "/ar/services/no-such-service", lang: "ar-QA", dir: "rtl", title: ar.ui.notFound.title },
      { path: "/ar/insights/no-such-post", lang: "ar-QA", dir: "rtl", title: ar.ui.notFound.title },
    ];
    for (const c of cases) {
      for (const headers of [{ cookie: "" }, AR_COOKIE]) {
        const res = await request.get(c.path, { headers, maxRedirects: 0 });
        expect(res.status(), c.path).toBe(404);
        expect(await htmlTag(res), `${c.path} ${headers.cookie}`).toEqual({ lang: c.lang, dir: c.dir });
        expect(await res.text(), c.path).toContain(c.title);
      }
    }
  });

  test("every page response has a fresh CSP nonce that all its scripts carry", async ({ request }) => {
    const seen = new Set<string>();
    for (const path of ["/about", "/ar", "/ar/about", "/ar/services/no-such-service"]) {
      const res = await request.get(path, { headers: AR_COOKIE, maxRedirects: 0 });
      const nonce = res.headers()["content-security-policy"]?.match(/'nonce-([A-Za-z0-9+/=]+)'/)?.[1];
      expect(nonce, `${path} CSP nonce`).toBeTruthy();
      expect(seen.has(nonce!), "nonce is fresh per response").toBe(false);
      seen.add(nonce!);
      const scripts = [...(await res.text()).matchAll(/<script\b[^>]*>/gi)].map(([tag]) => tag);
      expect(scripts.length, path).toBeGreaterThan(0);
      expect(scripts.filter((tag) => !tag.includes(`nonce="${nonce}"`)), `${path} scripts without the nonce`).toEqual([]);
    }
  });

  test("metadata files are not rewritten under /ar", async ({ request }) => {
    expect((await request.get("/robots.txt", { maxRedirects: 0 })).status()).toBe(200);
    expect((await request.get("/ar/robots.txt", { maxRedirects: 0 })).status()).toBe(404);
    expect((await request.get("/ar/sitemap.xml", { maxRedirects: 0 })).status()).toBe(404);
  });

  test("forged internal routing headers cannot switch the language and are never echoed", async ({ request }) => {
    const ar1 = await request.get("/ar/about", { headers: { "x-locale": "en", "x-cvs-locale-rewrite": "forged" }, maxRedirects: 0 });
    expect(await htmlTag(ar1)).toEqual({ lang: "ar-QA", dir: "rtl" });
    const en1 = await request.get("/about", { headers: { "x-locale": "ar", "x-cvs-locale-rewrite": "forged" }, maxRedirects: 0 });
    expect(await htmlTag(en1)).toEqual({ lang: "en-IN", dir: "ltr" });
    for (const name of ["x-cvs-locale-rewrite", "x-locale", "x-nonce"]) expect(ar1.headers()[name], name).toBeUndefined();
  });
});

test.describe("locale routing (browser)", () => {
  test("query and hash survive loading an Arabic deep link", async ({ page }) => {
    await gotoReady(page, "/ar/services?x=1#y");
    await expectLangDir(page, "ar-QA", "rtl");
    const url = new URL(page.url());
    expect(url.pathname + url.search + url.hash).toBe("/ar/services?x=1#y");
  });

  test("an English page with the Arabic cookie stays English; the home page follows the cookie", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: LOCALE_COOKIE, value: "ar", url: baseURL ?? "http://localhost:3100" }]);
    await gotoReady(page, "/services");
    await expectLangDir(page, "en-IN", "ltr");
    await expect(page.locator("h1")).toHaveText(en.collections.services.title);
    await gotoReady(page, "/");
    expect(new URL(page.url()).pathname).toBe("/ar");
    await expectLangDir(page, "ar-QA", "rtl");
  });

  for (const lang of ["ar", "en"] as const) {
    test(`client-side navigation keeps the ${lang} language (lang/dir, no full reload)`, async ({ page }) => {
      const from = lang === "ar" ? "/ar/services" : "/services";
      const to = lang === "ar" ? "/ar/about" : "/about";
      const [langAttr, dir] = lang === "ar" ? ["ar-QA", "rtl"] : ["en-IN", "ltr"];
      await gotoReady(page, from);
      await page.evaluate(() => ((window as unknown as { __sameDocument: number }).__sameDocument = 1));
      const link = page.locator(`footer a[href="${to}"]`).first();
      await link.scrollIntoViewIfNeeded();
      await link.click();
      await expect(page).toHaveURL(new RegExp(`${to.replace(/\//g, "\\/")}$`));
      await expectLangDir(page, langAttr, dir);
      const heading = await page.locator("h1").innerText();
      expect(ARABIC.test(heading), `heading language: ${heading}`).toBe(lang === "ar");
      expect(await page.evaluate(() => (window as unknown as { __sameDocument?: number }).__sameDocument), "client-side navigation").toBe(1);
    });
  }

  test("switching language then navigating client-side keeps the new language", async ({ page }) => {
    await gotoReady(page, "/services");
    await page.getByRole("button", { name: new RegExp(`^${en.ui.language.switchText}`) }).click();
    await expect(page).toHaveURL(/\/ar\/services$/);
    await expectLangDir(page, "ar-QA", "rtl");
    await page.evaluate(() => ((window as unknown as { __sameDocument: number }).__sameDocument = 1));
    const link = page.locator('footer a[href="/ar/about"]').first();
    await link.scrollIntoViewIfNeeded();
    await link.click();
    await expect(page).toHaveURL(/\/ar\/about$/);
    await expectLangDir(page, "ar-QA", "rtl");
    expect(await page.evaluate(() => (window as unknown as { __sameDocument?: number }).__sameDocument)).toBe(1);
  });
});
