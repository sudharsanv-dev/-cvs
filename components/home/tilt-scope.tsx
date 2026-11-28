"use client";

import { useEffect, useRef, type ReactNode } from "react";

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
    const fine = window.matchMedia("(hover: hover) and (pointer: fine)");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
    let active: HTMLElement | null = null;
    let frame = 0;
    let last: PointerEvent | null = null;

    const reset = (el: HTMLElement | null) => {
      if (!el) return;
      el.classList.remove("is-tilting");
      el.style.setProperty("--tx", "0");
      el.style.setProperty("--ty", "0");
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
      const e = last;
      if (!e) return;
      let target = active && inside(layoutRect(active), e) ? active : null;
      if (!target) {
        // Hit-test the current point, not e.target: after a scroll the stored event's target is
        // whatever was under the cursor at the last pointermove.
        const under = document.elementFromPoint(e.clientX, e.clientY);
        const hit = under?.closest<HTMLElement>("[data-tilt]") ?? null;
        target = hit && root.contains(hit) && inside(layoutRect(hit), e) ? hit : null;
      }
      if (target !== active) {
        reset(active);
        active = target;
      }
      if (!active) return;
      const r = layoutRect(active);
      const x = Math.min(0.5, Math.max(-0.5, (e.clientX - r.left) / r.width - 0.5));
      const y = Math.min(0.5, Math.max(-0.5, (e.clientY - r.top) / r.height - 0.5));
      active.classList.add("is-tilting");
      active.style.setProperty("--tx", x.toFixed(3));
      active.style.setProperty("--ty", y.toFixed(3));
    };

    const onMove = (e: PointerEvent) => {
      if (!fine.matches || reduce.matches || e.pointerType === "touch") return;
      last = e;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    const onLeave = () => {
      last = null;
      reset(active);
      active = null;
    };

    // Content can scroll under a still pointer (page wheel, carousel swipe, keyboard), which fires
    // no pointermove: re-run the hit test so the tilt follows whatever is under the cursor now.
    const onScroll = () => {
      if (last && !frame) frame = requestAnimationFrame(apply);
    };

    root.addEventListener("pointermove", onMove, { passive: true });
    root.addEventListener("pointerleave", onLeave);
    root.addEventListener("scroll", onScroll, { capture: true, passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      root.removeEventListener("pointermove", onMove);
      root.removeEventListener("pointerleave", onLeave);
      root.removeEventListener("scroll", onScroll, { capture: true });
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
