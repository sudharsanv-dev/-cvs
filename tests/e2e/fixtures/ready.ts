import type { Page, Response } from "@playwright/test";

/**
 * Page readiness for interaction tests, without waiting for the network to go quiet.
 *
 * "networkidle" never settles quickly on this site: the homepage hero streams its looping video
 * with range requests, and every visible <Link> triggers RSC prefetches in waves. On a cold server
 * that alone took over 20 s and pushed tests past their 30 s timeout. What the tests actually need
 * is the document loaded (images, fonts, CSS) and React hydrated, so clicks, toggles and focus
 * handlers are live.
 */
export async function waitHydrated(page: Page): Promise<void> {
  // React attaches its props to every DOM node it has hydrated; the header language toggle is a
  // client component on every page, so it is a reliable "the app is interactive" signal.
  await page.waitForFunction(() => {
    const el = document.querySelector("header button");
    return !!el && Object.keys(el).some((k) => k.startsWith("__reactProps$"));
  }, null, { timeout: 15_000 });
}

/** page.goto() that resolves once the page is loaded and hydrated (see waitHydrated). */
export async function gotoReady(page: Page, url: string): Promise<Response | null> {
  const response = await page.goto(url, { waitUntil: "load" });
  await waitHydrated(page);
  return response;
}

/**
 * Waits (at most 3 s) for the running, clock-driven entrance animations (page intro words, reveals)
 * to finish, so an axe scan measures final colours instead of text caught mid fade-in.
 * Skipped on purpose: infinite loops (hero video crossfade, logo hover, ring lights), paused
 * animations, and scroll-driven ones (view/scroll timelines) - those never "finish" on their own.
 */
export async function settleEntrances(page: Page): Promise<void> {
  await page.evaluate(() => {
    const pending = document.getAnimations().filter(
      (a) =>
        a.playState === "running" &&
        a.timeline === document.timeline &&
        a.effect?.getComputedTiming().iterations !== Infinity,
    );
    const done = Promise.all(pending.map((a) => a.finished.catch(() => undefined)));
    return Promise.race([done, new Promise((resolve) => setTimeout(resolve, 3000))]);
  });
}
