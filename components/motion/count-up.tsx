"use client";

import React, { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "./gsap";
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
    const obj = { val: 0 };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: containerRef.current,
        start: "top bottom", // as soon as any part is visible: a partly visible "0+" must never sit still
        once: true,
        onEnter: () => {
          gsap.to(obj, {
            val: targetNumber,
            duration: dur.count,
            ease: "power2.out",
            onUpdate: () => {
              targetEl.textContent = Math.round(obj.val).toString();
            },
          });
        },
      });
    }, containerRef);

    return () => ctx.revert();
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
          <span ref={spanRef}>0</span>
          <span>{suffix}</span>
        </span>
      )}
    </span>
  );
}

export default CountUp;
