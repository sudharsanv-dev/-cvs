import { expect, test } from "@playwright/test";
import { siteFor } from "../../content";
import { checkRate } from "../../lib/assistant/rate-limit";

/**
 * Regressions for the 2026-12-17 audit fixes (frontend):
 *  - the public chat launcher stays off the Arabic staff pages, as on the English ones;
 *  - service tabs are real links: a Ctrl/Cmd-click opens a new tab and leaves this page alone;
 *  - the assistant endpoint's per-client limiter (pure logic, no server needed).
 */
const en = siteFor("en").ui.assistant;
const ar = siteFor("ar").ui.assistant;

test.describe("staff pages", () => {
  for (const path of ["/admin/login", "/ar/admin/login"]) {
    test(`no public chat launcher on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.locator("main, body").first()).toBeVisible();
      for (const name of [en.launcherOpenLabel, ar.launcherOpenLabel]) {
        await expect(page.getByRole("button", { name })).toHaveCount(0);
      }
    });
  }
});

test("Ctrl/Cmd-click on a service tab opens it in a new tab and keeps this page", async ({ page, context, isMobile }) => {
  test.skip(isMobile, "modifier clicks are a desktop interaction");
  await page.goto("/services");
  const tabs = page.getByRole("tab");
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  const second = tabs.nth(1);
  const href = await second.getAttribute("href");
  const before = page.url();

  const popup = context.waitForEvent("page");
  await second.click({ modifiers: [process.platform === "darwin" ? "Meta" : "Control"] });
  const opened = await popup;
  await opened.waitForLoadState("domcontentloaded");

  expect(new URL(opened.url()).pathname).toBe(href);
  expect(page.url()).toBe(before);
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
  await expect(second).toHaveAttribute("aria-selected", "false");
  await opened.close();
});

test("assistant limiter: per-client budget, independent clients, window reset", () => {
  const start = 1_000_000;
  const client = `audit-${Math.random()}`;
  for (let i = 0; i < 30; i++) expect(checkRate(client, start + i)).toBe(0);
  const wait = checkRate(client, start + 30);
  expect(wait).toBeGreaterThan(0);
  expect(wait).toBeLessThanOrEqual(60);
  // Another visitor is not affected by the first one's budget.
  expect(checkRate(`${client}-other`, start + 31)).toBe(0);
  // A minute later the first visitor can ask again.
  expect(checkRate(client, start + 60_001)).toBe(0);
});

test("decorative loops pause only while off screen and resume in view", async ({ page }) => {
  await page.goto("/about");
  await page.waitForLoadState("load");
  const state = () => page.evaluate(() => {
    const vh = window.innerHeight;
    return document.getAnimations()
      .map((a) => (a.effect as KeyframeEffect | null)?.target)
      .filter((t): t is Element => !!t && (t as Element).getAnimations?.().some((a) => a.effect?.getTiming().iterations === Infinity))
      .map((t) => {
        const r = t.getBoundingClientRect();
        return { visible: r.bottom > -200 && r.top < vh + 200 && r.width > 0, paused: t.hasAttribute("data-offscreen-paused") };
      });
  });
  await expect.poll(async () => (await state()).some((s) => !s.visible && s.paused), { timeout: 8000 }).toBe(true);
  expect((await state()).filter((s) => s.visible && s.paused)).toHaveLength(0);

  // Scrolling an off-screen loop into view resumes it.
  await page.evaluate(() => {
    const el = document.querySelector("[data-offscreen-paused]");
    el?.scrollIntoView({ block: "center" });
  });
  await expect.poll(async () => (await state()).filter((s) => s.visible && s.paused).length, { timeout: 5000 }).toBe(0);
});
