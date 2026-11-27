"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { useMotionPreferences } from "@/components/motion/motion-preferences";
import { Reveal } from "@/components/motion/reveal";

interface Commitment3DProps {
  ariaLabel: string;
  commitment: string;
  brandName: string;
}

interface PillarCard {
  id: string;
  title: string;
  text: string;
  icon: ReactNode;
}

const PILLAR_CARDS: readonly PillarCard[] = [
  {
    id: "customer-first",
    title: "Customer First",
    text: "Delivering reliable, high-value Oracle solutions tailored to business needs.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5">
        <path d="m11 17 2 2a1 1 0 1 0 3-3" />
        <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />
        <path d="m21 3 1 11h-2" />
        <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />
        <path d="M3 4h8" />
      </svg>
    ),
  },
  {
    id: "people-development",
    title: "People Development",
    text: "Equipping our employees with continuous learning and industry-relevant training.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5">
        <circle cx="12" cy="7.5" r="2.6" />
        <path d="M7.5 17.5a4.5 4.5 0 0 1 9 0" />
        <circle cx="5.5" cy="9.5" r="2" />
        <path d="M2.5 17.5a3.3 3.3 0 0 1 4.5-3.1" />
        <circle cx="18.5" cy="9.5" r="2" />
        <path d="M21.5 17.5a3.3 3.3 0 0 0-4.5-3.1" />
      </svg>
    ),
  },
  {
    id: "operational-excellence",
    title: "Operational Excellence",
    text: "Ensuring consistent quality, efficiency, and long-term customer success.",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5">
        <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
        <path d="m3 12 9 4.5 9-4.5" />
        <path d="m3 16.5 9 4.5 9-4.5" />
      </svg>
    ),
  },
];

const ORBIT_BADGES = [
  {
    id: "training",
    pos: "left-[4%] top-[44%]",
    delay: "[animation-delay:0s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
        <path d="m2 9 10-4.5L22 9l-10 4.5L2 9Z" />
        <path d="M6.5 11.2v4.3c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4.3" />
      </svg>
    ),
  },
  {
    id: "team",
    pos: "left-[16%] top-[10%]",
    delay: "[animation-delay:0.8s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
        <circle cx="12" cy="8" r="2.5" />
        <path d="M8 17a4 4 0 0 1 8 0" />
        <circle cx="6" cy="10" r="1.8" />
        <circle cx="18" cy="10" r="1.8" />
      </svg>
    ),
  },
  {
    id: "growth",
    pos: "right-[14%] top-[6%]",
    delay: "[animation-delay:1.6s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
        <path d="M4 20h16M7 17v-4M12 17V9M17 17V6" />
        <path d="m6 11 5-4 3 2 4-4" />
      </svg>
    ),
  },
  {
    id: "award",
    pos: "right-[4%] top-[44%]",
    delay: "[animation-delay:2.4s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
        <circle cx="12" cy="9" r="5" />
        <path d="m9 13.5-1.5 7 4.5-2.5 4.5 2.5-1.5-7" />
      </svg>
    ),
  },
];

