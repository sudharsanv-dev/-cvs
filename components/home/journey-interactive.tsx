"use client";

import { useState } from "react";
import Link from "@/components/localized-link";

export interface JourneyStageItem {
  id: string;
  step: string;
  service: string;
  serviceShortTitle: string;
  /** false: no button (the destination page has nothing on this stage yet). */
  link: boolean;
  record: string;
  highlights: readonly string[];
}

interface JourneyInteractiveProps {
  eyebrow: string;
  title: string;
  intro: string;
  recordLabel: string;
  prevLabel: string;
  nextLabel: string;
  cta: string;
  stages: JourneyStageItem[];
}

export function JourneyInteractive({ eyebrow, title, intro, recordLabel, prevLabel, nextLabel, cta, stages }: JourneyInteractiveProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = stages[activeIndex] ?? stages[0];
  const go = (delta: number) => setActiveIndex((i) => (i + delta + stages.length) % stages.length);

  return (
    <section id="journey" aria-labelledby="journey-title" className="home-journey">
      <div className="home-journey-layout">
        {/* Left: glass detail card */}
        <div className="sig-glass-card p-6 sm:p-8">
          <p className="sig-eyebrow">{eyebrow}</p>
          <h2 id="journey-title" className="mt-3 text-[clamp(1.9rem,3.4vw,2.6rem)] font-semibold leading-tight tracking-tight text-[#EAF2FF]">{title}</h2>
          <p className="mt-3 max-w-[44ch] text-[rgb(234_242_255/0.78)]">{intro}</p>

          <div className="mt-6 flex items-center gap-3">
            <ol className="flex flex-1 items-center gap-1.5" aria-hidden="true">
              {stages.map((s, i) => (
                <li key={s.id} className="flex flex-1 items-center gap-1.5 last:flex-none">
                  <span className={`size-2.5 shrink-0 rounded-full border ${i === activeIndex ? "border-[#38A8FF] bg-[#38A8FF] shadow-[0_0_10px_#38A8FF]" : i < activeIndex ? "border-[#38A8FF] bg-[#38A8FF]/40" : "border-white/40"}`} />
                  {i < stages.length - 1 && <span className="h-px flex-1 bg-white/25" />}
                </li>
              ))}
            </ol>
            <button type="button" onClick={() => go(-1)} aria-label={prevLabel} aria-controls="journey-detail" className="sig-round-btn">
              <span aria-hidden="true">‹</span>
            </button>
            <span className="rounded-full border border-[rgb(86_170_255/0.35)] px-3 py-1 text-xs font-semibold tabular-nums text-[#EAF2FF]">
              {String(activeIndex + 1).padStart(2, "0")} / {String(stages.length).padStart(2, "0")}
            </span>
            <button type="button" onClick={() => go(1)} aria-label={nextLabel} aria-controls="journey-detail" className="sig-round-btn">
              <span aria-hidden="true">›</span>
            </button>
          </div>

          <div id="journey-detail" aria-live="polite" aria-atomic="true" className="mt-6 border-t border-[rgb(86_170_255/0.18)] pt-5">
            <h3 className="text-xl font-semibold text-[#EAF2FF]">{current.step}</h3>
            <p className="text-xs font-medium text-[#56B8FF]">
              {current.serviceShortTitle} · {recordLabel}: {current.record}
            </p>
            <ul className="mt-3 space-y-1.5 text-sm text-[rgb(234_242_255/0.82)]">
              {current.highlights.map((h) => (
                <li key={h} className="flex gap-2">
                  <span aria-hidden="true" className="text-[#56B8FF]">✓</span>
                  {h}
                </li>
              ))}
            </ul>
            {/* The label names the destination page, so stages that share a service say so
                ("See Talent & Recruiting (ORC)" for Hire and Talent Growth). */}
            {current.link && (
              <Link href={`/services/${current.service}`} className="sig-cta-pill mt-6 inline-flex min-h-11 items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold">
                <span>{cta} {current.serviceShortTitle}</span>
                <span aria-hidden="true" className="inline-block rtl:-scale-x-100">↗</span>
              </Link>
            )}
          </div>
        </div>

        <div dir="ltr" className="lifecycle-art" data-tilt="scene">
          <img src="/images/homepage/lifecycle.webp" width="586" height="326" alt="" loading="lazy" />
          {stages.map((stage, index) => (
            <button key={stage.id} type="button" data-stage={stage.id} dir="auto"
              className="stage-hotspot" onClick={() => setActiveIndex(index)}
              aria-pressed={index === activeIndex} aria-controls="journey-detail">
              {stage.step}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
