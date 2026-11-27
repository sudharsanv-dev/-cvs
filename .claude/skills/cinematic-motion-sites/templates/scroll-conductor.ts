"use client";
/**
 * Scroll conductor shared by every pattern in this skill.
 *
 * Native scroll position is the single source of truth: the same scroll offset always
 * produces the same visual state, forward or backward, after reload, with or without
 * Lenis (Lenis drives native scroll, so these listeners keep working).
 *
 * Progress is written to refs / callbacks, never React state, so render loops
 * (canvas, R3F useFrame) can read it every frame without re-rendering React.
 */
import { useEffect, useRef, useSyncExternalStore, type RefObject } from "react";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

/**
 * Calls `onProgress(p)` with 0..1 as `el` travels through the viewport:
 * 0 = section top at viewport top, 1 = section bottom at viewport bottom.
 * At most one measurement per animation frame. Returns a cleanup function.
 */
export function observeScrollProgress(el: HTMLElement, onProgress: (p: number) => void): () => void {
  let raf = 0;
  let last = -1;
  const measure = () => {
    raf = 0;
    const r = el.getBoundingClientRect();
    const range = r.height - window.innerHeight;
    const p = range > 0 ? clamp01(-r.top / range) : r.top <= 0 ? 1 : 0;
    if (p !== last) {
      last = p;
      onProgress(p);
    }
  };
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(measure);
  };
  measure();
  window.addEventListener("scroll", schedule, { passive: true });
  window.addEventListener("resize", schedule);
  return () => {
    cancelAnimationFrame(raf);
    window.removeEventListener("scroll", schedule);
    window.removeEventListener("resize", schedule);
  };
}

/** Hook form: returns a ref holding the latest 0..1 progress of `sectionRef`. */
export function useScrollProgress(sectionRef: RefObject<HTMLElement | null>) {
  const progress = useRef(0);
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    return observeScrollProgress(el, (p) => {
      progress.current = p;
    });
  }, [sectionRef]);
  return progress;
}

/**
 * Copy "beats": any descendant of `root` with `data-from` / `data-to` (0..1) gets a
 * `data-active` attribute while progress is inside its window. Style the fade in CSS:
 *   className="opacity-0 transition-opacity duration-500 data-active:opacity-100 motion-reduce:opacity-100"
 * Returns an updater to call with each new progress value.
 */
export function createBeats(root: HTMLElement): (p: number) => void {
  const nodes = Array.from(root.querySelectorAll<HTMLElement>("[data-from]")).map((el) => ({
    el,
    from: Number(el.dataset.from ?? 0),
    to: Number(el.dataset.to ?? 1),
    on: false,
  }));
  return (p) => {
    for (const n of nodes) {
      const on = p >= n.from && (p < n.to || n.to >= 1);
      if (on !== n.on) {
        n.on = on;
        n.el.toggleAttribute("data-active", on);
      }
    }
  };
}

/** Scroll the window so that `el`'s progress equals `p` (for step rails / chapter nav). */
export function scrollToProgress(el: HTMLElement, p: number, smooth = true) {
  const top = el.getBoundingClientRect().top + window.scrollY;
  const range = el.offsetHeight - window.innerHeight;
  window.scrollTo({ top: top + clamp01(p) * Math.max(0, range), behavior: smooth ? "smooth" : "auto" });
}

const REDUCED = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (cb: () => void) => {
  const m = window.matchMedia(REDUCED);
  m.addEventListener("change", cb);
  return () => m.removeEventListener("change", cb);
};

/** true when the user asked for reduced motion. Server render assumes false. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

/** true while `ref` is within `margin` of the viewport (use it to pause render loops). */
export function useInViewport(ref: RefObject<Element | null>, margin = "200px"): boolean {
  const state = useRef(false);
  const listeners = useRef(new Set<() => void>());
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        state.current = e.isIntersecting;
        listeners.current.forEach((l) => l());
      },
      { rootMargin: margin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, margin]);
  return useSyncExternalStore(
    (cb) => {
      listeners.current.add(cb);
      return () => listeners.current.delete(cb);
    },
    () => state.current,
    () => false,
  );
}
