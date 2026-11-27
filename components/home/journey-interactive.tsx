"use client";

import { useState, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";

export interface JourneyStageItem {
  id: string;
  step: string;
  service: string;
  serviceShortTitle: string;
  record: string;
  highlights: readonly string[];
}

export interface JourneyLayerItem {
  label: string;
  service: string;
  serviceShortTitle: string;
}

interface JourneyInteractiveProps {
  title: string;
  intro: string;
  recordLabel: string;
  prevLabel: string;
  nextLabel: string;
  cta: string;
  stages: JourneyStageItem[];
  experienceLayer: JourneyLayerItem;
  dataLayer: JourneyLayerItem;
}

const STAGE_ICONS: Record<string, ReactNode> = {
  hire: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <circle cx="9.5" cy="7.5" r="3" />
      <path d="M4 19a5.5 5.5 0 0 1 11 0" />
      <path d="M19 8v6M16 11h6" />
    </svg>
  ),
  "core-hr": (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <circle cx="9" cy="8" r="2.5" />
      <path d="M4.5 18a4.5 4.5 0 0 1 9 0" />
      <circle cx="16.5" cy="9" r="2" />
      <path d="M15 18a3.5 3.5 0 0 1 5.5-2.8" />
    </svg>
  ),
  time: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
      <path d="M8 2.5v4M16 2.5v4M3.5 9.5h17" />
      <path d="M12 13v2.5l1.8 1" />
    </svg>
  ),
  payroll: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <ellipse cx="12" cy="6.5" rx="6" ry="2.5" />
      <path d="M6 6.5v4c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5v-4" />
      <path d="M6 10.5v4c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5v-4" />
      <path d="M6 14.5v3c0 1.38 2.69 2.5 6 2.5s6-1.12 6-2.5v-3" />
    </svg>
  ),
  growth: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <path d="M2 6.5A2.5 2.5 0 0 1 4.5 4H11v15H4.5A2.5 2.5 0 0 1 2 16.5v-10Z" />
      <path d="M22 6.5A2.5 2.5 0 0 0 19.5 4H13v15h6.5a2.5 2.5 0 0 0 2.5-2.5v-10Z" />
    </svg>
  ),
  retirement: (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" className="size-4">
      <path d="M12 3a8 8 0 0 0-8 8h16a8 8 0 0 0-8-8Z" />
      <path d="M12 11v9M7 20h10" />
    </svg>
  ),
};

// Grid positions matching the 2x3 rooms inside public/images/journey-office-6rooms.jpg
const ROOM_SLOTS = [
  "left-[9.5%] top-[10%] w-[26.5%] h-[39%]", // 0: Hire (top-left)
  "left-[36.8%] top-[10%] w-[26.5%] h-[39%]", // 1: Core HR (top-middle)
  "left-[64%] top-[10%] w-[26.5%] h-[39%]", // 2: Time & Absence (top-right)
  "left-[9.5%] top-[51%] w-[26.5%] h-[39%]", // 3: Payroll (bottom-left)
  "left-[36.8%] top-[51%] w-[26.5%] h-[39%]", // 4: Talent Growth (bottom-middle)
  "left-[64%] top-[51%] w-[26.5%] h-[39%]", // 5: Retirement (bottom-right)
];

