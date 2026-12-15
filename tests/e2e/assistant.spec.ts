import { expect, test, type Page } from "@playwright/test";
import { siteFor } from "../../content";
import { LOCALE_COOKIE } from "../../lib/i18n";

/**
 * "Ask Cloud Vantage" in-house site navigator. Nothing is mocked: answers come from the real
 * /api/assistant/chat route (lib/assistant/site-navigator.ts) in the production build.
 */

const en = siteFor("en").ui.assistant;
const ar = siteFor("ar").ui.assistant;

async function openNavigator(page: Page, path = "/") {
  await page.addInitScript(() => {
    (window as unknown as { __mic: number }).__mic = 0;
    const devices = navigator.mediaDevices;
    if (devices) devices.getUserMedia = async () => {
      (window as unknown as { __mic: number }).__mic++;
      throw new DOMException("blocked in test", "NotAllowedError");
    };
  });
  await page.goto(path);
  await page.getByRole("button", { name: en.launcherOpenLabel }).click();
  const dialog = page.getByRole("dialog", { name: en.title });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function ask(page: Page, question: string, label = en.inputLabel, send = en.sendLabel) {
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("textbox", { name: label }).fill(question);
  await dialog.getByRole("button", { name: send }).click();
}

test.describe("Site navigator", () => {
  test("opens as a single text chat with the question field focused, and never uses the microphone or outside AI", async ({ page }) => {
    const external: string[] = [];
    page.on("request", (r) => {
      const url = new URL(r.url());
      if (url.hostname !== "localhost" && url.hostname !== "127.0.0.1") external.push(url.hostname);
    });
    const dialog = await openNavigator(page);
    await expect(dialog.getByRole("textbox", { name: en.inputLabel })).toBeFocused();
    await expect(dialog.getByRole("tab")).toHaveCount(0); // no "Talk to AI" voice tab
    await expect(dialog.getByText(/talk to ai|voice/i)).toHaveCount(0);

    await ask(page, "Are you currently hiring?");
    await expect(dialog.getByRole("link", { name: /open positions|see how to apply/i })).toBeVisible();
    expect(await page.evaluate(() => (window as unknown as { __mic: number }).__mic)).toBe(0);
    expect(external.filter((h) => /google|gemini/.test(h))).toEqual([]);
  });

  test("suggested questions answer instantly with navigation cards that open the page and close the panel", async ({ page }) => {
    const dialog = await openNavigator(page);
    for (const suggestion of en.suggestions) {
      await expect(dialog.getByRole("button", { name: new RegExp(suggestion) })).toBeVisible();
    }
    await dialog.getByRole("button", { name: /Take me to the Payroll practice/ }).click();
    const card = dialog.getByRole("link", { name: /Explore Payroll/ });
    await expect(card).toBeVisible();
    await card.click();
    await page.waitForURL("**/services/payroll");
    await expect(dialog).toBeHidden();
    // /services/payroll is the Expertise page with the Payroll tab selected.
    await expect(page.getByRole("tabpanel").getByRole("heading", { level: 1 }) /* deep link: panel title is the page h1 (R-18) */).toContainText("Payroll");
  });

  test("understands Tanglish, Tamil and typos", async ({ page }) => {
    const dialog = await openNavigator(page);
    await ask(page, "payroll pathi sollu");
    await expect(dialog.getByRole("link", { name: /Explore Payroll/ })).toBeVisible();
    await ask(page, "office enga iruku");
    await expect(dialog.getByText(/Madurai/).last()).toBeVisible();
    await ask(page, "வேலை இருக்கா?");
    await expect(dialog.getByRole("link", { name: /open positions|see how to apply/i }).last()).toBeVisible();
    await ask(page, "integrtion with erp");
    await expect(dialog.getByRole("link", { name: /Explore .*Integrat|Explore HDL/ }).last()).toBeVisible();
  });

  test("pricing questions never get an invented price, only the quote route", async ({ page }) => {
    const dialog = await openNavigator(page);
    await ask(page, "hcm implementation cost evlo aagum?");
    const reply = dialog.locator(".rounded-es-xs").last();
    await expect(reply).toContainText(/don’t publish fixed prices/);
    await expect(reply).not.toContainText(/[$₹€£]|\b(usd|inr|lakh|crore)\b/i);
    await expect(dialog.getByRole("link", { name: /Request a custom quote/ })).toHaveAttribute("href", "/contact");
  });

  test("answers in Arabic on the Arabic site", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: LOCALE_COOKIE, value: "ar", url: baseURL ?? "http://localhost:3100" }]);
    await page.goto("/");
    await page.getByRole("button", { name: new RegExp(`^${ar.launcher}`) }).click();
    const dialog = page.getByRole("dialog", { name: ar.title });
    await ask(page, "ما هي خدمات الرواتب؟", ar.inputLabel, ar.sendLabel);
    await expect(dialog.getByRole("link", { name: /استكشف/ }).first()).toHaveAttribute("href", "/ar/services/payroll");
  });

  test("an English page answers in English even when Arabic was saved earlier", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: LOCALE_COOKIE, value: "ar", url: baseURL ?? "http://localhost:3100" }]);
    const dialog = await openNavigator(page, "/about"); // English deep link stays English (R-15)
    await ask(page, "payroll services");
    const card = dialog.getByRole("link", { name: /Explore Payroll/ }).first();
    await expect(card).toHaveAttribute("href", "/services/payroll");
    await expect(dialog.locator(".rounded-es-xs").last()).not.toContainText(/[؀-ۿ]/);
  });

  test("an Arabic page answers in Arabic even when English was saved earlier", async ({ page, context, baseURL }) => {
    await context.addCookies([{ name: LOCALE_COOKIE, value: "en", url: baseURL ?? "http://localhost:3100" }]);
    await page.goto("/ar/about");
    await page.getByRole("button", { name: new RegExp(`^${ar.launcher}`) }).click();
    const dialog = page.getByRole("dialog", { name: ar.title });
    await ask(page, "ما هي خدمات الرواتب؟", ar.inputLabel, ar.sendLabel);
    await expect(dialog.getByRole("link", { name: /استكشف/ }).first()).toHaveAttribute("href", "/ar/services/payroll");
  });

  test("the chat API follows the page locale in the body; the cookie is only a fallback", async ({ request }) => {
    const replyIsArabic = async (locale: unknown, cookie: string) => {
      const res = await request.post("/api/assistant/chat", {
        data: locale === undefined ? { message: "payroll services" } : { message: "payroll services", locale },
        headers: { cookie },
      });
      expect(res.status()).toBe(200);
      return /[؀-ۿ]/.test(((await res.json()) as { reply: string }).reply);
    };
    expect(await replyIsArabic("en", `${LOCALE_COOKIE}=ar`), "English page, Arabic cookie").toBe(false);
    expect(await replyIsArabic("ar", `${LOCALE_COOKIE}=en`), "Arabic page, English cookie").toBe(true);
    expect(await replyIsArabic("ar", ""), "Arabic page, no cookie").toBe(true);
    expect(await replyIsArabic(undefined, `${LOCALE_COOKIE}=ar`), "no body locale: cookie fallback").toBe(true);
    expect(await replyIsArabic("fr", `${LOCALE_COOKIE}=ar`), "invalid body locale: cookie fallback").toBe(true);
    expect(await replyIsArabic(undefined, ""), "nothing: English").toBe(false);
  });

  test("Escape closes the navigator and returns focus to the launcher; Tab stays inside", async ({ page }) => {
    const dialog = await openNavigator(page);
    for (let i = 0; i < 12; i++) await page.keyboard.press("Tab");
    expect(await dialog.evaluate((d) => d.contains(document.activeElement))).toBe(true);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByRole("button", { name: en.launcherOpenLabel })).toBeFocused();
  });

  test("the security headers no longer allow the microphone or outside AI connections", async ({ request }) => {
    const res = await request.get("/");
    expect(res.headers()["permissions-policy"]).toContain("microphone=()");
    const csp = res.headers()["content-security-policy"] ?? "";
    expect(csp).toMatch(/connect-src 'self'(;| ws:)/);
    expect(csp).not.toContain("googleapis");
  });
});
