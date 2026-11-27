"use client";

import Link from "next/link";
import { Magnetic } from "@/components/motion/magnetic";
import { Reveal } from "@/components/motion/reveal";

interface ContactCta3DProps {
  title: string;
  text: string;
  cta: string;
}

const ORBIT_CARDS = [
  {
    id: "hcm",
    label: "Oracle Fusion HCM",
    pos: "left-[2%] top-[44%]",
    delay: "[animation-delay:0s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
        <path d="M6.5 18h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.3 8.4 4.5 4.5 0 0 0 6.5 18Z" />
      </svg>
    ),
  },
  {
    id: "workforce",
    label: "Workforce Transformation",
    pos: "left-[16%] top-[6%]",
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
    id: "modernization",
    label: "HCM Modernization",
    pos: "right-[14%] top-[6%]",
    delay: "[animation-delay:1.6s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
        <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
        <path d="m3 12 9 4.5 9-4.5" />
        <path d="m3 16.5 9 4.5 9-4.5" />
      </svg>
    ),
  },
  {
    id: "optimization",
    label: "Process Optimization",
    pos: "right-[2%] top-[44%]",
    delay: "[animation-delay:2.4s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
        <path d="M4 20h16M7 17v-4M12 17V9M17 17V6" />
        <path d="m6 11 5-4 3 2 4-4" />
      </svg>
    ),
  },
];

const NEXT_STEPS = [
  {
    num: "01",
    label: "Share your needs",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        <path d="M8 9h8M8 13h5" />
      </svg>
    ),
  },
  {
    num: "02",
    label: "Consult with our experts",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <rect x="3" y="4" width="18" height="18" rx="2" />
        <path d="M16 2v4M8 2v4M3 10h18" />
      </svg>
    ),
  },
  {
    num: "03",
    label: "Explore the right solution",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="5" />
        <circle cx="12" cy="12" r="1.5" fill="currentColor" />
      </svg>
    ),
  },
];

