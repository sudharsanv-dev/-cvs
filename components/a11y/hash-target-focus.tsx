"use client";

import { useEffect } from "react";

/**
 * Same-page jump links ("#contact") are client-side navigations in Next.js: <Link> prevents the
 * native fragment navigation and only calls scrollIntoView(), so focus stays on the link and a
 * keyboard user's next Tab goes back to where they started. This helper restores what a native
 * fragment jump should give them: the target receives focus, so the next Tab continues inside it.
 *
 * Opt-in, so unrelated hash links keep their own behaviour:
 * - the jump target (the element whose id is in the hash) carries `data-hash-target`;
 * - optionally one descendant carries `data-hash-focus` to receive focus instead of the target
 *   itself (for example the form inside a section, so Tab reaches its first field next).
 *
 * The URL hash still updates (history.pushState, which Next.js syncs into its router), the scroll
 * is smooth unless the visitor prefers reduced motion or paused motion on the site, and focus is
 * moved with preventScroll so the two never fight. Programmatic focus follows :focus-visible
 * heuristics: a keyboard activation shows the focus ring, a mouse click does not.
 * Without JavaScript the link is a plain fragment link and the browser lands on the target.
 *
 * Mount it once anywhere on a page that has such targets; several mounts share one listener.
 */
export const HASH_TARGET_ATTR = "data-hash-target";
export const HASH_FOCUS_ATTR = "data-hash-focus";

let mounts = 0;

function prefersInstantScroll(): boolean {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    document.documentElement.dataset.motionPaused === "true"
  );
}

function findTarget(hash: string): HTMLElement | null {
  if (hash.length < 2) return null;
  let id: string;
  try {
    id = decodeURIComponent(hash.slice(1));
  } catch {
    return null;
  }
  const el = document.getElementById(id);
  return el && el.hasAttribute(HASH_TARGET_ATTR) ? el : null;
}

/** Focuses the jump target (or its marked descendant) and scrolls the target into view. */
export function focusHashTarget(target: HTMLElement): void {
  const focusEl = target.querySelector<HTMLElement>(`[${HASH_FOCUS_ATTR}]`) ?? target;
  // A non-interactive element needs tabindex="-1" to take programmatic focus (not a Tab stop).
  if (focusEl.tabIndex < 0 && !focusEl.hasAttribute("tabindex")) focusEl.setAttribute("tabindex", "-1");
  focusEl.focus({ preventScroll: true });
  target.scrollIntoView({ behavior: prefersInstantScroll() ? "auto" : "smooth", block: "start" });
}

function onClick(e: MouseEvent): void {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = (e.target as Element | null)?.closest?.("a[href]");
  if (!(link instanceof HTMLAnchorElement)) return;
  if ((link.target && link.target !== "_self") || link.hasAttribute("download")) return;
  const url = new URL(link.href);
  const here = window.location;
  if (url.origin !== here.origin || url.pathname !== here.pathname || url.search !== here.search) return;
  const target = findTarget(url.hash);
  if (!target) return;
  // Runs in the capture phase on window, before React's listener: <Link> sees defaultPrevented
  // and leaves this same-page jump to us.
  e.preventDefault();
  if (url.href !== here.href) window.history.pushState(null, "", url.href);
  focusHashTarget(target);
}

export function HashTargetFocus() {
  useEffect(() => {
    if (mounts++ === 0) window.addEventListener("click", onClick, true);
    return () => {
      if (--mounts === 0) window.removeEventListener("click", onClick, true);
    };
  }, []);
  return null;
}
