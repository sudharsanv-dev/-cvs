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

    // Keyboard users get the header back as soon as they press Tab: while hidden it is
    // visibility:hidden, so its links are not focusable or clickable off-screen.
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Tab") setHidden(false);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("keydown", onKey);
      cancelAnimationFrame(frame);
    };
  }, [reduced]);

  return (
    <div
      ref={ref}
      className={`border-b transition-[transform,visibility,background-color,border-color,backdrop-filter,box-shadow] duration-300 ease-out ${
        hidden ? "invisible -translate-y-full" : "visible translate-y-0"
      } ${
        scrolled
          ? "border-blue-200/[0.24] bg-[#071A38]/58 shadow-[inset_0_1px_0_rgb(255_255_255/0.24),0_18px_42px_-20px_rgba(2,10,26,0.88)] backdrop-blur-2xl backdrop-saturate-[185%]"
          : "border-blue-200/[0.22] bg-gradient-to-b from-[#103062]/58 via-[#0B2652]/48 to-[#071A38]/42 shadow-[inset_0_1px_0_rgb(255_255_255/0.24)] backdrop-blur-2xl backdrop-saturate-[185%]"
      }`}
    >
      <div className="site-container flex h-20 items-center justify-between gap-3">
        {children}
      </div>
    </div>
  );
}

export default HeaderMotion;
