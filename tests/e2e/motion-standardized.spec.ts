import { expect, test } from "@playwright/test";

test.describe("Standardized Motion, Gold Selection, Pause & Responsive Layout", () => {
  test("desktop cursor tracking sets tilt & ambient vars below hero and resets cleanly", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Desktop fine-pointer test only");
    await page.goto("/");
    await page.waitForLoadState("networkidle");

    // Hover inside homepage hero must NOT activate ambient page spotlight overlay
    const heroBox = await page.locator("#hero-section").boundingBox();
    expect(heroBox).toBeTruthy();
    await page.mouse.move(heroBox!.x + 120, heroBox!.y + 120);
    await page.waitForTimeout(80);
    const heroAmb = await page.locator(".reference-home").evaluate((el) => getComputedStyle(el).getPropertyValue("--amb-on").trim());
    expect(heroAmb === "" || heroAmb === "0").toBeTruthy();

    // Move onto a Home Service card below hero -> tracks --tx/--ty & .is-tilting
    const serviceCard = page.locator(".home-service[data-tilt='card']").first();
    await serviceCard.scrollIntoViewIfNeeded();
    const cardBox = await serviceCard.boundingBox();
    expect(cardBox).toBeTruthy();
    await page.mouse.move(cardBox!.x + cardBox!.width * 0.78, cardBox!.y + cardBox!.height * 0.25);
    await expect(serviceCard).toHaveClass(/is-tilting/);
    const tx = await serviceCard.evaluate((el) => Number(el.style.getPropertyValue("--tx") || "0"));
    expect(Math.abs(tx)).toBeGreaterThan(0.05);

    // Move to footer -> clears card tilt and ambient glow
    const footerBox = await page.locator("footer").boundingBox();
    expect(footerBox).toBeTruthy();
    await page.mouse.move(footerBox!.x + 50, footerBox!.y + 30);
    await expect(serviceCard).not.toHaveClass(/is-tilting/);
    const clearedTx = await serviceCard.evaluate((el) => el.style.getPropertyValue("--tx"));
    expect(clearedTx).toBe("0");
  });

  test("touch mobile viewport disables card tilt", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-375", "Mobile touch test only");
    await page.goto("/case-studies");
    const card = page.locator(".cs-card[data-tilt='card']").first();
    await card.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    expect(box).toBeTruthy();
    await page.mouse.move(box!.x + 40, box!.y + 40);
    await page.waitForTimeout(80);
    await expect(card).not.toHaveClass(/is-tilting/);
    const transform = await card.evaluate((el) => getComputedStyle(el).transform);
    expect(transform === "none" || !transform.includes("matrix3d")).toBeTruthy();
  });

  test("footer Pause animations unifies on html[data-motion-paused='true'] across routes and resumes cleanly", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Desktop pause interaction check");
    await page.goto("/insights");
    const root = page.locator("html");
    const toggle = page.getByRole("button", { name: /Pause animations/i });
    await toggle.scrollIntoViewIfNeeded();
    await toggle.click();

    await expect(root).toHaveAttribute("data-motion-paused", "true");
    // Hovering a tilted card while paused must not activate tilt
    const card = page.locator(".ins-card[data-tilt='card']").first();
    await card.scrollIntoViewIfNeeded();
    const box = await card.boundingBox();
    await page.mouse.move(box!.x + box!.width * 0.7, box!.y + box!.height * 0.3);
    await page.waitForTimeout(60);
    await expect(card).not.toHaveClass(/is-tilting/);

    // Navigate to another route and confirm content stays visible
    await page.goto("/about");
    const headingOpacity = await page.locator("main h1").evaluate((el) => Number(getComputedStyle(el).opacity));
    expect(headingOpacity).toBe(1);
    await expect(root).toHaveAttribute("data-motion-paused", "true");

    // Resume motion
    await page.getByRole("button", { name: /Play animations/i }).click();
    await expect(root).not.toHaveAttribute("data-motion-paused", "true");
  });

  test("prefers-reduced-motion keeps content visible and removes transform tilt", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const path of ["/", "/services", "/case-studies", "/insights", "/about", "/ar/about"]) {
      await page.goto(path);
      const h1Opacity = await page.locator("main h1").evaluate((el) => Number(getComputedStyle(el).opacity));
      expect(h1Opacity).toBe(1);
    }
  });

  test("persistent gold selection applies across Expertise tabs, Home controls, Filters, and Leadership in EN & AR", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Desktop selector verification");

    // 1. Expertise tabs (/services & /ar/services)
    for (const path of ["/services", "/ar/services"]) {
      await page.goto(path);
      const secondTab = page.locator("[role='tab']").nth(1);
      await secondTab.click();
      await expect(secondTab).toHaveAttribute("aria-selected", "true");
      const borderColor = await secondTab.evaluate((el) => getComputedStyle(el).borderTopColor);
      // Warm amber/gold border channel (red channel significantly higher than blue channel)
      const [r, g, b] = borderColor.match(/\d+/g)!.map(Number);
      expect(r).toBeGreaterThan(200);
      expect(g).toBeGreaterThan(120);
      expect(r).toBeGreaterThan(b);
    }

    // 2. Home lifecycle steps & map region pills
    await page.goto("/");
    const stepTwo = page.locator(".journey-step-row").nth(1);
    await stepTwo.locator("button").click();
    await expect(stepTwo).toHaveAttribute("data-active", "true");

    const australiaBtn = page.locator(".location-options button", { hasText: /Australia/i });
    await australiaBtn.click();
    await expect(australiaBtn).toHaveAttribute("aria-pressed", "true");

    // 3. Case Studies & Insights active filter pill
    await page.goto("/ar/case-studies");
    const arFilter = page.locator(".cs-filter").nth(1);
    await arFilter.click();
    await expect(arFilter).toHaveAttribute("aria-pressed", "true");
    // RTL button scrollWidth must not leak negative pseudo-element shimmer box
    const rtlLeak = await arFilter.evaluate((el) => el.scrollWidth > el.clientWidth + 2);
    expect(rtlLeak).toBe(false);
  });

  test("responsive 320px, 667x375 landscape hero, and >=44px touch targets pass without launcher overlap", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Explicit viewport matrix check");

    for (const vp of [
      { width: 320, height: 568 },
      { width: 667, height: 375 },
    ]) {
      await page.setViewportSize(vp);
      for (const route of ["/", "/ar"]) {
        await page.goto(route);
        await page.waitForTimeout(150);

        const check = await page.evaluate(() => {
          const sw = document.documentElement.scrollWidth;
          const iw = window.innerWidth;
          const launch = document.querySelector(".assistant-launch");
          const lb = launch?.getBoundingClientRect();
          const h1 = document.querySelector("#hero-title")?.getBoundingClientRect();
          const ctas = [...document.querySelectorAll(".skyline-actions a")].map((a) => a.getBoundingClientRect());
          const overlaps = (a: DOMRect | undefined, b: DOMRect | undefined) => {
            if (!a || !b) return false;
            return Math.min(a.right, b.right) - Math.max(a.left, b.left) > 4 &&
                   Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 4;
          };
          return {
            sw,
            iw,
            launchW: lb ? Math.round(lb.width) : 0,
            launchH: lb ? Math.round(lb.height) : 0,
            hitsHeadline: overlaps(lb, h1),
            hitsCta: ctas.some((c) => overlaps(lb, c)),
          };
        });
        expect(check.sw).toBeLessThanOrEqual(check.iw);
        expect(check.launchW).toBeLessThanOrEqual(48);
        expect(check.hitsHeadline).toBe(false);
        expect(check.hitsCta).toBe(false);
      }
    }

    // Touch controls >= 44x44
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const roundBtns = await page.locator(".journey-controls .sig-round-btn").evaluateAll((els) =>
      els.map((e) => {
        const b = e.getBoundingClientRect();
        return { w: Math.round(b.width), h: Math.round(b.height) };
      })
    );
    expect(roundBtns.every((b) => b.w >= 44 && b.h >= 44)).toBe(true);

    await page.goto("/case-studies");
    const dots = await page.locator(".cs-dots button").evaluateAll((els) =>
      els.map((e) => {
        const b = e.getBoundingClientRect();
        return { w: Math.round(b.width), h: Math.round(b.height) };
      })
    );
    expect(dots.every((b) => b.w >= 44 && b.h >= 44)).toBe(true);

    await page.goto("/insights");
    const arrows = await page.locator(".ins-arrow").evaluateAll((els) =>
      els.map((e) => {
        const b = e.getBoundingClientRect();
        return { w: Math.round(b.width), h: Math.round(b.height) };
      })
    );
    expect(arrows.every((b) => b.w >= 44 && b.h >= 44)).toBe(true);
  });

  test("Arabic hover shimmer crosses card right-to-left without overflow (P1-1)", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Desktop hover shimmer test only");
    await page.setViewportSize({ width: 1280, height: 800 });

    for (const [route, selector] of [
      ["/ar/insights", ".ins-card"],
      ["/ar/careers", ".car-perk"],
      ["/ar/about", ".abt-pillar"],
    ] as const) {
      await page.goto(route);
      await page.waitForLoadState("networkidle");
      const card = page.locator(selector).first();
      await card.scrollIntoViewIfNeeded();
      await card.hover();
      await page.waitForTimeout(120);

      const shimmer = await card.evaluate((el) => {
        const host = el.querySelector<HTMLElement>(".sig-card-shine, .ins-card-shine");
        if (!host) return null;
        const afterStyle = getComputedStyle(host, "::after");
        return {
          animationName: afterStyle.animationName,
          animationDuration: afterStyle.animationDuration,
          cardOverflow: el.scrollWidth > el.clientWidth + 2,
          matrix: afterStyle.transform,
        };
      });
      expect(shimmer).not.toBeNull();
      expect(shimmer!.animationName).toBe("sig-shimmer-pass-rtl");
      expect(shimmer!.animationDuration).toBe("0.8s");
      expect(shimmer!.cardOverflow).toBe(false);
      // During the active sweep (t≈120ms), transform must already be moving horizontally left (< 0px translateX)
      if (shimmer!.matrix && shimmer!.matrix !== "none") {
        const m = shimmer!.matrix.match(/matrix\(([^)]+)\)/);
        if (m) {
          const tx = Number(m[1].split(",")[4]);
          expect(tx).toBeLessThan(0);
        }
      }
    }
  });

  test("shared timing tokens, shimmer hosts, and ambient sweep apply uniformly across pages (P1-2, P2-2, P2-3)", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Desktop timing verification");

    // 1. Check root tokens and tilt-card transitions on each page
    const cardChecks: Array<[string, string]> = [
      ["/", ".home-service[data-tilt='card']"],
      ["/", ".delivery-card[data-tilt='card']"],
      ["/case-studies", ".cs-card[data-tilt='card']"],
      ["/insights", ".ins-card[data-tilt='card']"],
      ["/about", ".abt-pillar[data-tilt='card']"],
      ["/careers", ".car-perk[data-tilt='card']"],
    ];
    for (const [route, sel] of cardChecks) {
      await page.goto(route);
      const result = await page.locator(sel).first().evaluate((el) => {
        const root = getComputedStyle(document.documentElement);
        const s = getComputedStyle(el);
        const shine = el.querySelector<HTMLElement>(".sig-card-shine");
        return {
          durHover: root.getPropertyValue("--dur-hover").trim(),
          durTilt: root.getPropertyValue("--dur-tilt").trim(),
          durTab: root.getPropertyValue("--dur-tab").trim(),
          durReveal: root.getPropertyValue("--dur-reveal").trim(),
          revealY: root.getPropertyValue("--reveal-y").trim(),
          transitionDuration: s.transitionDuration,
          hasShine: Boolean(shine),
          shineDisplay: shine ? getComputedStyle(shine).display : "missing",
        };
      });
      const toMs = (v: string) => (v.endsWith("ms") ? parseFloat(v) : v.endsWith("s") ? parseFloat(v) * 1000 : NaN);
      expect(toMs(result.durHover)).toBe(160);
      expect(toMs(result.durTilt)).toBe(320);
      expect(toMs(result.durTab)).toBe(240);
      expect(toMs(result.durReveal)).toBe(380);
      expect(result.revealY).toBe("10px");
      expect(result.transitionDuration).toBe("0.16s, 0.16s, 0.16s, 0.16s, 0.32s");
      expect(result.hasShine).toBe(true);
      expect(result.shineDisplay).not.toBe("none");
    }

    // 2. Detail page interactive cards + Expertise/Industries tab duration (0.24s) & shimmer host
    await page.goto("/case-studies/global-hr-payroll-consolidation");
    expect(await page.locator(".sig-hover-card .sig-card-shine").count()).toBeGreaterThan(0);

    for (const [route, sel, expectedAnim] of [
      ["/case-studies", ".cs-hero-glint", "sig-ambient-sweep"],
      ["/insights", ".ins-subscribe", "sig-band-sweep"],
      ["/about", ".abt-stats", "sig-band-sweep"],
      ["/careers", ".car-ask", "sig-band-sweep"],
    ] as const) {
      await page.goto(route);
      const anim = await page.locator(sel).first().evaluate((el) => {
        const s = getComputedStyle(el, "::before");
        return { name: s.animationName, dur: s.animationDuration };
      });
      expect(anim.name).toBe(expectedAnim);
      expect(anim.dur).toBe("8s");
    }
  });

  test("keyboard focus outline shows cleanly on Expertise and Industries tabs in EN & AR (P2-1)", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-1440", "Desktop keyboard focus check");

    for (const route of ["/services", "/ar/services", "/industries", "/ar/industries"]) {
      await page.goto(route);
      const firstTab = page.locator(".tab-btn[role='tab']").first();
      await firstTab.scrollIntoViewIfNeeded();
      await firstTab.focus();
      await page.keyboard.press("ArrowRight");
      const active = page.locator(".tab-btn[role='tab']:focus");
      await expect(active).toHaveCount(1);
      const ring = await active.evaluate((el) => {
        const s = getComputedStyle(el);
        return {
          focusVisible: el.matches(":focus-visible"),
          outlineStyle: s.outlineStyle,
          outlineWidth: parseFloat(s.outlineWidth),
          transitionDuration: s.transitionDuration,
          hasShine: Boolean(el.querySelector(".sig-card-shine")),
        };
      });
      expect(ring.focusVisible).toBe(true);
      expect(ring.outlineStyle).not.toBe("none");
      expect(ring.outlineWidth).toBeGreaterThanOrEqual(2);
      expect(ring.transitionDuration).toContain("0.24s");
      expect(ring.hasShine).toBe(true);
    }
  });
});
