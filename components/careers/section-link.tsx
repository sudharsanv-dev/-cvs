"use client";

import type { MouseEvent, ReactNode } from "react";

/**
 * An in-page link to a section further down the page. Without JavaScript it is a plain anchor.
 * With JavaScript it scrolls smoothly (instantly when the visitor prefers reduced motion) and moves
 * keyboard / screen-reader focus to `focusId` (an element with tabIndex={-1}), so the next Tab
 * continues inside that section instead of back in the hero.
 */
export function SectionLink({ targetId, focusId, className, children }: {
  targetId: string;
  /** Element that receives focus after the jump; defaults to the target itself. */
  focusId?: string;
  className?: string;
  children: ReactNode;
}) {
  const go = (e: MouseEvent<HTMLAnchorElement>) => {
    // Let modified clicks (new tab/window) behave like a normal link.
    if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    const target = document.getElementById(targetId);
    if (!target) return;
    e.preventDefault();
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    (document.getElementById(focusId ?? targetId) ?? target).focus({ preventScroll: true });
    // Keep the address shareable, as the plain anchor would (without a second, instant jump).
    if (location.hash !== `#${targetId}`) window.history.pushState(null, "", `#${targetId}`);
  };
  return (
    <a href={`#${targetId}`} className={className} onClick={go}>
      {children}
    </a>
  );
}