export function JourneyInteractive({
  title,
  intro,
  recordLabel,
  prevLabel,
  nextLabel,
  cta,
  stages,
  experienceLayer,
  dataLayer,
}: JourneyInteractiveProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = stages[activeIndex] ?? stages[0];

  const handlePrev = () => {
    setActiveIndex((prev) => (prev - 1 + stages.length) % stages.length);
  };

  const handleNext = () => {
    setActiveIndex((prev) => (prev + 1) % stages.length);
  };

  // Split title so "Connected Record." gets the soft sky-blue accent like the ChatGPT mockup
  const titleParts = title.split("One ");
  const hasSplitTitle = titleParts.length === 2;

  return (
    <section
      id="journey"
      aria-labelledby="journey-title"
      className="journey-grid relative overflow-hidden"
    >
      <div className="site-container relative z-10">
        {/* Top Centered Header */}
        <div className="mx-auto max-w-3xl text-center">
          <h2 id="journey-title" className="type-statement text-white/90">
            {hasSplitTitle ? (
              <>
                {titleParts[0]}One{" "}
                <span className="block text-[#82d1eb]">{titleParts[1]}</span>
              </>
            ) : (
              title
            )}
          </h2>
          <p className="mx-auto mt-4 max-w-[52ch] text-base text-white/60 md:text-lg">
            {intro}
          </p>
        </div>

        {/* Experience Layer Connector Pill */}
        <div className="mx-auto mt-8 flex max-w-4xl items-center gap-3">
          <span aria-hidden="true" className="hidden h-px flex-1 bg-linear-to-r from-transparent via-sky-400/25 to-sky-400/40 sm:block" />
          <Link
            href={`/services/${experienceLayer.service}`}
            className="mx-auto inline-flex items-center gap-2.5 rounded-full border border-sky-400/25 bg-[#09152b]/80 px-5 py-2 text-xs font-medium text-white/80 backdrop-blur-md transition-colors hover:border-sky-300/45 hover:text-white sm:text-sm"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-4 text-sky-300/80">
              <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
              <path d="m3 12 9 4.5 9-4.5" />
              <path d="m3 16.5 9 4.5 9-4.5" />
            </svg>
            <span className="text-white/60">{experienceLayer.label}</span>
            <span aria-hidden="true" className="text-white/25">|</span>
            <span className="font-semibold text-white/90">{experienceLayer.serviceShortTitle}</span>
          </Link>
          <span aria-hidden="true" className="hidden h-px flex-1 bg-linear-to-l from-transparent via-sky-400/25 to-sky-400/40 sm:block" />
        </div>

        {/* Main Interactive Two-Column Stage */}
        <div className="journey-stage mt-6 grid items-start gap-4 lg:grid-cols-[minmax(260px,0.82fr)_2fr]">
          {/* Left Column: Active Stage Detail Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-sky-300/20 bg-linear-to-b from-[#0b1a36]/80 to-[#060f22]/90 p-6 shadow-[0_16px_40px_-16px_rgba(0,0,0,0.8),inset_0_1px_0_rgba(255,255,255,0.12)] backdrop-blur-xl">
            <div>
              {/* Counter + Prev/Next Controls */}
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold tabular-nums tracking-wider text-sky-300/80">
                  {String(activeIndex + 1).padStart(2, "0")} / {String(stages.length).padStart(2, "0")}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handlePrev}
                    aria-label={prevLabel} aria-controls="journey-detail"
                    className="inline-flex size-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition-colors hover:border-sky-300/40 hover:bg-white/10 hover:text-white"
                  >
                    <span aria-hidden="true">‹</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleNext}
                    aria-label={nextLabel} aria-controls="journey-detail"
                    className="inline-flex size-8 items-center justify-center rounded-full border border-white/15 bg-white/[0.04] text-white/75 transition-colors hover:border-sky-300/40 hover:bg-white/10 hover:text-white"
                  >
                    <span aria-hidden="true">›</span>
                  </button>
                </div>
              </div>

              {/* Stage Icon & Title */}
              <div id="journey-detail" aria-live="polite" aria-atomic="true" className="mt-6 flex items-center gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-sky-300/25 bg-sky-400/10 text-sky-300">
                  {STAGE_ICONS[current.id]}
                </span>
                <div>
                  <h3 className="text-2xl font-bold tracking-tight text-white/95">
                    {current.step}
                  </h3>
                  <p className="text-xs font-medium text-white/55">
                    {current.serviceShortTitle}
                  </p>
                </div>
              </div>

              {/* Highlights Checkmark List */}
              <ul className="mt-6 space-y-3 text-sm text-white/75">
                {current.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 grid size-4 shrink-0 place-items-center rounded-full border border-sky-300/35 bg-sky-400/15 text-[10px] text-sky-300"
                    >
                      ✓
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              {/* Employee Record Pill */}
              <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.04] px-3.5 py-1.5 text-xs">
                <span className="text-white/55">{recordLabel}:</span>
                <span className="font-semibold text-sky-300">{current.record}</span>
              </div>
            </div>

            {/* Explore CTA */}
            <div className="mt-7">
              <Link
                href={`/services/${current.service}`}
                className="inline-flex min-h-11 w-full items-center gap-2 border-t border-hairline pt-4 text-sm font-semibold text-link hover:text-white"
              >
                <span>{cta} · {current.step}</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>
          </div>

          {/* Right Column: Interactive 6-Room Isometric Office Floorplan */}
          <div className="journey-plan relative overflow-hidden rounded-3xl border border-white/10 bg-[#050b18] shadow-[0_20px_50px_-20px_rgba(0,0,0,0.85)]">
            <div className="relative aspect-[16/9] w-full">
              <Image
                src="/images/journey-office-6rooms.jpg"
                alt=""
                fill
                sizes="(min-width: 1024px) 780px, 100vw"
                className="object-cover brightness-[0.92]"
              />

              {/* 6 Interactive Room Hotspots & Labels */}
              {stages.map((stage, i) => {
                const isActive = i === activeIndex;
                const slotClass = ROOM_SLOTS[i] ?? "";
                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => setActiveIndex(i)}
                    aria-controls="journey-detail"
                    aria-pressed={isActive}
                    className={`${slotClass} group absolute z-10 flex flex-col items-start justify-start rounded-xl p-2 text-start transition-all focus-visible:outline-2 focus-visible:outline-sky-300 ${
                      isActive
                        ? "border border-sky-300/60 bg-sky-400/[0.08] shadow-[inset_0_0_24px_rgba(56,189,248,0.18)]"
                        : "border border-transparent hover:border-white/20 hover:bg-white/[0.03]"
                    }`}
                  >
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[10px] font-semibold backdrop-blur-md transition-colors sm:text-xs ${
                        isActive
                          ? "border border-sky-300/50 bg-[#0b234d]/85 text-white shadow-[0_0_16px_rgba(56,189,248,0.35)]"
                          : "border border-white/12 bg-[#071126]/75 text-white/75 group-hover:text-white"
                      }`}
                    >
                      <span className={isActive ? "text-sky-300" : "text-white/60"}>
                        {STAGE_ICONS[stage.id]}
                      </span>
                      <span>{stage.step}</span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Data Layer Connector Pill */}
        <div className="mx-auto mt-6 flex max-w-4xl items-center gap-3">
          <span aria-hidden="true" className="hidden h-px flex-1 bg-linear-to-r from-transparent via-sky-400/25 to-sky-400/40 sm:block" />
          <Link
            href={`/services/${dataLayer.service}`}
            className="mx-auto inline-flex items-center gap-2.5 rounded-full border border-sky-400/25 bg-[#09152b]/80 px-5 py-2 text-xs font-medium text-white/80 backdrop-blur-md transition-colors hover:border-sky-300/45 hover:text-white sm:text-sm"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" className="size-4 text-sky-300/80">
              <path d="M4 20h16M7 17v-5M12 17V8M17 17v-7" />
            </svg>
            <span className="text-white/60">{dataLayer.label}</span>
            <span aria-hidden="true" className="text-white/25">|</span>
            <span className="font-semibold text-white/90">{dataLayer.serviceShortTitle}</span>
          </Link>
          <span aria-hidden="true" className="hidden h-px flex-1 bg-linear-to-l from-transparent via-sky-400/25 to-sky-400/40 sm:block" />
        </div>
      </div>
    </section>
  );
}
