"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap, ScrollTrigger } from "./gsap";
import { useMotionPreferences } from "./motion-preferences";

/**
 * Record journey behaviour. A reading line sits at 60% of the viewport height; the person-node
 * follows it down the rail, the rail fills behind it, and each stage becomes active (one more
 * record ring) as its marker crosses the line. One ScrollTrigger, smoothed with quickTo; no
 * React state on scroll. Without JS or with reduced motion, the markup stays a static list
 * (all stages shown complete).
 */
export function JourneyMotion({
  children,
  className = "",
  emptyLabel,
}: {
  children: ReactNode;
  className?: string;
  emptyLabel: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced } = useMotionPreferences();

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const stages = Array.from(root.querySelectorAll<HTMLElement>("[data-journey-stage]"));
    const markers = Array.from(root.querySelectorAll<HTMLElement>("[data-journey-marker]"));
    const line = root.querySelector<HTMLElement>("[data-journey-line]");
    const node = root.querySelector<HTMLElement>("[data-journey-node]");
    const label = root.querySelector<HTMLElement>("[data-journey-label]");
    if (!line || !node || !label || markers.length === 0) return;

    let current = -1;
    const setStage = (n: number) => {
      if (n === current) return;
      current = n;
      root.style.setProperty("--rings", String(n));
      stages.forEach((s, i) => {
        s.toggleAttribute("data-active", i < n);
        // Stage visuals play when their stage activates (CSS keyed on data-visual).
        s.setAttribute("data-visual", i < n ? "played" : "pending");
      });
      label.textContent = n > 0 ? (stages[n - 1].dataset.record ?? emptyLabel) : emptyLabel;
    };

    if (reduced) {
      root.removeAttribute("data-motion");
      setStage(stages.length);
      stages.forEach((s) => s.removeAttribute("data-visual")); // static final visuals
      return;
    }

    root.setAttribute("data-motion", "on");
    let pos: number[] = [];
    const yTo = gsap.quickTo(node, "y", { duration: 0.35, ease: "power3.out" });
    const fillTo = gsap.quickTo(line, "scaleY", { duration: 0.35, ease: "power3.out" });

    const layout = () => {
      const top = root.getBoundingClientRect().top;
      pos = markers.map((m) => m.getBoundingClientRect().top + m.offsetHeight / 2 - top);
      line.style.top = `${pos[0]}px`;
      line.style.height = `${pos[pos.length - 1] - pos[0]}px`;
    };
    const update = () => {
      const first = pos[0];
      const last = pos[pos.length - 1];
      const raw = window.innerHeight * 0.6 - root.getBoundingClientRect().top;
      const y = Math.min(last, Math.max(first, raw));
      yTo(y);
      fillTo(last > first ? (y - first) / (last - first) : 1);
      setStage(pos.filter((p) => p <= raw + 1).length); // unclamped: no stage is active before the first marker
    };

    layout();
    gsap.set(node, { y: pos[0] });
    gsap.set(line, { scaleY: 0, transformOrigin: "50% 0%" });
    const st = ScrollTrigger.create({
      trigger: root,
      start: "top bottom",
      end: "bottom top",
      onUpdate: update,
      onRefresh: () => {
        layout();
        update();
      },
    });
    update();
    // Re-measure only this journey once fonts settle; a global ScrollTrigger.refresh() here
    // re-measured every trigger on the page during load (Phase 6 profiling).
    let alive = true;
    document.fonts?.ready.then(() => {
      if (!alive) return;
      layout();
      update();
    });

    return () => {
      alive = false;
      st.kill();
      gsap.killTweensOf([node, line]);
      gsap.set([node, line], { clearProps: "all" });
      root.removeAttribute("data-motion");
      stages.forEach((s) => s.removeAttribute("data-visual"));
    };
  }, [reduced, emptyLabel]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export default JourneyMotion;