export function Commitment3D({ ariaLabel, commitment, brandName }: Commitment3DProps) {
  const { reduced } = useMotionPreferences();
  const [activeIndex, setActiveIndex] = useState(1);
  const [tilt, setTilt] = useState<{ index: number; rx: number; ry: number } | null>(null);

  // Highlight "exceptional service" in sky-blue like the reference design
  const highlightPhrase = "exceptional service";
  const parts = commitment.split(highlightPhrase);
  const hasHighlight = parts.length === 2;

  const handleMouseMove = (index: number, e: React.MouseEvent<HTMLButtonElement>) => {
    if (reduced) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;
    setTilt({
      index,
      rx: (0.5 - ny) * 8,
      ry: (nx - 0.5) * 10,
    });
  };

  return (
    <section
      aria-label={ariaLabel}
      className="relative overflow-hidden bg-linear-to-b from-[#080e1d] via-[#040b1a] to-[#080e1d] py-12 md:py-16"
    >
      {/* Subtle bottom glowing wave lines */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 140"
        fill="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full opacity-40"
        preserveAspectRatio="none"
      >
        <path
          d="M0 95 C 280 25, 560 130, 820 65 C 1080 0, 1280 110, 1440 45"
          stroke="rgba(56,189,248,0.32)"
          strokeWidth="1.2"
        />
        <path
          d="M0 115 C 340 45, 600 140, 880 80 C 1140 20, 1300 120, 1440 72"
          stroke="rgba(37,99,235,0.28)"
          strokeWidth="1"
        />
      </svg>

      <div className="site-container relative z-10">
        {/* Top Centered About Us Link Pill (single clean entry, no duplicate) */}
        <div className="text-center">
          <Link
            href="/about"
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-400/[0.06] px-4 py-1 text-[11px] font-semibold tracking-[0.2em] text-sky-300/85 uppercase backdrop-blur-md transition-colors hover:border-sky-300/50 hover:text-white"
          >
            <span>About Us</span>
            <span aria-hidden="true">→</span>
          </Link>
        </div>

        {/* Two-Column Quote + 3D Glass Cloud Pedestal */}
        <div className="mt-6 grid items-center gap-8 lg:grid-cols-[1.1fr_0.9fr] lg:gap-10">
          {/* Left Column: Commitment Quote */}
          <figure className="text-center lg:text-start">
            <blockquote className="text-2xl font-bold leading-snug tracking-tight text-white/95 sm:text-3xl lg:text-[2.35rem] lg:leading-[1.2]">
              “
              {hasHighlight ? (
                <>
                  {parts[0]}
                  <span className="text-sky-300/90">{highlightPhrase}</span>
                  {parts[1]}
                </>
              ) : (
                commitment
              )}
              ”
            </blockquote>
            <span
              aria-hidden="true"
              className="mx-auto mt-6 block h-0.5 w-10 rounded-full bg-sky-400/75 lg:mx-0"
            />
            <figcaption className="mt-4 text-sm font-medium tracking-wide text-white/70">
              {brandName}
            </figcaption>
          </figure>

          {/* Right Column: 3D Translucent Glass Cloud on Pedestal + 4 Orbiting Badges */}
          <div
            aria-hidden="true"
            className="relative mx-auto flex aspect-[4/3] w-full max-w-[440px] select-none items-center justify-center"
          >
            {/* Ambient radial glow */}
            <div className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle_at_50%_55%,rgba(56,189,248,0.22),rgba(37,99,235,0.1)_48%,transparent_72%)] blur-2xl" />

            {/* Elliptical orbit arc */}
            <svg viewBox="0 0 400 300" fill="none" className="pointer-events-none absolute inset-0 size-full">
              <ellipse
                cx="200"
                cy="155"
                rx="165"
                ry="82"
                transform="rotate(-10 200 155)"
                stroke="rgba(56,189,248,0.32)"
                strokeWidth="1.25"
                strokeDasharray="4 5"
              />
            </svg>

            {/* 4 Floating Glass Icon Badges */}
            {ORBIT_BADGES.map((badge) => (
              <div
                key={badge.id}
                className={`hero-float-card ${badge.pos} ${badge.delay} absolute z-20 grid size-11 place-items-center rounded-2xl border border-sky-300/35 bg-[#091c40]/75 text-sky-200 shadow-[0_8px_24px_-6px_rgba(56,189,248,0.4)] backdrop-blur-xl sm:size-12`}
              >
                {badge.icon}
              </div>
            ))}

            {/* 3D Glass Cloud & Pedestal */}
            <div className="relative z-10 mt-6 flex flex-col items-center">
              <div className="relative flex items-center justify-center">
                <svg
                  viewBox="0 0 240 155"
                  className="h-36 w-56 drop-shadow-[0_0_28px_rgba(56,189,248,0.45)] sm:h-40 sm:w-64"
                >
                  <defs>
                    <linearGradient id="aboutCloudGlass" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#e0f2fe" stopOpacity="0.45" />
                      <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.2" />
                      <stop offset="100%" stopColor="#1d63ff" stopOpacity="0.35" />
                    </linearGradient>
                  </defs>
                  <path
                    d="M54 132h132a36 36 0 0 0 5-71.6A48 48 0 0 0 98 46a38 38 0 0 0-44 86Z"
                    fill="url(#aboutCloudGlass)"
                    stroke="rgba(186,230,253,0.6)"
                    strokeWidth="1.8"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center pt-6 text-center">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-6 text-sky-200">
                    <path d="M6.5 18h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.3 8.4 4.5 4.5 0 0 0 6.5 18Z" />
                  </svg>
                  <span className="mt-1 text-xs font-bold leading-tight text-white/95 sm:text-sm">
                    Cloud Vantage
                    <br />
                    <span className="font-medium text-white/75">Solutions</span>
                  </span>
                </div>
              </div>

              {/* Illuminated Circular Pedestal */}
              <div className="-mt-3 h-5 w-52 rounded-[100%] border border-sky-300/45 bg-linear-to-r from-[#071633] via-[#133673] to-[#071633] shadow-[0_0_24px_rgba(56,189,248,0.45)] sm:w-60" />
            </div>
          </div>
        </div>

        {/* Bottom 3-Column Interactive Value Pillars */}
        <Reveal
          stagger={0.08}
          className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3 [perspective:1200px]"
        >
          {PILLAR_CARDS.map((card, i) => {
            const isActive = activeIndex === i;
            const isTilted = !reduced && tilt?.index === i;
            const cardStyle = isTilted
              ? {
                  transform: `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateY(-4px)`,
                }
              : undefined;

            return (
              <div key={card.id} data-reveal-item className="h-full">
                <button
                  type="button"
                  onClick={() => setActiveIndex(i)}
                  onMouseEnter={() => setActiveIndex(i)}
                  onMouseMove={(e) => handleMouseMove(i, e)}
                  onMouseLeave={() => setTilt(null)}
                  style={cardStyle}
                  className={`flex h-full w-full cursor-pointer items-start gap-4 rounded-2xl border p-6 text-start backdrop-blur-xl transition-all duration-300 ease-out [transform-style:preserve-3d] ${
                    isActive
                      ? "-translate-y-1 border-sky-400/60 bg-linear-to-b from-[#0d2452]/90 to-[#07142e]/95 shadow-[0_0_32px_-8px_rgba(56,189,248,0.48)]"
                      : "border-white/10 bg-[#081329]/75 hover:border-sky-300/35 hover:bg-[#0a1834]/85"
                  }`}
                >
                  <span
                    className={`grid size-11 shrink-0 place-items-center rounded-xl border transition-colors ${
                      isActive
                        ? "border-sky-300/40 bg-sky-400/15 text-sky-200"
                        : "border-white/12 bg-white/[0.04] text-sky-300/80"
                    }`}
                  >
                    {card.icon}
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold tracking-tight text-white/95 sm:text-lg">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/65 sm:text-sm">
                      {card.text}
                    </p>
                    <span
                      aria-hidden="true"
                      className={`mt-3 block h-0.5 rounded-full transition-all duration-300 ${
                        isActive ? "w-10 bg-sky-400" : "w-6 bg-sky-400/40"
                      }`}
                    />
                  </div>
                </button>
              </div>
            );
          })}
        </Reveal>
      </div>
    </section>
  );
}
