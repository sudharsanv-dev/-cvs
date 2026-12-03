"use client";

import { useRef, type PointerEvent, type ReactNode } from "react";

interface TiltCardProps {
  children: ReactNode;
  className?: string;
}

/**
 * Card hover: CSS lift + a spotlight that follows the pointer (`.hover-card` in globals.css).
 * No animation library and no 3D tilt (3D transforms on glass panels flicker in Chromium).
 * Pointer position is written to CSS variables once per frame; touch and keyboard users
 * get the static focus state instead.
 */
export function TiltCard({ children, className = "" }: TiltCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const frame = useRef(0);

  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== "mouse" || frame.current) return;
    const { clientX, clientY } = e;
    frame.current = requestAnimationFrame(() => {
      frame.current = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${clientX - r.left}px`);
      el.style.setProperty("--my", `${clientY - r.top}px`);
    });
  };

  return (
    <div ref={ref} onPointerMove={onPointerMove} className={`hover-card group relative rounded-card ${className}`}>
      {children}
    </div>
  );
}

export default TiltCard;
