import { expect, test } from "@playwright/test";

/**
 * Build Plan §16.1 performance budgets, measured on the production build as the
 * browser actually downloads it (compressed transfer sizes):
 *   - first-load JavaScript per route <= 130 KB (marketing routes, no GSAP)
 *   - fonts <= 100 KB total
 *   - largest image on Home (LCP candidate) <= 200 KB
 * Lab Core Web Vitals (LCP/CLS/TBT) are reported by Lighthouse separately; see LAUNCH_CHECKLIST.md.
 */
// Service detail route renamed in the v3 content sync (hcm-consulting → core-hr).
const ROUTES = ["/", "/about", "/services", "/services/core-hr", "/case-studies", "/contact", "/privacy"];
const KB = 1024;

test.describe.configure({ mode: "serial" });

for (const path of ROUTES) {
  test(`budget ${path}`, async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-1440", "measured once, on desktop");
    const sizes = { js: 0, font: 0, maxImage: 0 };
    const pending: Promise<void>[] = [];
    page.on("response", (response) => {
      const type = response.request().resourceType();
      pending.push(
        (async () => {
          const s = await response.request().sizes().catch(() => null);
          const bytes = s ? s.responseBodySize : 0; // encoded (compressed) body size
          if (type === "script") sizes.js += bytes;
          else if (type === "font") sizes.font += bytes;
          else if (type === "image") sizes.maxImage = Math.max(sizes.maxImage, bytes);
        })(),
      );
    });
    await page.goto(path, { waitUntil: "networkidle" });
    await Promise.all(pending);

    info.annotations.push({
      type: "sizes",
      description: `JS ${(sizes.js / KB).toFixed(1)} KB, fonts ${(sizes.font / KB).toFixed(1)} KB, largest image ${(sizes.maxImage / KB).toFixed(1)} KB`,
    });
    console.log(`${path}: JS ${(sizes.js / KB).toFixed(1)} KB | fonts ${(sizes.font / KB).toFixed(1)} KB | largest image ${(sizes.maxImage / KB).toFixed(1)} KB`);

    // Hard cap: 170 KB default per route. "/" was 240 KB (D-M3, owner, 2026-11-20); raised to 500 KB by the
    // owner on 2026-11-27 to keep the 3D hero loading with the page (three.js + @react-three/fiber ≈ 240 KB
    // gzip on their own). Measured 491.6 KB then; the cap stays tight so any further growth fails the test.
    const maxJsKb = path === "/" ? 500 : 170;
    expect(sizes.js, `first-load JS (compressed) hard cap for ${path}`).toBeLessThanOrEqual(maxJsKb * KB);
    if (sizes.js > 130 * KB) {
      info.annotations.push({ type: "warning", description: `JS ${(sizes.js / KB).toFixed(1)} KB exceeds the 130 KB target` });
    }
    expect(sizes.font, "fonts").toBeLessThanOrEqual(100 * KB);
    expect(sizes.maxImage, "largest image").toBeLessThanOrEqual(200 * KB);
  });
}
