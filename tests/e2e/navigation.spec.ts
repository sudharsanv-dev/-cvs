import { expect, test, type BrowserContext } from "@playwright/test";
import { siteFor } from "../../content";
import { LOCALE_COOKIE } from "../../lib/i18n";

/**
 * Navigation audit fixes A, B and C (2026-12-02):
 *  A. the credibility row under the stats strip is gone; Global Delivery and the four service cards stay;
 *  B. "Talk to an Expert" = project enquiry (homepage → #contact form, Expertise → /contact?service=…),
 *     "Contact Us" = general enquiry (header → /contact); Careers has one recruitment email action;
 *  C. every lifecycle button names its real destination; Retirement has no button.
 */

const en = siteFor("en");
const ar = siteFor("ar");

async function useArabic(context: BrowserContext, baseURL?: string) {
  await context.addCookies([{ name: LOCALE_COOKIE, value: "ar", url: baseURL ?? "http://localhost:3100" }]);
}

for (const locale of ["en", "ar"] as const) {
  const site = locale === "ar" ? ar : en;
  const prefix = locale === "ar" ? "/ar" : "";

  test.describe(locale, () => {
    test.beforeEach(async ({ context, baseURL }) => {
      if (locale === "ar") await useArabic(context, baseURL);
    });

    test("homepage: Talk to an Expert jumps to the project form on the same page", async ({ page }) => {
      await page.goto(`${prefix}/`);
      const cta = page.locator("#hero-section").getByRole("link", { name: site.home.hero.secondaryCta.label });
      await expect(cta).toHaveAttribute("href", "#contact");
      await cta.click();
      await expect(page).toHaveURL(new RegExp(`${prefix}/?#contact$`));
      await expect(page.locator("#home-contact")).toBeInViewport();
      await expect(page.locator("#contact form")).toBeVisible();
    });

    test("homepage: credibility row removed; stats, Global Delivery and four service cards remain", async ({ page }) => {
      await page.goto(`${prefix}/`);
      await expect(page.locator('#service-cards a[href*="/services/"]:visible')).toHaveCount(4);
      await expect(page.locator("#hero-stats")).toBeVisible();
      await expect(page.locator("#global-delivery-title")).toBeVisible();
      // The removed row was the only section between the stats strip and the lifecycle.
      const between = await page.evaluate(() => {
        const stats = document.querySelector("#hero-stats")!.closest("section")!;
        return stats.nextElementSibling?.classList.contains("home-journey") ?? false;
      });
      expect(between, "the lifecycle follows the stats strip directly").toBe(true);
    });

    test("header Contact Us stays a general enquiry link to /contact", async ({ page, isMobile }) => {
      await page.goto(`${prefix}/`);
      if (isMobile) await page.locator("header button[aria-expanded]").filter({ visible: true }).first().click();
      const link = page.getByRole("link", { name: site.contactCta.label, exact: true }).filter({ visible: true }).first();
      await expect(link).toHaveAttribute("href", `${prefix}/contact`);
    });

    test("lifecycle: each button names its destination; Retirement has none", async ({ page }) => {
      await page.goto(`${prefix}/`);
      const journey = page.locator("section[aria-labelledby=journey-title]");
      const services = site.collections.services.entries;
      for (const stage of site.home.journey.stages) {
        await journey.getByRole("button", { name: stage.step, exact: true }).click();
        await expect(journey.getByRole("heading", { name: stage.step, exact: true })).toBeVisible();
        const links = journey.locator('a[href*="/services/"]');
        if ("link" in stage && stage.link === false) {
          await expect(links, `${stage.id}: no button`).toHaveCount(0);
          continue;
        }
        const service = services.find((s) => s.slug === stage.service)!;
        await expect(links).toHaveCount(1);
        await expect(links).toHaveAttribute("href", `${prefix}/services/${stage.service}`);
        await expect(links).toHaveText(new RegExp(`^${site.home.journey.cta} ${service.shortTitle.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`));
      }
    });

    test("careers: one clearly labelled recruitment email action", async ({ page }) => {
      await page.goto(`${prefix}/careers`);
      const ask = page.locator(".car-ask");
      const mail = ask.locator('a[href^="mailto:"]');
      await expect(mail).toHaveCount(1);
      await expect(mail).toHaveText(new RegExp(site.careersPage.ask.cta));
      await expect(mail).toHaveAttribute("href", `mailto:${site.brand.email}?subject=${encodeURIComponent(site.careers.emailSubject)}`);
      await expect(ask.getByText(site.brand.email, { exact: true })).toBeVisible(); // address still shown, as text
    });
  });
}

test("Expertise: Talk to an Expert preselects the service on the contact form", async ({ page }) => {
  await page.goto("/services/payroll");
  const cta = page.getByRole("tabpanel").getByRole("link", { name: en.collectionLabels.consultCta });
  await expect(cta.first()).toBeVisible();
  await cta.first().click();
  await page.waitForURL(/\/contact\?/);
  expect(new URL(page.url()).searchParams.get("service")).toBe("payroll");
  await expect(page.getByLabel(en.ui.contactInterest.label)).toHaveValue("payroll");
});

test("Industries: the panel uses the same project-enquiry label", async ({ page }) => {
  const industry = en.collections.industries.entries[0];
  await page.goto(`/industries/${industry.slug}`);
  const cta = page.getByRole("tabpanel").getByRole("link", { name: en.collectionLabels.consultCta });
  await expect(cta.first()).toHaveAttribute("href", /^\/contact/);
});
