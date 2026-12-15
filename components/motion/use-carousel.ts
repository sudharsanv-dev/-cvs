"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * Scroll-snap carousel state for a horizontal track (`overflow-x: auto`, children = slides).
 * `positions` is how many distinct start positions exist (slides - slides in view + 1), `active`
 * the current one. Works in RTL (negative scrollLeft) and re-measures on resize. Pass a `resetKey`
 * that changes whenever the track element remounts (e.g. a filter change) so listeners re-bind.
 */
export function useCarousel<T extends HTMLElement>(count: number, resetKey: string | number = 0) {
  const track = useRef<T>(null);
  const [active, setActive] = useState(0);
  const [positions, setPositions] = useState(1);

  /** Distance between two slide starts, and how many slides fit in view. */
  const measure = useCallback(() => {
    const el = track.current;
    const first = el?.children[0] as HTMLElement | undefined;
    if (!el || !first) return null;
    const second = el.children[1] as HTMLElement | undefined;
    const step = second ? Math.abs(second.offsetLeft - first.offsetLeft) : first.offsetWidth;
    if (!step) return null;
    const perView = Math.max(1, Math.round(el.clientWidth / step));
    return { el, first, step, perView };
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () => {
      const m = measure();
      if (!m) return;
      const max = Math.max(1, count - m.perView + 1);
      setPositions(max);
      setActive(Math.min(Math.round(Math.abs(m.el.scrollLeft) / m.step), max - 1));
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => {
      ro.disconnect();
      el.removeEventListener("scroll", update);
    };
  }, [measure, count, resetKey]);

  const goTo = useCallback((i: number) => {
    const m = measure();
    if (!m) return;
    const target = m.el.children[i] as HTMLElement | undefined;
    const rtl = getComputedStyle(m.el).direction === "rtl";
    const left = target
      ? (rtl ? -(m.el.scrollWidth - target.offsetLeft - target.offsetWidth) : target.offsetLeft)
      : (rtl ? -1 : 1) * i * m.step;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    m.el.scrollTo({ left, behavior: smooth ? "smooth" : "auto" });
  }, [measure]);

  return { track, active, positions, goTo };
}
