"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { useMotionPreferences } from "./motion-preferences";

/**
 * Plays a section visual once it is well into view: sets data-visual="pending" on mount and
 * "played" when 40% visible (reverts when it leaves below, so it replays on the way down).
 * No attribute at all = static final state (no JS, reduced motion).
 */
export function LayerActivate({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const { reduced } = useMotionPreferences();

  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    el.setAttribute("data-visual", "pending");
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.4) el.setAttribute("data-visual", "played");
        else if (entry.boundingClientRect.top > 0) el.setAttribute("data-visual", "pending");
      },
      { threshold: [0, 0.4] },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      el.removeAttribute("data-visual");
    };
  }, [reduced]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export default LayerActivate;
