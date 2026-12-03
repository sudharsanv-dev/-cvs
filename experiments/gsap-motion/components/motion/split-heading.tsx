"use client";

import React, { useRef, useEffect } from "react";
import { gsap, ScrollTrigger, SplitText } from "./gsap";
import { useMotionPreferences } from "./motion-preferences";

interface SplitHeadingProps {
  children: React.ReactNode;
  as?: "h1" | "h2" | "h3" | "blockquote" | "div";
  className?: string;
  id?: string;
  mode?: "lines" | "words-scrub" | "chars";
}

export function SplitHeading({
  children,
  as: Component = "h2",
  className = "",
  id,
  mode = "lines",
}: SplitHeadingProps) {
  const { reduced } = useMotionPreferences();
  const textRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (reduced || !textRef.current) return;
    const el = textRef.current;
    let ctx: gsap.Context | undefined;

    // Set up only as the heading nears the viewport (half a screen ahead), not during
    // hydration: SplitText forces a layout per heading and Home has six below the fold
    // (Phase 6 profiling). The heading is plain, fully visible text until then.
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        io.disconnect();
        ctx = gsap.context(build, el);
      },
      { rootMargin: "0px 0px 50% 0px" },
    );
    io.observe(el);

    function build() {
      if (mode === "lines") {
        const split = new SplitText(el, {
          type: "lines",
          linesClass: "split-line overflow-hidden py-1",
        });

        gsap.from(split.lines, {
          yPercent: 100,
          opacity: 0,
          duration: 0.85,
          stagger: 0.08,
          ease: "expo.out",
          scrollTrigger: {
            trigger: el,
            start: "top 82%",
            once: true,
          },
        });
      } else if (mode === "words-scrub") {
        const split = new SplitText(el, {
          type: "words",
          wordsClass: "split-word inline-block",
        });

        // Scrub a number, not a colour: GSAP can't parse var()/OKLCH and tweened from black
        // (contrast 1:1). CSS mixes ink-3 → ink from --lit, so every frame stays ≥ ink-3 contrast.
        gsap.set(split.words, { "--lit": 0 });
        gsap.to(split.words, {
          "--lit": 1,
          ease: "none",
          stagger: 0.04,
          scrollTrigger: {
            trigger: el,
            start: "top 75%",
            end: "bottom 45%",
            scrub: true,
          },
        });
      } else if (mode === "chars") {
        const split = new SplitText(el, {
          type: "chars",
          charsClass: "split-char inline-block",
        });

        gsap.from(split.chars, {
          y: 20,
          opacity: 0,
          duration: 0.6,
          stagger: 0.015,
          ease: "expo.out",
          scrollTrigger: {
            trigger: el,
            start: "top 85%",
            once: true,
          },
        });
      }
    }

    return () => {
      io.disconnect();
      ctx?.revert();
    };
  }, [reduced, mode]);

  return (
    <Component
      ref={textRef as unknown as React.Ref<never>}
      id={id}
      className={`split-heading ${className}`}
    >
      {children}
    </Component>
  );
}

export default SplitHeading;
