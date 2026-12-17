"use client";

import { useEffect } from "react";

/**
 * Pauses infinite CSS animations (glows, shimmers, orbit loops) while their element is off screen,
 * and resumes them, exactly where they were, as it comes back into view. Nothing changes on screen:
 * an element is only paused while it cannot be seen. Phones and laptops stop repainting decorative
 * loops the visitor is not looking at.
 *
 * The pause is the data-offscreen-paused attribute (CSS in app/globals.css), not the Web Animations
 * API: calling play() on a CSS animation would override the site's "Pause animations" control.
 */
const ATTR = "data-offscreen-paused";
const RESCAN_MS = 3000;

export function useOffscreenAnimationPause(enabled: boolean) {
  useEffect(() => {
    if (!enabled || typeof document === "undefined" || typeof document.getAnimations !== "function"
      || typeof IntersectionObserver === "undefined") return;

    const observed = new Set<Element>();
    const offscreen = new Set<Element>();
    const syncPause = (el: Element) => {
      if (document.hidden || offscreen.has(el)) el.setAttribute(ATTR, "");
      else el.removeAttribute(ATTR);
    };

    const io = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) offscreen.delete(entry.target);
        else offscreen.add(entry.target);
        syncPause(entry.target);
      }
    }, { rootMargin: "200px 0px" });

    const onVisibility = () => {
      for (const el of observed) syncPause(el);
    };

    const scan = () => {
      for (const el of observed) {
        if (!el.isConnected) {
          io.unobserve(el);
          observed.delete(el);
          offscreen.delete(el);
        }
      }
      for (const animation of document.getAnimations()) {
        const effect = animation.effect as KeyframeEffect | null;
        const target = effect?.target;
        if (!target || observed.has(target) || effect.getTiming().iterations !== Infinity) continue;
        observed.add(target);
        io.observe(target);
        syncPause(target);
      }
    };

    scan();
    document.addEventListener("visibilitychange", onVisibility);
    const timer = window.setInterval(scan, RESCAN_MS);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.clearInterval(timer);
      io.disconnect();
      for (const el of observed) el.removeAttribute(ATTR);
    };
  }, [enabled]);
}
