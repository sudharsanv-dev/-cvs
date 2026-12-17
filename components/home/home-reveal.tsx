"use client";

import { useEffect } from "react";
import { dur } from "@/components/motion/motion-tokens";

/**
 * Homepage scroll reveal for every section BELOW the hero (the hero is never selected).
 *
 * One-shot, not scroll-scrubbed: each block fades and rises once when it first scrolls into
 * view, then stays fully opaque, so text is never left half-transparent wherever the visitor
 * stops scrolling. Blocks already on screen when the page loads are left as they are (no
 * flicker), and nothing is hidden without JavaScript, under prefers-reduced-motion or when
 * IntersectionObserver is missing. The footer "Pause animations" control makes the entrance
 * jump to its end state (globals.css). Styles: app/home-sections.css ("Scroll reveal").
 */
const TARGETS = [
  ".home-services .sig-eyebrow",
  ".home-section-title",
  ".home-service",
  "#hero-stats > div:first-child",
  ".journey-copy",
  ".journey-steps",
  ".journey-panel",
  ".delivery-art",
  ".home-delivery-layout > div:not(.delivery-art) > :not(ul)",
  ".home-delivery-layout li",
  ".discovery-intro .practice-heading",
  ".contact-icon-list li",
  ".discovery-form",
].join(",");

/** Siblings that enter together are staggered using shared tokens (capped at staggerCapMs). */
const STEP_MS = dur.staggerMs;
const MAX_STEPS = Math.floor(dur.staggerCapMs / dur.staggerMs);

export function HomeReveal() {
  useEffect(() => {
    const root = document.querySelector<HTMLElement>(".reference-home");
    if (!root || !("IntersectionObserver" in window)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const items = [...root.querySelectorAll<HTMLElement>(TARGETS)].filter((el) => !el.closest(".skyline-hero"));
    const viewport = window.innerHeight;
    const waiting: HTMLElement[] = [];

    for (const el of items) {
      const box = el.getBoundingClientRect();
      if (box.top < viewport && box.bottom > 0) {
        el.dataset.reveal = "shown"; // already visible: leave it alone
        continue;
      }
      const siblings = el.parentElement ? [...el.parentElement.children].filter((c) => items.includes(c as HTMLElement)) : [];
      const step = Math.min(Math.max(siblings.indexOf(el), 0), MAX_STEPS);
      if (step) el.style.setProperty("--reveal-delay", `${step * STEP_MS}ms`);
      el.dataset.reveal = "hidden";
      waiting.push(el);
    }

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          (entry.target as HTMLElement).dataset.reveal = "in";
          io.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px 90px 0px", threshold: 0.01 },
    );
    waiting.forEach((el) => io.observe(el));

    // Once an entrance has played, drop it so no finished (filled) animation lingers on the block.
    // Ignore animations bubbling up from children (e.g. the heading's own entrance).
    const settle = (event: AnimationEvent) => {
      const el = event.target as HTMLElement;
      if (el.dataset.reveal === "in" && event.animationName.startsWith("home-reveal")) el.dataset.reveal = "shown";
    };
    root.addEventListener("animationend", settle);

    return () => {
      root.removeEventListener("animationend", settle);
      io.disconnect();
      // Never leave anything hidden if the page tree is torn down mid-way (fast navigation).
      for (const el of waiting) if (el.dataset.reveal === "hidden") el.dataset.reveal = "shown";
    };
  }, []);

  return null;
}

export default HomeReveal;
