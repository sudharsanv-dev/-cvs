"use client";

import React, { useRef, useState, useEffect } from "react";
import { gsap, ScrollTrigger, DrawSVGPlugin } from "./gsap";
import { useMotionPreferences } from "./motion-preferences";
import type { home } from "@/content/site";

interface PinnedStackProps {
  why: typeof home.why;
  progressLabel: string;
}

export function PinnedStack({ why, progressLabel }: PinnedStackProps) {
  const { reduced, paused } = useMotionPreferences();
  const rootRef = useRef<HTMLElement>(null);
  const cardsRef = useRef<(HTMLDivElement | null)[]>([]);
  const checkmarksRef = useRef<(SVGPathElement | null)[][]>([[], [], []]);
  const [activeDot, setActiveDot] = useState(0);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const ctx = gsap.context(() => {
      const mm = gsap.matchMedia();

      mm.add(
        {
          isDesktop: "(min-width: 1024px)",
          animate: "(prefers-reduced-motion: no-preference)",
        },
        (context) => {
          const { isDesktop, animate } = context.conditions as {
            isDesktop: boolean;
            animate: boolean;
          };

          if (!isDesktop || !animate || reduced || paused) {
            // Normal batch reveal below 1024px or with reduced motion
            const cards = cardsRef.current.filter(Boolean);
            if (cards.length) {
              ScrollTrigger.batch(cards, {
                start: "top 85%",
                onEnter: (batch) => {
                  gsap.fromTo(
                    batch,
                    { opacity: 0, y: 30 },
                    { opacity: 1, y: 0, stagger: 0.1, duration: 0.6, ease: "power2.out" }
                  );
                },
              });
            }
            return;
          }

          // Desktop pinned sequence
          const cards = cardsRef.current.filter(Boolean);
          if (cards.length < 3) return;

          // Initial stack placement
          gsap.set(cards[0], { y: 0, scale: 1, opacity: 1, zIndex: 30 });
          gsap.set(cards[1], { y: 36, scale: 0.95, opacity: 0.7, zIndex: 20 });
          gsap.set(cards[2], { y: 72, scale: 0.9, opacity: 0.4, zIndex: 10 });

          // Draw checkmarks on first card immediately when pinned scene starts
          const firstChecks = checkmarksRef.current[0].filter(Boolean);
          if (firstChecks.length) {
            gsap.fromTo(firstChecks, { drawSVG: "0%" }, { drawSVG: "100%", duration: 0.6, stagger: 0.1 });
          }

          const tl = gsap.timeline({
            scrollTrigger: {
              trigger: root,
              start: "top top",
              end: "+=220%",
              pin: true,
              scrub: 0.8,
              onUpdate: (self) => {
                const p = self.progress;
                if (p < 0.33) setActiveDot(0);
                else if (p < 0.66) setActiveDot(1);
                else setActiveDot(2);
              },
            },
          });

          // Beat 1: Card 0 moves away, Card 1 moves to front
          tl.to(
            cards[0],
            { y: -120, opacity: 0, scale: 1.05, ease: "power1.inOut" },
            0
          )
            .to(
              cards[1],
              { y: 0, scale: 1, opacity: 1, zIndex: 30, ease: "power1.inOut" },
              0
            )
            .to(
              cards[2],
              { y: 36, scale: 0.95, opacity: 0.7, zIndex: 20, ease: "power1.inOut" },
              0
            );

          // Animate card 1 checkmarks
          const secondChecks = checkmarksRef.current[1].filter(Boolean);
          if (secondChecks.length) {
            tl.fromTo(secondChecks, { drawSVG: "0%" }, { drawSVG: "100%", stagger: 0.08, ease: "power1.out" }, 0.25);
          }

          // Beat 2: Card 1 moves away, Card 2 moves to front
          tl.to(
            cards[1],
            { y: -120, opacity: 0, scale: 1.05, ease: "power1.inOut" },
            0.5
          ).to(
            cards[2],
            { y: 0, scale: 1, opacity: 1, zIndex: 30, ease: "power1.inOut" },
            0.5
          );

          // Animate card 2 checkmarks
          const thirdChecks = checkmarksRef.current[2].filter(Boolean);
          if (thirdChecks.length) {
            tl.fromTo(thirdChecks, { drawSVG: "0%" }, { drawSVG: "100%", stagger: 0.08, ease: "power1.out" }, 0.75);
          }
        }
      );
    }, root);

    return () => ctx.revert();
  }, [reduced, paused]);

  return (
    <section
      ref={rootRef}
      id="why"
      aria-labelledby="why-title"
      className="w-full overflow-x-clip"
    >
      <div className="squircle haze-center mx-2 rounded-feature bg-raised py-24 md:mx-3 md:py-36">
        <div className="site-container">
        {/* Section Header */}
        <div className="mx-auto max-w-3xl text-center">
          <h2 id="why-title" className="type-statement">
            {why.title}
          </h2>
          <p className="mx-auto mt-5 max-w-[48ch] text-lg md:text-xl text-ink-2">
            {why.intro}
          </p>
        </div>

        {/* Progress Rail (visible on desktop when pinned, decorative indicator) */}
        <div
          aria-hidden="true"
          className="mt-8 hidden lg:flex items-center justify-center gap-3"
        >
          {why.pillars.map((p, idx) => (
            <span
              key={p.label}
              className={`h-2.5 rounded-full transition-all duration-300 ${
                activeDot === idx ? "w-8 bg-action" : "w-2.5 bg-hairline"
              }`}
            />
          ))}
        </div>

        {/* Pillar Cards Stack Container */}
        <div className="relative mt-14 grid gap-4 md:mt-18 lg:mt-12 lg:block lg:min-h-[460px]">
          {why.pillars.map((pillar, pillarIndex) => (
            <div
              key={pillar.label}
              ref={(el) => {
                cardsRef.current[pillarIndex] = el;
              }}
              className="glass squircle flex flex-col rounded-card p-7 md:p-8 lg:absolute lg:inset-x-0 lg:mx-auto lg:max-w-2xl"
            >
              <p className="text-sm font-semibold text-link">{pillar.label}</p>
              <h3 className="mt-3 text-2xl font-semibold tracking-tight text-ink">
                {pillar.title}
              </h3>
              <p className="mt-4 text-base text-ink-2">{pillar.text}</p>
              <ul className="mt-6 space-y-3 border-t border-hairline pt-6 text-sm">
                {pillar.points.map((point, pointIndex) => (
                  <li key={point} className="flex items-start gap-3 text-ink">
                    <svg
                      aria-hidden="true"
                      viewBox="0 0 20 20"
                      className="mt-0.5 size-4 shrink-0 text-accent-line"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path
                        ref={(el) => {
                          if (!checkmarksRef.current[pillarIndex]) {
                            checkmarksRef.current[pillarIndex] = [];
                          }
                          checkmarksRef.current[pillarIndex][pointIndex] = el;
                        }}
                        d="M4 10.5l3.5 3.5L16 6"
                      />
                    </svg>
                    {point}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        </div>
      </div>
    </section>
  );
}

export default PinnedStack;
