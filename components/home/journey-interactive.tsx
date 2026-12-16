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

const VALID_STAGE_PHOTOS = new Set(["hire", "core-hr", "payroll", "growth", "retirement"]);

type StageVisualCopy = {
  worker: string;
  badge: string;
  caption?: string;
  tone: "shift" | "payroll" | "neutral";
  trailLabel?: string;
  trailNodes?: readonly { text: string; state?: "done" | "active" }[];
  actionTarget?: string;
  actionLabel?: string;
  tiles?: readonly { icon: "briefcase" | "receipt"; label: string }[];
};

function getStageVisualCopy(stageId: string, arabic: boolean): StageVisualCopy {
  if (arabic) {
    switch (stageId) {
      case "hire":
        return {
          worker: "نادية المنصور · مثال توضيحي",
          badge: "تم قبول العرض",
          tone: "neutral",
          trailLabel: "محطة التوظيف",
          trailNodes: [
            { text: "تقديم الطلب", state: "done" },
            { text: "الفرز", state: "done" },
            { text: "قبول العرض", state: "done" },
          ],
        };
      case "core-hr":
        return {
          worker: "نادية المنصور · مثال توضيحي",
          badge: "التعيين الوظيفي نشط",
          caption: "كل مرحلة تحدّث سجل موظف واحدًا متصلاً",
          tone: "neutral",
          trailNodes: [
            { text: "التوظيف", state: "done" },
            { text: "التعيين", state: "active" },
            { text: "جاهز للرواتب" },
          ],
        };
      case "time":
        return {
          worker: "نادية المنصور · العمليات (مثال توضيحي)",
          badge: "تم اعتماد الوردية",
          caption: "38.5 ساعة مُدققة · بطاقة الوقت معتمدة",
          tone: "shift",
          trailNodes: [
            { text: "الجدولة", state: "done" },
            { text: "الاعتماد", state: "active" },
            { text: "جاهز للرواتب" },
          ],
          actionTarget: "payroll",
          actionLabel: "ترحيل الساعات إلى الرواتب",
        };
      case "payroll":
        return {
          worker: "نادية المنصور · العمليات (مثال توضيحي)",
          badge: "الساعات جاهزة للرواتب",
          caption: "تمت مزامنة 38.5 ساعة معتمدة",
          tone: "payroll",
          actionTarget: "time",
          actionLabel: "مراجعة اعتماد الوردية",
        };
      case "growth":
        return {
          worker: "نادية المنصور · مثال توضيحي",
          badge: "توافق الأهداف والتعلّم",
          tone: "neutral",
          trailNodes: [
            { text: "الأهداف" },
            { text: "التعلّم" },
            { text: "النمو", state: "active" },
          ],
        };
      default:
        return {
          worker: "نادية المنصور · مثال توضيحي",
          badge: "استمرارية الأجر والسجل",
          tone: "neutral",
          tiles: [
            { icon: "briefcase", label: "إنهاء الخدمة" },
            { icon: "receipt", label: "المستحقات النهائية" },
          ],
        };
    }
  }

  switch (stageId) {
    case "hire":
      return {
        worker: "Sample worker: Nadia Al-Mansoor",
        badge: "Offer accepted",
        tone: "neutral",
        trailLabel: "Recruitment checkpoint",
        trailNodes: [
          { text: "Applied", state: "done" },
          { text: "Screened", state: "done" },
          { text: "Offer accepted", state: "done" },
        ],
      };
    case "core-hr":
      return {
        worker: "Sample worker: Nadia Al-Mansoor",
        badge: "Worker assignment active",
        caption: "Every stage updates one continuous employee record",
        tone: "neutral",
        trailNodes: [
          { text: "Hire", state: "done" },
          { text: "Assignment", state: "active" },
          { text: "Payroll ready" },
        ],
      };
    case "time":
      return {
        worker: "Sample worker: Nadia Al-Mansoor · Operations",
        badge: "Shift approved",
        caption: "38.5 hrs validated · Time card locked",
        tone: "shift",
        trailNodes: [
          { text: "Schedule", state: "done" },
          { text: "Approve", state: "active" },
          { text: "Payroll-ready" },
        ],
        actionTarget: "payroll",
        actionLabel: "Send approved hours to Payroll",
      };
    case "payroll":
      return {
        worker: "Sample: Nadia Al-Mansoor · Operations",
        badge: "Hours ready for payroll",
        caption: "38.5 approved hrs synced",
        tone: "payroll",
        actionTarget: "time",
        actionLabel: "Review shift approval",
      };
    case "growth":
      return {
        worker: "Sample worker: Nadia Al-Mansoor",
        badge: "Goals & learning aligned",
        tone: "neutral",
        trailNodes: [
          { text: "Goals" },
          { text: "Learning" },
          { text: "Growth", state: "active" },
        ],
      };
    default:
      return {
        worker: "Sample worker: Nadia Al-Mansoor",
        badge: "Final pay & record continuity",
        tone: "neutral",
        tiles: [
          { icon: "briefcase", label: "Offboarding" },
          { icon: "receipt", label: "Final pay" },
        ],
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
  const isTime = current.id === "time";
  const photo = VALID_STAGE_PHOTOS.has(current.id) ? current.id : "hire";
  const go = (delta: number) => setActiveIndex((i) => (i + delta + stages.length) % stages.length);
  const selectById = (id: string) => {
    const idx = stages.findIndex((s) => s.id === id);
    if (idx >= 0) setActiveIndex(idx);
  };
  const visual = getStageVisualCopy(current.id, arabic);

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

        <div className="journey-panel sig-glass-card" data-stage-view={current.id}>
          {isTime ? (
            <div className="journey-shift-visual" aria-hidden="true">
              <picture className="journey-shift-art">
                <img
                  src="/images/home-lifecycle/time-clock.webp"
                  width={1024}
                  height={576}
                  sizes="(max-width: 760px) 92vw, 34vw"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </picture>
              <div className="journey-shift-cards">
                <div className="journey-shift-card">
                  <span className="journey-shift-icon" />
                  <span>{arabic ? "المناوبة المبكرة" : "Early Shift"}</span>
                </div>
                <div className="journey-shift-card">
                  <span className="journey-shift-icon" />
                  <span>{arabic ? "المناوبة النهارية" : "Day Shift"}</span>
                </div>
                <div className="journey-shift-card is-active">
                  <span className="journey-shift-icon" />
                  <span>{arabic ? "المناوبة الليلية" : "Night Shift"}</span>
                </div>
              </div>
              <div className="journey-shift-approved">
                <span className="journey-approved-dot" />
                <span>{arabic ? "معتمد" : "Approved"}</span>
              </div>
            </div>
          ) : (
            <div className="journey-card-media" aria-hidden="true">
              <picture key={photo}>
                <source srcSet={`/images/home-lifecycle/${photo}.avif`} type="image/avif" />
                <img
                  src={`/images/home-lifecycle/${photo}.webp`}
                  width={822}
                  height={300}
                  sizes="(max-width: 760px) 100vw, 42vw"
                  alt=""
                  loading="lazy"
                  decoding="async"
                />
              </picture>
            </div>
          )}

          <div className="journey-panel-top">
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
          </div>

          <div id="journey-detail" aria-live="polite" aria-atomic="true" className="journey-detail">
            <div key={current.id} className="journey-detail-body">
              <span className="journey-accent-bar" aria-hidden="true" />
              <div className="journey-heading-row">
                <h3 className="text-[#F8FAFC]">{current.step}</h3>
                <span className="journey-record-caption">{recordLabel}: {current.record}</span>
              </div>

              <div className="journey-handoff" data-tone={visual.tone}>
                <div className="journey-handoff-top">
                  <span className="journey-handoff-worker">{visual.worker}</span>
                  <span className="journey-handoff-badge">{visual.badge}</span>
                </div>

                {visual.caption && (
                  <p className="journey-handoff-caption">{visual.caption}</p>
                )}

                {visual.trailNodes && (
                  <div className="journey-trail-block">
                    {visual.trailLabel && <span className="journey-trail-label">{visual.trailLabel}</span>}
                    <div className="journey-trail" aria-label={visual.trailLabel ?? current.step}>
                      {visual.trailNodes.map((node, idx) => (
                        <span key={node.text} className="journey-trail-item">
                          <span
                            className={`journey-trail-pill${node.state === "active" ? " is-active" : node.state === "done" ? " is-done" : ""}`}
                          >
                            {node.state === "done" && <span aria-hidden="true">✓ </span>}
                            {node.text}
                          </span>
                          {idx < visual.trailNodes!.length - 1 && (
                            <span aria-hidden="true" className="journey-trail-arrow rtl:-scale-x-100">→</span>
                          )}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {visual.tiles && (
                  <div className="journey-mini-tiles">
                    {visual.tiles.map((t) => (
                      <div key={t.label} className="journey-mini-tile">
                        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                          {t.icon === "briefcase" ? (
                            <>
                              <rect x="3" y="7" width="18" height="13" rx="2" />
                              <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                            </>
                          ) : (
                            <>
                              <path d="M14 2H6a2 2 0 0 0-2 2v16l3-2 3 2 3-2 3 2V8Z" />
                              <path d="M8 10h6M8 14h4" />
                            </>
                          )}
                        </svg>
                        <span>{t.label}</span>
                      </div>
                    ))}
                  </div>
                )}

                {visual.actionTarget && visual.actionLabel && (
                  <div className="journey-handoff-foot">
                    <button
                      type="button"
                      className="journey-handoff-btn"
                      onClick={() => selectById(visual.actionTarget!)}
                    >
                      <span>{visual.actionLabel}</span>
                      <span aria-hidden="true" className="inline-block rtl:-scale-x-100">
                        {visual.actionTarget === "time" ? "←" : "→"}
                      </span>
                    </button>
                  </div>
                )}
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