export function ContactCta3D({ title, text, cta }: ContactCta3DProps) {
  const parts = title.split("Fusion HCM");
  const hasHighlight = parts.length === 2;

  return (
    <section
      id="contact"
      aria-labelledby="home-contact-title"
      className="relative overflow-hidden bg-linear-to-b from-[#080e1d] via-[#040c1c] to-[#080e1d] pb-20 pt-14 md:pb-28 md:pt-20"
    >
      {/* Subtle bottom glowing wave lines */}
      <svg
        aria-hidden="true"
        viewBox="0 0 1440 140"
        fill="none"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-28 w-full opacity-45"
        preserveAspectRatio="none"
      >
        <path
          d="M0 95 C 280 25, 560 130, 820 65 C 1080 0, 1280 110, 1440 45"
          stroke="rgba(56,189,248,0.35)"
          strokeWidth="1.2"
        />
        <path
          d="M0 115 C 340 45, 600 140, 880 80 C 1140 20, 1300 120, 1440 72"
          stroke="rgba(37,99,235,0.3)"
          strokeWidth="1"
        />
      </svg>

      <div className="site-container relative z-10">
        {/* Two-Column Heroic Contact Stage */}
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-12">
          {/* Left Column: Copy + CTAs */}
          <div className="text-center lg:text-start">
            <div className="inline-flex items-center gap-2 rounded-full border border-sky-400/25 bg-sky-400/[0.06] px-4 py-1 text-[11px] font-semibold tracking-[0.2em] text-sky-300/85 uppercase backdrop-blur-md">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-3.5">
                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
              </svg>
              <span>Let’s Talk HCM</span>
            </div>

            <h2
              id="home-contact-title"
              className="mt-4 text-3xl font-bold leading-tight tracking-tight text-white/95 sm:text-4xl lg:text-[2.85rem]"
            >
              {hasHighlight ? (
                <>
                  {parts[0]}
                  <span className="text-sky-300/90">Fusion HCM</span>
                  {parts[1]}
                </>
              ) : (
                title
              )}
            </h2>

            <p className="mx-auto mt-4 max-w-[44ch] text-base text-white/65 md:text-lg lg:mx-0">
              {text}
            </p>

            <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row lg:justify-start">
              <Magnetic>
                <Link
                  href="/contact"
                  className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-linear-to-r from-[#2563eb] to-[#38bdf8] px-7 text-sm font-semibold text-white shadow-[0_8px_28px_-6px_rgba(56,189,248,0.6)] transition-transform hover:scale-[1.02]"
                >
                  <span>{cta}</span>
                  <span aria-hidden="true">→</span>
                </Link>
              </Magnetic>

              <Link
                href="/services"
                className="inline-flex min-h-11 items-center gap-2.5 text-sm font-medium text-white/80 transition-colors hover:text-white"
              >
                <span className="grid size-7 place-items-center rounded-full border border-white/20 bg-white/[0.05] text-[10px] text-sky-300">
                  ▶
                </span>
                <span>See how we work</span>
              </Link>
            </div>
          </div>

          {/* Right Column: 3D Pedestal Laptop + 4 Orbiting Glass Cards */}
          <div
            aria-hidden="true"
            className="relative mx-auto flex aspect-[4/3] w-full max-w-[500px] select-none items-center justify-center"
          >
            {/* Ambient radial glow */}
            <div className="pointer-events-none absolute inset-6 rounded-full bg-[radial-gradient(circle_at_50%_55%,rgba(56,189,248,0.22),rgba(37,99,235,0.1)_48%,transparent_72%)] blur-2xl" />

            {/* Orbital Ring */}
            <svg viewBox="0 0 460 340" fill="none" className="pointer-events-none absolute inset-0 size-full">
              <ellipse
                cx="230"
                cy="168"
                rx="188"
                ry="104"
                stroke="rgba(56,189,248,0.34)"
                strokeWidth="1.25"
                strokeDasharray="4 5"
              />
            </svg>

            {/* 4 Orbiting Glass Cards */}
            {ORBIT_CARDS.map((card) => (
              <div
                key={card.id}
                className={`hero-float-card ${card.pos} ${card.delay} absolute z-20 flex w-[108px] flex-col items-center gap-1 rounded-2xl border border-sky-300/30 bg-[#091c40]/80 px-2.5 py-2 text-center shadow-[0_8px_24px_-6px_rgba(56,189,248,0.4)] backdrop-blur-xl sm:w-[122px]`}
              >
                <span className="text-sky-200">{card.icon}</span>
                <span className="text-[10px] font-semibold leading-tight text-white/85">
                  {card.label}
                </span>
              </div>
            ))}

            {/* Centerpiece Laptop on Illuminated 3D Pedestal */}
            <div className="relative z-10 mt-14 flex w-[60%] max-w-[290px] flex-col items-center">
              <div className="relative w-full overflow-hidden rounded-t-xl border border-sky-300/25 bg-[#06122a]/95 p-2.5 shadow-[0_12px_36px_-10px_rgba(37,99,235,0.55)]">
                <div className="flex aspect-[16/10] flex-col justify-between rounded-md border border-white/10 bg-linear-to-br from-[#081a3d] to-[#050d20] p-2.5">
                  <div className="flex items-center justify-between text-[9px] font-semibold text-white/90">
                    <span className="flex items-center gap-1.5">
                      <span className="size-1.5 rounded-full bg-sky-400 animate-pulse" />
                      Oracle Fusion HCM
                    </span>
                    <span className="text-[8px] text-sky-300">Live</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 py-1">
                    <div className="rounded bg-white/[0.05] p-1.5">
                      <div className="h-1.5 w-6 rounded bg-sky-300/60" />
                      <div className="mt-1.5 h-3 w-8 rounded bg-white/25" />
                    </div>
                    <div className="flex items-end gap-0.5 rounded bg-white/[0.05] p-1.5">
                      {[45, 75, 55, 92, 70].map((h, i) => (
                        <span
                          key={i}
                          style={{ height: `${h}%`, animationDelay: `${i * 70}ms` }}
                          className="expertise-bar-grow flex-1 rounded-t-xs bg-sky-400/80"
                        />
                      ))}
                    </div>
                    <div className="flex items-center justify-center rounded bg-white/[0.05] p-1.5">
                      <span className="size-6 rounded-full border-2 border-sky-400/80 border-t-transparent" />
                    </div>
                  </div>
                </div>
              </div>
              <div className="h-2 w-[112%] rounded-b-lg bg-linear-to-r from-slate-700 via-slate-400 to-slate-700" />
              <div className="-mt-1 h-4 w-[124%] rounded-[100%] border border-sky-300/45 bg-linear-to-r from-[#071633] via-[#133673] to-[#071633] shadow-[0_0_24px_rgba(56,189,248,0.45)]" />
            </div>
          </div>
        </div>

        {/* Bottom "A Simple Next Step" 3-Step Flow */}
        <Reveal className="mt-12 rounded-2xl border border-white/10 bg-[#071329]/65 p-5 backdrop-blur-xl sm:p-6">
          <div data-reveal-item className="flex flex-col items-stretch justify-between gap-4 lg:flex-row lg:items-center">
            <div className="shrink-0 text-center lg:pe-4 lg:text-start">
              <p className="text-sm font-bold leading-snug text-white/95 sm:text-base">
                A Simple
                <br className="hidden lg:block" /> Next Step
              </p>
            </div>

            <div className="flex flex-1 flex-col items-stretch gap-3 md:flex-row md:items-center">
              {NEXT_STEPS.map((step, i) => (
                <div key={step.num} className="flex flex-1 items-center gap-3">
                  <div className="flex flex-1 items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 transition-colors hover:border-sky-300/35">
                    <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-sky-300/25 bg-sky-400/10 text-sky-300">
                      {step.icon}
                    </span>
                    <div>
                      <p className="text-[11px] font-semibold tabular-nums text-sky-300/85">
                        {step.num}
                      </p>
                      <p className="text-xs font-medium text-white/85 sm:text-sm">
                        {step.label}
                      </p>
                    </div>
                  </div>
                  {i < NEXT_STEPS.length - 1 && (
                    <span aria-hidden="true" className="hidden text-sky-300/60 md:inline">
                      →
                    </span>
                  )}
                </div>
              ))}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
