"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMotionPreferences } from "./motion-preferences";

/**
 * Header shell: hides on scroll down (after 120px), returns on scroll up, turns more solid
 * after 24px. Scroll is sampled once per animation frame and React state changes only when
 * the hidden/solid flags actually flip (no re-render per scroll event).
 */
export function HeaderMotion({ children }: { children: ReactNode }) {
  const { reduced } = useMotionPreferences();
  const ref = useRef<HTMLDivElement>(null);
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    let lastY = window.scrollY;
    let frame = 0;

    const update = () => {
      frame = 0;
      const y = window.scrollY;
      setScrolled(y > 24); // React bails out when the value is unchanged
      const el = ref.current;
      const keepVisible =
        reduced || !!el?.contains(document.activeElement) || !!el?.querySelector('[aria-expanded="true"]');
      if (keepVisible || y < 120) setHidden(false);
      else if (y > lastY + 10) setHidden(true);
      else if (y < lastY - 5) setHidden(false);
      lastY = y;
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(frame);
    };
  }, [reduced]);

  return (
    <div
      ref={ref}
      className={`transition-transform duration-300 ease-out ${hidden ? "-translate-y-[130%]" : "translate-y-0"}`}
    >
      <div
        className={`glass squircle relative flex h-16 items-center justify-between gap-3 rounded-full ps-3 pe-2 transition-colors duration-300 ${
          scrolled ? "bg-raised/95 shadow-panel" : ""
        }`}
      >
        {children}
      </div>
    </div>
  );
}

export default HeaderMotion;
