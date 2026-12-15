"use client";

import { useState } from "react";
import { StageIcon } from "./lifecycle-art";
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
  arabic?: boolean;
  stages: JourneyStageItem[];
}

const VALID_STAGE_PHOTOS = new Set(["hire", "core-hr", "time", "payroll", "growth", "retirement"]);

type HandoffCopy = {
  worker: string;
  badge: string;
  detail: string;
  nextStage?: string;
  nextLabel?: string;
  tone: "shift" | "payroll" | "neutral";
};

function getHandoffCopy(stageId: string, arabic: boolean): HandoffCopy {
  if (arabic) {
    switch (stageId) {
      case "time":
        return {
          worker: "نادية المنصور · العمليات (مثال توضيحي)",
          badge: "تم اعتماد الوردية",
          detail: "38.5 ساعة مُدققة وجاهزة للترحيل",
          nextStage: "payroll",
          nextLabel: "ترحيل الساعات إلى الرواتب",
          tone: "shift",
        };
      case "payroll":
        return {
          worker: "نادية المنصور · العمليات (مثال توضيحي)",
          badge: "الساعات جاهزة للرواتب",
          detail: "تمت مزامنة 38.5 ساعة معتمدة والتحقق من الاستحقاق",
          nextStage: "time",
          nextLabel: "مراجعة اعتماد الوردية",
          tone: "payroll",
        };
      default:
        return {
          worker: "نادية المنصور · سجل موظف موحّد",
          badge: stageId === "hire" ? "تم قبول العرض" : stageId === "core-hr" ? "السجل الوظيفي نشط" : stageId === "growth" ? "توافق الأهداف والتعلّم" : "احتساب مستحقات نهاية الخدمة",
          detail: "تدفق موحّد على سجل الموظف",
          nextStage: "time",
          nextLabel: "معاينة: اعتماد الوردية ← جاهزية الرواتب",
          tone: "neutral",
        };
    }
  }

  switch (stageId) {
    case "time":
      return {
        worker: "Sample worker: Nadia Al-Mansoor · Operations",
        badge: "Shift approved",
        detail: "38.5 hrs validated · Time card locked",
        nextStage: "payroll",
        nextLabel: "Send approved hours to Payroll",
        tone: "shift",
      };
    case "payroll":
      return {
        worker: "Sample worker: Nadia Al-Mansoor · Operations",
        badge: "Hours ready for payroll",
        detail: "38.5 approved hrs synced · Retro & costing verified",
        nextStage: "time",
        nextLabel: "Review Shift approved state",
        tone: "payroll",
      };
    default:
      return {
        worker: "Sample worker: Nadia Al-Mansoor · Unified record",
        badge:
          stageId === "hire"
            ? "Offer accepted"
            : stageId === "core-hr"
              ? "Worker assignment active"
              : stageId === "growth"
                ? "Goals & learning aligned"
                : "Final pay & record continuity",
        detail: "Every stage updates one continuous employee record",
        nextStage: "time",
        nextLabel: "Try handoff: Shift approved → Payroll ready",
        tone: "neutral",
      };
  }
}

