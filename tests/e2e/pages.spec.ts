import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { publicPaths } from "../../lib/seo";
import { gotoReady, settleEntrances } from "./fixtures/ready";

/**
 * Every public page, at 1440px and 375px (see playwright.config projects):
 * 200 status, plan §13.3 security headers, exactly one <h1>, no horizontal scroll,
 * no console errors, no CSP violations (plan D5 gate), and no serious/critical axe issues (§16.3).
 */

const REQUIRED_HEADERS: Record<string, RegExp> = {
  "content-security-policy": /default-src 'self'.*frame-ancestors 'none'/,
  "strict-transport-security": /max-age=31536000; includeSubDomains/,
  "x-content-type-options": /^nosniff$/,
  "referrer-policy": /^strict-origin-when-cross-origin$/,
  "permissions-policy": /camera=\(\)/,
  "x-frame-options": /^DENY$/,
  "cross-origin-opener-policy": /^same-origin$/,
};

function watchProblems(page: Page) {
  const problems: string[] = [];
  page.on("console", (msg) => {
    const text = msg.text();
    if (msg.type() === "error" || /Content Security Policy|Refused to (execute|load|apply)/i.test(text)) {
      problems.push(`[console ${msg.type()}] ${text}`);
    }
  });
  page.on("pageerror", (err) => problems.push(`[pageerror] ${err.message}`));
  return problems;
}

for (const path of publicPaths()) {
  test(`page ${path}`, async ({ page }) => {
    const problems = watchProblems(page);
    // Collect CSP violations reported by the browser itself.
    await page.addInitScript(() => {
      (window as unknown as { __csp: string[] }).__csp = [];
      document.addEventListener("securitypolicyviolation", (e) => {
        (window as unknown as { __csp: string[] }).__csp.push(`${e.violatedDirective} ${e.blockedURI}`);
      });
    });

    const response = await gotoReady(page, path);
    expect(response?.status(), "HTTP status").toBe(200);

    const headers = response!.headers();
    for (const [name, pattern] of Object.entries(REQUIRED_HEADERS)) {
      expect(headers[name] ?? "", `header ${name}`).toMatch(pattern);
    }

    // Decision D5 = nonce-based CSP: a per-request nonce + 'strict-dynamic', and NO 'unsafe-inline' for scripts.
    const scriptSrc = (headers["content-security-policy"] ?? "").split(";").map((d) => d.trim()).find((d) => d.startsWith("script-src")) ?? "";
    expect(scriptSrc, "script-src uses a nonce").toMatch(/'nonce-[A-Za-z0-9+/=]{16,}'/);
    expect(scriptSrc, "script-src uses strict-dynamic").toContain("'strict-dynamic'");
    expect(scriptSrc, "script-src must not allow inline scripts").not.toContain("'unsafe-inline'");

    await expect(page.locator("h1"), "exactly one h1").toHaveCount(1);

    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, "horizontal scroll (px)").toBeLessThanOrEqual(0);

    const csp = await page.evaluate(() => (window as unknown as { __csp: string[] }).__csp);
    expect(csp, "CSP violations").toEqual([]);
    expect(problems, "console errors").toEqual([]);

    // Audit the resting design, not a mid-animation frame: the CSS scroll-driven reveal (.reveal-group in
    // globals.css) leaves a block that straddles the fold part-faded at scroll 0. Settle only those reveals at
    // their final state (what reduced-motion visitors and anyone who scrolls see); nothing else on the page changes.
    await page.evaluate(() => {
      for (const el of document.querySelectorAll<HTMLElement>(".reveal-group, .reveal-group [data-reveal-item]")) {
        el.style.animation = "none";
      }
    });
    await settleEntrances(page);
    const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
    const serious = axe.violations
      .filter((v) => v.impact === "serious" || v.impact === "critical")
      .map((v) => `${v.id} (${v.impact}): ${v.nodes.length} node(s) — ${v.nodes[0]?.target.join(" ")}`);
    expect(serious, "serious/critical accessibility issues").toEqual([]);
  });
}

test("every request gets a fresh CSP nonce", async ({ request }) => {
  const nonceOf = async () =>
    ((await request.get("/about")).headers()["content-security-policy"] ?? "").match(/'nonce-([^']+)'/)?.[1];
  const [a, b] = [await nonceOf(), await nonceOf()];
  expect(a).toBeTruthy();
  expect(b).toBeTruthy();
  expect(a).not.toBe(b);
});

test("unknown URL shows branded 404 with status 404", async ({ page }) => {
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.locator("h1")).toHaveText(/couldn.t find that page/i);
});

test("first Tab focuses the skip link, which moves focus to main", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await expect(skip).toBeVisible();
  await skip.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test("robots.txt blocks crawlers and pages are noindex (non-production build)", async ({ page, request }) => {
  const robots = await (await request.get("/robots.txt")).text();
  expect(robots).toContain("Disallow: /");
  await page.goto("/");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
});
