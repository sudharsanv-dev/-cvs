"use client";

import React, { useEffect, useRef } from "react";
import { useMotionPreferences } from "./motion-preferences";
import { dur } from "./motion-tokens";

interface CountUpProps {
  value: string; // e.g. "20+", "30+"
  className?: string;
}

export function CountUp({ value, className = "" }: CountUpProps) {
  const { reduced } = useMotionPreferences();
  const spanRef = useRef<HTMLSpanElement>(null);
  const containerRef = useRef<HTMLSpanElement>(null);

  // Extract numeric part and suffix
  const match = value.match(/^(\d+)(.*)$/);
  const targetNumber = match ? parseInt(match[1], 10) : 0;
  const suffix = match ? match[2] : "";

  useEffect(() => {
    if (reduced || !spanRef.current || !containerRef.current) return;

    const targetEl = spanRef.current;
    // The server renders the final value (no-JS, print, snippets); reset only once JS can animate it.
    targetEl.textContent = "0";
    let frame = 0;
    // Start as soon as any part is visible: a partly visible "0+" must never sit still.
    const io = new IntersectionObserver((entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const start = performance.now();
      const total = dur.count * 1000;
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / total);
        const eased = 1 - (1 - t) * (1 - t); // power2.out
        targetEl.textContent = Math.round(targetNumber * eased).toString();
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    io.observe(containerRef.current);

    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      targetEl.textContent = targetNumber.toString();
    };
  }, [reduced, targetNumber]);

  return (
    <span ref={containerRef} className={`tabular-nums inline-flex items-baseline ${className}`}>
      {/* Screen readers and no-JS see the full text directly */}
      <span className="sr-only">{value}</span>

      {/* Visual display */}
      {reduced ? (
        <span aria-hidden="true">{value}</span>
      ) : (
        <span aria-hidden="true" className="inline-flex">
          <span ref={spanRef}>{targetNumber}</span>
          <span>{suffix}</span>
        </span>
      )}
    </span>
  );
}

export default CountUp;
