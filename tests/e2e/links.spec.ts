import { expect, test } from "@playwright/test";
import { siteFor } from "../../content";

/**
 * Link targets (audit 3-links): every fallback anchor has a target id, the assistant cards land on
 * their sections, no placeholder destinations ship, and company links are labelled as such.
 */

const en = siteFor("en");

test.describe("Link targets", () => {
  test("the assistant's Leadership and Offices cards open their sections", async ({ request }) => {
    const cards = async (message: string) =>
      ((await (await request.post("/api/assistant/chat", { data: { message, locale: "en" } })).json()) as {
        actionCards: { route: string }[];
      }).actionCards.map((c) => c.route);
    expect(await cards("who is your leadership team")).toContain("/about#leadership");
    expect(await cards("where are your offices")).toContain("/contact#contact");
  });

  test("the section ids the assistant links to exist", async ({ page }) => {
    await page.goto("/about");
    await expect(page.locator("#leadership")).toHaveCount(1);
    await page.goto("/contact");
    await expect(page.locator("#contact")).toHaveCount(1);
  });

  test("every insight has an /insights#slug target", async ({ page }) => {
    await page.goto("/insights");
    for (const entry of en.collections.insights.entries) {
      await expect(page.locator(`[id="${entry.slug}"]`)).toHaveCount(1);
    }
  });

  test("Employee Corner never links a placeholder portal", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator('header a[href*="example.com"]')).toHaveCount(0);
    // "Internal Login" renders only when EMPLOYEE_PORTAL_URL is configured, and then only as https.
    for (const href of await page.locator("header a").evaluateAll((as) => as.map((a) => a.getAttribute("href") ?? ""))) {
      expect(href === "" || href === "#").toBe(false);
      if (/^https?:/.test(href)) expect(href.startsWith("https://")).toBe(true);
    }
  });

  test("careers phone link and footer X link use the shared brand details", async ({ page }) => {
    await page.goto("/careers");
    await expect(page.locator(`main a[href="${en.brand.phoneHref}"]`).first()).toBeAttached();
    await expect(page.locator('footer a[aria-label="X"]')).toHaveAttribute("href", /^https:\/\/x\.com\//);
  });

  test("a leader without a personal profile links the company LinkedIn page, labelled as the company page", async ({ page }) => {
    await page.goto("/about");
    const leader = en.leaders[0];
    await page.getByRole("button", { name: en.ui.leaders.viewProfileOf.replace("{name}", leader.name) }).click();
    const dialog = page.getByRole("dialog");
    const link = dialog.getByRole("link", { name: leader.linkedin ? new RegExp(leader.name) : en.ui.leaders.linkedinCompany });
    await expect(link).toBeVisible();
    await expect(link).toHaveAttribute("href", leader.linkedin ?? en.brand.socials.find((s) => s.name === "LinkedIn")!.href);
  });
});