export function JourneyInteractive({
  eyebrow,
  title,
  intro,
  recordLabel,
  prevLabel,
  nextLabel,
  cta,
  arabic = false,
  stages,
}: JourneyInteractiveProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = stages[activeIndex] ?? stages[0];
  const photo = VALID_STAGE_PHOTOS.has(current.id) ? current.id : "hire";
  const go = (delta: number) => setActiveIndex((i) => (i + delta + stages.length) % stages.length);
  const selectById = (id: string) => {
    const idx = stages.findIndex((s) => s.id === id);
    if (idx >= 0) setActiveIndex(idx);
  };
  const handoff = getHandoffCopy(current.id, arabic);

  return (
    <section id="journey" aria-labelledby="journey-title" className="home-journey">
      <div className="home-journey-layout">
        <div className="journey-copy">
          <p className="sig-eyebrow">{eyebrow}</p>
          <h2 id="journey-title" className="mt-3 text-[clamp(1.9rem,3.2vw,2.65rem)] font-semibold leading-tight tracking-tight text-[#F8FAFC]">
            {title}
          </h2>
          <p className="mt-3 max-w-[54ch] text-[rgb(226_232_240/0.8)]">{intro}</p>
        </div>

        <ol className="journey-steps" aria-labelledby="journey-title">
          {stages.map((stage, i) => {
            const active = i === activeIndex;
            return (
              <li key={stage.id} className="journey-step-row" data-active={active ? "true" : undefined}>
                <span className="journey-step-num" dir="ltr" aria-hidden="true">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <button
                  type="button"
                  data-stage={stage.id}
                  aria-controls="journey-detail"
                  aria-pressed={active}
                  onClick={() => setActiveIndex(i)}
                >
                  <span>{stage.step}</span>
                </button>
                <span className="journey-step-record" aria-hidden="true">
                  {stage.record}
                </span>
              </li>
            );
          })}
        </ol>

        <div className="journey-panel sig-glass-card">
          <div className="journey-card-media" aria-hidden="true">
            <picture key={photo}>
              <source srcSet={`/images/home-lifecycle/${photo}.avif`} type="image/avif" />
              <img
                src={`/images/home-lifecycle/${photo}.webp`}
                width={900}
                height={360}
                alt=""
                loading="eager"
                decoding="async"
              />
            </picture>
          </div>

          <span className="journey-chip">
            <StageIcon id={current.id} />
            <span>{current.record}</span>
          </span>

          <div className="journey-controls">
            <button type="button" onClick={() => go(-1)} aria-label={prevLabel} aria-controls="journey-detail" className="sig-round-btn">
              <span aria-hidden="true">‹</span>
            </button>
            <span className="journey-index" dir="ltr">
              {String(activeIndex + 1).padStart(2, "0")} / {String(stages.length).padStart(2, "0")}
            </span>
            <button type="button" onClick={() => go(1)} aria-label={nextLabel} aria-controls="journey-detail" className="sig-round-btn">
              <span aria-hidden="true">›</span>
            </button>
          </div>

          <div id="journey-detail" aria-live="polite" aria-atomic="true" className="journey-detail">
            <div key={current.id} className="journey-detail-body">
              <span className="journey-accent-bar" aria-hidden="true" />
              <div className="journey-heading-row">
                <h3 className="text-[#F8FAFC]">{current.step}</h3>
                <span className="journey-record-caption">{recordLabel}: {current.record}</span>
              </div>
              <div className="journey-handoff" data-tone={handoff.tone}>
                <div className="journey-handoff-top">
                  <span className="journey-handoff-worker">{handoff.worker}</span>
                  <span className="journey-handoff-badge">{handoff.badge}</span>
                </div>
                <div className="journey-handoff-foot">
                  <p>{handoff.detail}</p>
                  {handoff.nextStage && handoff.nextLabel && (
                    <button
                      type="button"
                      className="journey-handoff-btn"
                      onClick={() => selectById(handoff.nextStage!)}
                    >
                      <span>{handoff.nextLabel}</span>
                      <span aria-hidden="true" className="inline-block rtl:-scale-x-100">
                        {handoff.nextStage === "time" && handoff.tone === "payroll" ? "←" : "→"}
                      </span>
                    </button>
                  )}
                </div>
              </div>
              <ul className="journey-highlights">
                {current.highlights.map((item) => (
                  <li key={item}>
                    <span aria-hidden="true" className="journey-check">✓</span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="journey-foot">
              {current.link ? (
                <Link href={`/services/${current.service}`} className="journey-cta-link">
                  <span className="journey-cta-text">
                    <span>{cta} {current.serviceShortTitle}</span>
                    <span aria-hidden="true" className="service-pill-arrow rtl:-scale-x-100">↗</span>
                  </span>
                  <span className="service-card-go" aria-hidden="true">
                    <svg className="service-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="m9 6 6 6-6 6" />
                    </svg>
                  </span>
                </Link>
              ) : (
                <p className="journey-static-note">
                  <span>{current.record} · {arabic ? "استمرارية نهاية الخدمة" : "End-of-lifecycle continuity"}</span>
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
