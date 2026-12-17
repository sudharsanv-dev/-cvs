"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { distance } from "@/components/motion/motion-tokens";

/**
 * Pointer-driven 3D tilt for every descendant marked `data-tilt`.
 * Sets `--tx` / `--ty` (-0.5..0.5, pointer position inside the element) and the
 * `is-tilting` class on the hovered element; CSS in app/homepage.css turns those into
 * perspective rotations. One delegated listener for the whole page; disabled for
 * touch-only pointers and prefers-reduced-motion.
 */
export function TiltScope({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.style.setProperty("--sig-tilt-y", `${distance.maxTiltDeg}deg`);
    root.style.setProperty("--sig-tilt-x", `${(distance.maxTiltDeg * 0.88).toFixed(2)}deg`);
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    const isPaused = () => document.documentElement.getAttribute("data-motion-paused") === "true";
    const calmZoneSelector = "header, nav, form, [role='dialog'], dialog, footer, .assistant-panel, .assistant-launch-wrap";
    let active: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;

    const reset = (el: HTMLElement | null) => {
      if (!el) return;
      el.classList.remove("is-tilting");
      el.style.setProperty("--tx", "0");
      el.style.setProperty("--ty", "0");
    };

    const resetAmbient = () => {
      root.style.setProperty("--amb-on", "0");
    };

    const clearAll = () => {
      last = null;
      if (frame) {
        cancelAnimationFrame(frame);
        frame = 0;
      }
      reset(active);
      active = null;
      resetAmbient();
    };

    /**
     * The element's layout box, ignoring its own transforms. Hit-testing against the tilted
     * box makes the hovered edge pull away from the pointer and flicker, so both "is the
     * pointer still over it" and the tilt amount are measured on this untransformed box.
     */
    const layoutRect = (el: HTMLElement) => {
      const parent = el.offsetParent as HTMLElement | null;
      const pr = parent ? parent.getBoundingClientRect() : { left: 0, top: 0 };
      // offsetLeft/Top ignore the parent's own scroll (e.g. a carousel track), so subtract it.
      const left = pr.left + (parent?.clientLeft ?? 0) + el.offsetLeft - (parent?.scrollLeft ?? 0);
      const top = pr.top + (parent?.clientTop ?? 0) + el.offsetTop - (parent?.scrollTop ?? 0);
      return { left, top, width: el.offsetWidth, height: el.offsetHeight };
    };
    const inside = (r: { left: number; top: number; width: number; height: number }, e: PointerEvent) =>
      e.clientX >= r.left && e.clientX <= r.left + r.width && e.clientY >= r.top && e.clientY <= r.top + r.height;

    const apply = () => {
      frame = 0;
      if (!fine.matches || reduce.matches || isPaused()) {
        clearAll();
        return;
      }
      const e = last;
      if (!e) return;
      const under = document.elementFromPoint(e.clientX, e.clientY);
      if (under?.closest(calmZoneSelector)) {
        reset(active);
        active = null;
        resetAmbient();
        return;
      }

      // Subtle background ambient spotlight on decorated surfaces, excluded from homepage hero.
      const allowAmbient = (root.classList.contains("sig-page") || root.classList.contains("reference-home")) && !under?.closest("#hero-section");
      if (allowAmbient && window.innerWidth > 0 && window.innerHeight > 0) {
        root.style.setProperty("--amb-x", `${((e.clientX / window.innerWidth) * 100).toFixed(2)}%`);
        root.style.setProperty("--amb-y", `${((e.clientY / window.innerHeight) * 100).toFixed(2)}%`);
        root.style.setProperty("--amb-on", "1");
      } else {
        resetAmbient();
      }

      let target = active && inside(layoutRect(active), e) ? active : null;
      if (!target) {
        // Hit-test the current point, not e.target: after a scroll the stored event's target is
        // whatever was under the cursor at the last pointermove.
        const hit = under?.closest<HTMLElement>("[data-tilt]") ?? null;
        target = hit && root.contains(hit) && !hit.closest(calmZoneSelector) && inside(layoutRect(hit), e) ? hit : null;
      }
      if (target !== active) {
        reset(active);
        active = target;
      }
      if (!active) return;
      const r = layoutRect(active);
      if (r.width <= 0 || r.height <= 0) return;
      const x = Math.min(0.5, Math.max(-0.5, (e.clientX - r.left) / r.width - 0.5));
      const y = Math.min(0.5, Math.max(-0.5, (e.clientY - r.top) / r.height - 0.5));
      active.classList.add("is-tilting");
      active.style.setProperty("--tx", x.toFixed(3));
      active.style.setProperty("--ty", y.toFixed(3));
    };

    const onMove = (e: PointerEvent) => {
      if (!fine.matches || reduce.matches || isPaused() || e.pointerType === "touch") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      clearAll();
    };
    const onPreferenceChange = () => {
      if (reduce.matches || !fine.matches || isPaused()) clearAll();
    };

    // Content can scroll under a still pointer (page wheel, carousel swipe, keyboard), which fires
    // no pointermove: re-run the hit test so the tilt follows whatever is under the cursor now.
    const onScroll = () => {
      if (last && !frame && !reduce.matches && !isPaused()) frame = requestAnimationFrame(apply);
    };

    const pauseObserver = new MutationObserver(onPreferenceChange);
    pauseObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion-paused"] });
    reduce.addEventListener("change", onPreferenceChange);
    fine.addEventListener("change", onPreferenceChange);

    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      pauseObserver.disconnect();
      reduce.removeEventListener("change", onPreferenceChange);
      fine.removeEventListener("change", onPreferenceChange);
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("scroll", onScroll);
      clearAll();
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
