import Image from "next/image";
import { Reveal } from "@/components/motion/reveal";
import type { home } from "@/content/site";

interface WhyValueGridProps {
  why: typeof home.why;
}

const FLOATING_NODES = [
  {
    id: "org",
    pos: "left-[45%] top-[13%]",
    delay: "[animation-delay:0s]",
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
    id: "calendar",
    pos: "left-[60%] top-[17%]",
    delay: "[animation-delay:0.7s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
        <rect x="4" y="5" width="16" height="15" rx="2.5" />
        <path d="M8 3v4M16 3v4M4 10h16" />
      </svg>
    ),
  },
  {
    id: "data",
    pos: "left-[74%] top-[26%]",
    delay: "[animation-delay:1.4s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
        <ellipse cx="12" cy="6.5" rx="6" ry="2.5" />
        <path d="M6 6.5v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5M6 11.5v5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5v-5" />
      </svg>
    ),
  },
  {
    id: "chart",
    pos: "left-[83%] top-[43%]",
    delay: "[animation-delay:2.1s]",
    icon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5">
        <path d="M4 20h16M7 17v-4M12 17V9M17 17V6" />
        <path d="m6 11 5-4 3 2 4-4" />
      </svg>
    ),
  },
];

/**
 * "Why Cloud Vantage Solutions?" — Centered header, left animated office laptop scene
 * with floating HCM badges, and right 2x2 animated value cards grid.
 */
export function WhyValueGrid({ why }: WhyValueGridProps) {

  const titleParts = why.title.split(" Solutions?");
  const hasTwoTone = titleParts.length === 2;

  return (
    <section
      id="why"
      aria-labelledby="why-title"
      className="relative overflow-hidden bg-linear-to-b from-[#080e1d] via-[#050d1e] to-[#080e1d] py-16 md:py-24"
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
          stroke="rgba(56,189,248,0.3)"
          strokeWidth="1.2"
        />
        <path
          d="M0 115 C 340 45, 600 140, 880 80 C 1140 20, 1300 120, 1440 72"
          stroke="rgba(37,99,235,0.28)"
          strokeWidth="1"
        />
      </svg>

      <div className="site-container relative z-10">
        {/* Top Centered Header */}
        <div className="mx-auto max-w-3xl text-center">
          <h2
            id="why-title"
            className="mt-3 text-3xl font-bold tracking-tight text-white/95 sm:text-4xl lg:text-[2.75rem] lg:leading-tight"
          >
            {hasTwoTone ? (
              <>
                {titleParts[0]}{" "}
                <span className="text-sky-300/85">Solutions?</span>
              </>
            ) : (
              why.title
            )}
          </h2>
          <p className="mx-auto mt-3 max-w-[56ch] text-base text-white/65 md:text-lg">
            {why.intro}
          </p>
          <span
            aria-hidden="true"
            className="mx-auto mt-4 block h-0.5 w-12 rounded-full bg-sky-400/75 shadow-[0_0_12px_rgba(56,189,248,0.7)]"
          />
        </div>

        {/* Left Office Visual + Right 2x2 Value Cards */}
        <div className="mt-10 grid items-center gap-6 lg:grid-cols-[0.95fr_1.15fr] xl:gap-8">
          {/* Left Column: Photorealistic Office Laptop + Animated Floating Arc Badges */}
          <Reveal className="relative overflow-hidden rounded-3xl border border-white/10 bg-[#050c1a] shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]">
            <div data-reveal-item className="relative aspect-[4/3] w-full">
              <Image
                src="/images/why-laptop-office.jpg"
                alt="Oracle Fusion HCM Consulting Partner laptop workspace"
                fill
                sizes="(min-width: 1024px) 560px, 100vw"
                className="object-cover brightness-[0.88]"
              />
              <div className="absolute inset-0 bg-linear-to-r from-transparent via-transparent to-[#050d1e]/50" />

              {/* Animated Laptop Screen Overlay */}
              <div
                aria-hidden="true"
                className="absolute left-[43.8%] top-[41.2%] flex h-[30.2%] w-[37.2%] flex-col justify-between overflow-hidden rounded-[4px] bg-linear-to-br from-[#081736]/95 to-[#050c1e]/95 p-2.5 shadow-[inset_0_0_16px_rgba(56,189,248,0.16)] sm:p-3"
              >
                <div className="flex items-center justify-between gap-1 text-[9px] font-semibold text-white/90 sm:text-[11px]">
                  <span className="flex items-center gap-1.5">
                    <span className="size-1.5 rounded-full bg-sky-400 animate-pulse" />
                    Oracle Fusion HCM
                  </span>
                  <span className="rounded-full bg-sky-400/15 px-1.5 py-0.5 text-[7px] text-sky-300">Live</span>
                </div>
                <div className="flex h-12 items-end gap-1.5 pt-1 sm:h-16">
                  {[45, 72, 58, 86, 68, 94, 78].map((h, idx) => (
                    <span
                      key={idx}
                      style={{ height: `${h}%`, animationDelay: `${idx * 80}ms` }}
                      className="expertise-bar-grow flex-1 rounded-t-xs bg-linear-to-t from-blue-600/80 to-sky-300/90"
                    />
                  ))}
                </div>
              </div>

              {/* Glowing Arc SVG */}
              <svg
                aria-hidden="true"
                viewBox="0 0 400 300"
                fill="none"
                className="pointer-events-none absolute inset-0 size-full"
              >
                <path
                  d="M150 65 C 245 30, 340 85, 345 170"
                  stroke="rgba(56,189,248,0.45)"
                  strokeWidth="1.5"
                  strokeDasharray="4 4"
                />
              </svg>

              {/* Floating Consulting Partner Badge */}
              <div
                aria-hidden="true"
                className="hero-float-card absolute left-[12%] top-[23%] z-20 flex items-center gap-2 rounded-2xl border border-sky-300/30 bg-[#081938]/75 px-3 py-2 shadow-[0_8px_24px_-6px_rgba(56,189,248,0.35)] backdrop-blur-md"
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-5 shrink-0 text-sky-300">
                  <path d="M6.5 18h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.3 8.4 4.5 4.5 0 0 0 6.5 18Z" />
                </svg>
                <span className="text-[10px] font-semibold leading-tight text-white/90 sm:text-xs">
                  Oracle Fusion HCM
                  <br />
                  <span className="font-normal text-white/65">Consulting Partner</span>
                </span>
              </div>

              {/* 4 Floating Animated Icon Badges along Arc */}
              {FLOATING_NODES.map((node) => (
                <div
                  key={node.id}
                  aria-hidden="true"
                  className={`hero-float-card ${node.pos} ${node.delay} absolute z-20 grid size-9 place-items-center rounded-xl border border-sky-300/35 bg-[#091c40]/80 text-white/85 shadow-[0_0_20px_-4px_rgba(56,189,248,0.45)] backdrop-blur-md sm:size-11`}
                >
                  {node.icon}
                </div>
              ))}
            </div>
          </Reveal>

          {/* Right Column: 2x2 Animated Glassmorphic Value Cards */}
          <Reveal stagger={0.08} className="divide-y divide-hairline border-y border-hairline">
            {why.pillars.map((pillar) => (
              <article key={pillar.title} data-reveal-item className="py-5">
                <h3 className="text-lg font-semibold text-ink">{pillar.title}</h3>
                <p className="mt-2 text-base leading-relaxed text-ink-2">{pillar.text}</p>
              </article>
            ))}
          </Reveal>
        </div>
      </div>
    </section>
  );
}
