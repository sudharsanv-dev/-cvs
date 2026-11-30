import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { siteFor } from "../../content";
import { LOCALE_COOKIE } from "../../lib/i18n";

/**
 * Regressions from the UX brief (docs/CLAUDE_UIUX_FIXES.md): every check asserts that controls are
 * actually visible, reachable and clickable, which an accessibility scan alone missed.
 * No real submissions: the apply flow stops at client-side validation.
 */

const en = siteFor("en");
const ar = siteFor("ar");

async function useArabic(context: BrowserContext, baseURL?: string) {
  await context.addCookies([{ name: LOCALE_COOKIE, value: "ar", url: baseURL ?? "http://localhost:3100" }]);
}

async function fullyInView(page: Page, selector: string) {
  return page.locator(selector).evaluateAll((els) => els.every((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.left >= 0 && r.right <= window.innerWidth;
  }));
}

for (const locale of ["en", "ar"] as const) {
  test.describe(`${locale}`, () => {
    test.beforeEach(async ({ context, baseURL }) => {
      if (locale === "ar") await useArabic(context, baseURL);
    });

    test("service tabs create history: Back/Forward re-select the panel without scrolling", async ({ page }) => {
      await page.goto(`${locale === "ar" ? "/ar" : ""}/services`);
      const strip = page.locator(".tab-strip");
      expect(await fullyInView(page, ".tab-strip [role=tab]"), "every tab visible (wrapping list)").toBe(true);
      await strip.scrollIntoViewIfNeeded();
      await page.evaluate(() => window.scrollBy(0, 40));
      const y = await page.evaluate(() => Math.round(window.scrollY));

      await page.locator("#tab-payroll").click();
      await page.locator("#tab-time-and-absence").click();
      await expect(page).toHaveURL(/\/services\/time-and-absence$/);
      await page.goBack();
      await expect(page).toHaveURL(/\/services\/payroll$/);
      await expect(page.locator("#tab-payroll")).toHaveAttribute("aria-selected", "true");
      await expect(page.locator("#panel-payroll")).toBeVisible();
      await page.goForward();
      await expect(page.locator("#tab-time-and-absence")).toHaveAttribute("aria-selected", "true");
      expect(Math.abs((await page.evaluate(() => Math.round(window.scrollY))) - y), "scroll position kept").toBeLessThan(4);

      await page.reload();
      await expect(page.locator("#tab-time-and-absence")).toHaveAttribute("aria-selected", "true");
    });

    test("insight topics are all tappable and filter the feature and list once each", async ({ page }) => {
      const site = locale === "ar" ? ar : en;
      await page.goto(`${locale === "ar" ? "/ar" : ""}/insights`);
      expect(await fullyInView(page, ".ins-topic-btn"), "topic chips wrap inside the viewport").toBe(true);
      const cards = page.locator("#ins-latest-list > li");
      const allCount = await cards.count();
      for (const topic of site.insightsPage.topics) {
        await page.locator(".ins-topic-btn", { hasText: topic.label }).click();
        const titles = [
          ...(await page.locator("#ins-feature-title").allTextContents()),
          ...(await cards.locator("h3").allTextContents()),
        ];
        expect(new Set(titles).size, `${topic.id}: no story repeated`).toBe(titles.length);
        if (topic.id === "all") expect(await cards.count()).toBe(allCount);
      }
    });

    test("search is a viewport modal: background inert, Escape restores the trigger", async ({ page }) => {
      const site = locale === "ar" ? ar : en;
      await page.goto(`${locale === "ar" ? "/ar" : ""}/`);
      const trigger = page.locator("header [aria-haspopup=dialog]:visible").first(); // aria-controls is set only while open (A11Y-F07)
      await trigger.click();
      const dialog = page.locator("[role=dialog][aria-modal=true]");
      await expect(dialog).toBeVisible();
      const box = (await dialog.boundingBox())!;
      const vp = page.viewportSize()!;
      expect(box.height).toBeGreaterThanOrEqual(vp.height - 1);
      expect(await page.locator("main").evaluate((m) => !!m.closest("[inert]"))).toBe(true);

      await dialog.locator("input").fill(locale === "ar" ? "دخول الإدارة" : "Admin login");
      await expect(dialog.locator('a[href$="/admin/login"]')).toBeVisible();
      await dialog.locator("input").fill(site.collections.services.entries.find((s) => s.slug === "payroll")!.title.split(" ")[0]);
      await expect(dialog.locator('a[href$="/services/payroll"]').first()).toBeVisible();

      await page.keyboard.press("Escape");
      await expect(dialog).toBeHidden();
      await expect(trigger).toBeFocused();
      expect(await page.locator("main").evaluate((m) => !!m.closest("[inert]"))).toBe(false);
    });

    test("careers: city chip is visible and removable; apply errors are linked and focused", async ({ page }) => {
      await page.goto(`${locale === "ar" ? "/ar" : ""}/careers`);
      const roles = page.locator("#car-role-list > li");
      const total = await roles.count();
      await page.locator(".car-hub").first().click();
      const chip = page.locator(".car-chip");
      await expect(chip).toBeVisible();
      expect(await roles.count()).toBeLessThan(total);
      await expect(page.locator(".car-cat").first()).toHaveAttribute("aria-pressed", "false");
      await chip.click();
      await expect(chip).toBeHidden();
      expect(await roles.count()).toBe(total);

      await page.locator(".car-hub").first().click();
      await page.locator(".car-clear").click();
      expect(await roles.count()).toBe(total);

      await roles.first().locator(".car-apply").click();
      const dialog = page.locator("dialog[open]");
      await dialog.locator('input[name="email"]').fill("not-an-email");
      await dialog.locator('button[type="submit"]').click();
      const summary = dialog.locator("[role=alert][aria-labelledby]");
      await expect(summary).toBeFocused();
      await expect(summary.locator("a")).toHaveCount(4);
      await summary.locator("a").nth(1).click();
      await expect(dialog.locator('input[name="email"]')).toBeFocused();
      await expect(dialog.locator('input[name="email"]')).toHaveAttribute("aria-invalid", "true");
    });

    test("trust strip labels are never clipped", async ({ page }) => {
      for (const width of [320, 375, 1024, 1440]) {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`${locale === "ar" ? "/ar" : ""}/`);
        const clipped = await page.locator("#hero-stats li").evaluateAll((lis) => lis.filter((li) => {
          const label = li.querySelector("p")!;
          const l = label.getBoundingClientRect(), b = li.getBoundingClientRect();
          return label.scrollWidth > label.clientWidth + 1 || l.right > b.right + 1 || b.right > window.innerWidth || b.left < 0;
        }).map((li) => li.textContent));
        expect(clipped, `clipped at ${width}px`).toEqual([]);
      }
    });
  });
}

test("laptop header: Contact Us fits and is clickable at 1280, 1366 and 1440", async ({ page, isMobile }) => {
  test.skip(isMobile, "desktop header only");
  for (const width of [1280, 1366, 1440]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const cta = page.locator("header a.sig-cta-pill:visible").first();
    const box = (await cta.boundingBox())!;
    expect(box.x + box.width + 4, `CTA + focus ring fits at ${width}px`).toBeLessThanOrEqual(width);
    await expect(cta).toBeVisible();
  }
});
