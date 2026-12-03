"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";
import { useMotionPreferences } from "./motion-preferences";
import { distance } from "./motion-tokens";

interface MagneticProps {
  children: ReactNode;
  className?: string;
  strength?: number;
}

/**
 * Magnetic pull for the primary CTA (mouse only, motion allowed). Plain transforms with a CSS
 * transition, updated at most once per frame; no animation library.
 */
export function Magnetic({ children, className = "", strength = 0.35 }: MagneticProps) {
  const { reduced } = useMotionPreferences();
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const move = (x: number, y: number) => {
    const el = ref.current;
    if (el) el.style.translate = `${x}px ${y}px`;
  };

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (reduced || e.pointerType !== "mouse" || frame.current) return;
    const { clientX, clientY } = e;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const max = distance.magneticMax;
      const clamp = (v: number) => Math.max(-max, Math.min(max, v));
      move(clamp((clientX - (r.left + r.width / 2)) * strength), clamp((clientY - (r.top + r.height / 2)) * strength));
    });
  };

  return (
    <div
      ref={ref}
      onPointerMove={onPointerMove}
      onPointerLeave={() => {
        // Drop a pending frame, or it re-applies the pull after the pointer has left.
        cancelAnimationFrame(frame.current);
        frame.current = 0;
        move(0, 0);
      }}
      className={`inline-block transition-[translate] duration-300 ease-out ${className}`}
    >
      {children}
    </div>
  );
}

export default Magnetic;
