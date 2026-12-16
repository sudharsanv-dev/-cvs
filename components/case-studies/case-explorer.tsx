"use client";

import { useMemo, useRef, useState } from "react";
import { useCarousel } from "@/components/motion/use-carousel";
import Link from "@/components/localized-link";
import { SigIcon } from "@/components/sig-icon";

const EXPLORE_CASE_ART: Record<string, { avif?: string; webp: string }> = {
  "global-hr-payroll-consolidation": { avif: "/images/explore/payroll.avif", webp: "/images/explore/payroll.webp" },
  "talent-transformation-global-workforce": { avif: "/images/explore/talent.avif", webp: "/images/explore/talent.webp" },
  "workforce-modernization-complex-industry": { avif: "/images/case-studies/case-studies-refinery-portrait.avif", webp: "/images/case-studies/case-studies-refinery-portrait.webp" },
};

const ROLLOUT_MAP_PATH =
  "M18 46L34 55L55 52L76 62L82 82L92 94L104 95L114 82L122 65L108 55L90 42L62 35L30 34Z " +
  "M96 104L115 112L128 134L118 164L106 172L98 152L94 128Z " +
  "M158 46L176 34L202 32L236 28L278 36L294 52L282 72L262 82L252 104L240 84L222 86L205 68L182 72L162 66Z " +
  "M162 76L190 74L205 88L216 110L198 152L180 144L174 114L156 96Z " +
  "M252 126L282 118L298 136L288 156L262 152Z";

function GlobalRolloutMapArt() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="cs-reconcile-svg" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="roll-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#071324" />
          <stop offset="100%" stopColor="#0E223D" />
        </linearGradient>
        <pattern id="roll-dots" width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="1.05" fill="#60A5FA" fillOpacity=".46" />
        </pattern>
      </defs>
      <rect width="320" height="180" fill="url(#roll-bg)" />
      <path d={ROLLOUT_MAP_PATH} fill="url(#roll-dots)" stroke="#38BDF8" strokeOpacity=".22" strokeWidth=".75" />
      {/* Global rollout network trajectories */}
      <g fill="none" strokeLinecap="round">
        <path d="M84 68 Q145 18 182 54" stroke="#60A5FA" strokeWidth="1.6" strokeOpacity=".85" />
        <path d="M182 54 Q212 72 224 88" stroke="#FDE68A" strokeWidth="1.6" strokeOpacity=".9" />
        <path d="M224 88 Q254 102 278 138" stroke="#F59E0B" strokeWidth="1.6" strokeOpacity=".88" />
        <path d="M84 68 Q170 28 242 74" stroke="#38BDF8" strokeWidth="1.2" strokeDasharray="3 4" strokeOpacity=".65" />
      </g>
      {/* Active network hub nodes */}
      {[
        { x: 84, y: 68, glow: "#38BDF8" },
        { x: 182, y: 54, glow: "#60A5FA" },
        { x: 224, y: 88, glow: "#FBBF24" },
        { x: 242, y: 74, glow: "#38BDF8" },
        { x: 278, y: 138, glow: "#FBBF24" },
      ].map((n) => (
        <g key={`${n.x}-${n.y}`}>
          <circle cx={n.x} cy={n.y} r="7" fill={n.glow} fillOpacity=".2" />
          <circle cx={n.x} cy={n.y} r="2.8" fill="#E0F2FE" stroke={n.glow} strokeWidth="1.2" />
        </g>
      ))}
    </svg>
  );
}

function ReconcilingRecordsArt() {
  return (
    <svg viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" className="cs-reconcile-svg" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="rec-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#071324" />
          <stop offset="100%" stopColor="#0B192E" />
        </linearGradient>
        <radialGradient id="rec-floor" cx=".5" cy=".82" r=".42">
          <stop offset="0%" stopColor="#D97706" stopOpacity=".35" />
          <stop offset="60%" stopColor="#38BDF8" stopOpacity=".14" />
          <stop offset="100%" stopColor="#071324" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="rec-pane" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#BAE6FD" stopOpacity=".24" />
          <stop offset="48%" stopColor="#1E3A5F" stopOpacity=".46" />
          <stop offset="100%" stopColor="#0B192E" stopOpacity=".94" />
        </linearGradient>
        <linearGradient id="rec-clasp" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="45%" stopColor="#F59E0B" />
          <stop offset="100%" stopColor="#92400E" />
        </linearGradient>
      </defs>
      <rect width="320" height="180" fill="url(#rec-bg)" />
      <rect width="320" height="180" fill="url(#rec-floor)" />
      {/* Left glass record panel */}
      <rect x="20" y="32" width="122" height="114" rx="12" fill="url(#rec-pane)" stroke="#93C5FD" strokeOpacity=".6" strokeWidth="1.5" />
      <line x1="30" y1="33" x2="132" y2="33" stroke="#E0F2FE" strokeOpacity=".55" strokeWidth="1" />
      <circle cx="52" cy="70" r="11" fill="#7DD3FC" fillOpacity=".4" />
      <path d="M36 96a16 14 0 0 1 32 0" fill="#7DD3FC" fillOpacity=".3" />
      <path d="M80 64h44M80 78h34M38 116h86M38 128h64" stroke="#BAE6FD" strokeOpacity=".65" strokeWidth="3" strokeLinecap="round" />
      {/* Right glass record panel */}
      <rect x="178" y="32" width="122" height="114" rx="12" fill="url(#rec-pane)" stroke="#93C5FD" strokeOpacity=".6" strokeWidth="1.5" />
      <line x1="188" y1="33" x2="290" y2="33" stroke="#E0F2FE" strokeOpacity=".55" strokeWidth="1" />
      <circle cx="210" cy="70" r="11" fill="#7DD3FC" fillOpacity=".4" />
      <path d="M194 96a16 14 0 0 1 32 0" fill="#7DD3FC" fillOpacity=".3" />
      <path d="M238 64h44M238 78h34M196 116h86M196 128h64" stroke="#BAE6FD" strokeOpacity=".65" strokeWidth="3" strokeLinecap="round" />
      {/* 3D interlocking bronze/gold chain-link clasp */}
      <rect x="122" y="75" width="38" height="28" rx="9" fill="#0A192E" fillOpacity=".82" stroke="url(#rec-clasp)" strokeWidth="5.5" />
      <rect x="160" y="75" width="38" height="28" rx="9" fill="#0A192E" fillOpacity=".82" stroke="url(#rec-clasp)" strokeWidth="5.5" />
      <rect x="142" y="84" width="36" height="10" rx="5" fill="url(#rec-clasp)" stroke="#451A03" strokeWidth="1" />
    </svg>
  );
}

export type CaseCard = {
  slug: string;
  title: string;
  description: string;
  href?: string;
  industry: string;
  industryLabel: string;
  icon: string;
  image: string;
  modules: readonly string[];
  metrics: readonly { icon: string; value: string; label: string }[];
};

type Option = { id: string; label: string; icon?: string };

export function CaseExplorer({ cards, filters, industries, labels }: {
  cards: CaseCard[];
  filters: readonly Option[];
  industries: readonly Option[];
  labels: { title: string; filters: string; industry: string; view: string; slides: string; slide: string; empty: string; reset: string; badge: string; results: string };
}) {
  const [moduleId, setModuleId] = useState("all");
  const [industry, setIndustry] = useState("all");
  const shown = useMemo(
    () => cards.filter((c) => (moduleId === "all" || c.modules.includes(moduleId)) && (industry === "all" || c.industry === industry)),
    [cards, moduleId, industry],
  );
  // The track remounts on every filter change (replays the entrance), so the hook re-binds per filter.
  const { track, active, positions, goTo } = useCarousel<HTMLUListElement>(shown.length, `${moduleId}-${industry}`);

  const allButton = useRef<HTMLButtonElement>(null);
  // The empty state (and its reset button, which has focus) unmounts on reset: move focus somewhere stable.
  const reset = () => {
    setModuleId("all");
    setIndustry("all");
    allButton.current?.focus();
  };

  return (
    <section className="cs-explorer" aria-labelledby="cs-scenarios-title">
      <h2 id="cs-scenarios-title" className="cs-scenarios-title">{labels.title}</h2>
      <div className="cs-toolbar">
        <div className="cs-filters" role="group" aria-label={labels.filters}>
          {filters.map((f) => (
            <button key={f.id} ref={f.id === "all" ? allButton : undefined} type="button" className="cs-filter" aria-pressed={moduleId === f.id} onClick={() => setModuleId(f.id)}>
              {f.icon && <SigIcon name={f.icon} />}
              <span>{f.label}</span>
            </button>
          ))}
        </div>
        <label className="cs-industry">
          <span>{labels.industry}</span>
          <select value={industry} onChange={(e) => setIndustry(e.target.value)}>
            {industries.map((o) => (
              <option key={o.id} value={o.id}>{o.label}</option>
            ))}
          </select>
          <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m6 9 6 6 6-6" /></svg>
        </label>
      </div>

      {/* Always mounted, so screen readers announce every filter result change. */}
      <p className="sr-only" role="status">{shown.length ? labels.results.replace("{n}", String(shown.length)) : labels.empty}</p>

      {shown.length === 0 ? (
        <div className="cs-empty">
          <p>{labels.empty}</p>
          <button type="button" className="cs-filter" onClick={reset}>{labels.reset}</button>
        </div>
      ) : (
        <ul ref={track} className="cs-track" key={`${moduleId}-${industry}`}>
          {shown.map((c, i) => {
            const isFeatured = c.slug === "workforce-modernization-complex-industry";
            const isReconcile = c.slug === "reconciling-worker-records";
            const isRollout = c.slug === "planning-a-global-hcm-rollout";
            return (
            <li key={c.slug} className="cs-card" data-tilt="card" data-featured={isFeatured ? "true" : undefined} data-slug={c.slug}>
              <div className="cs-card-head">
                <span className="cs-badge">{labels.badge}</span>
                <p className="cs-chip"><SigIcon name={c.icon} /><span>{c.industryLabel}</span></p>
              </div>
              <div className="cs-card-split">
                <div className="cs-card-copy">
                  <span className="cs-card-bar" aria-hidden="true" />
                  <h3>{c.title}</h3>
                  <p className="cs-card-text">{c.description}</p>
                </div>
                <div className="cs-card-media" aria-hidden="true">
                  {isReconcile ? (
                    <ReconcilingRecordsArt />
                  ) : isRollout ? (
                    <GlobalRolloutMapArt />
                  ) : EXPLORE_CASE_ART[c.slug] ? (
                    <picture>
                      {EXPLORE_CASE_ART[c.slug].avif && <source srcSet={EXPLORE_CASE_ART[c.slug].avif} type="image/avif" />}
                      <img
                        src={EXPLORE_CASE_ART[c.slug].webp}
                        width={isFeatured ? 1024 : 960}
                        height={isFeatured ? 1536 : 600}
                        sizes={isFeatured ? "(max-width: 760px) 84vw, (max-width: 1100px) 42vw, 34vw" : "(max-width: 760px) 84vw, 32vw"}
                        alt=""
                        loading={i < 3 ? "eager" : "lazy"}
                        decoding="async"
                      />
                    </picture>
                  ) : (
                    <img src={`/images/case-studies/${c.image}.webp`} width="480" height="270" alt="" loading={i < 3 ? "eager" : "lazy"} decoding="async" />
                  )}
                </div>
              </div>
              <span className="cs-card-shine" aria-hidden="true" />
              <div className="cs-card-body">
                <div className="cs-metrics-wrap">
                  <ul className="cs-metrics">
                    {c.metrics.map((m) => (
                      <li key={m.label}>
                        <SigIcon name={m.icon} />
                        <p><strong dir="auto">{m.value}</strong><span>{m.label}</span></p>
                      </li>
                    ))}
                  </ul>
                </div>
                {c.href && (
                  <Link href={c.href} className="cs-card-link">
                    <span className="cs-card-cta">
                      {labels.view}<span className="sr-only">: {c.title}</span>
                      <span aria-hidden="true" className="cs-cta-arrow">↗</span>
                    </span>
                    <span className="cs-card-go" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
                    </span>
                  </Link>
                )}
              </div>
            </li>
            );
          })}
        </ul>
      )}

      {shown.length > 0 && positions > 1 && (
        <div className="cs-dots" role="group" aria-label={labels.slides}>
          {Array.from({ length: positions }, (_, i) => (
            <button key={i} type="button" aria-label={`${labels.slide} ${shown[i]?.title ?? i + 1}`}
              aria-current={Math.min(active, positions - 1) === i ? "true" : undefined} onClick={() => goTo(i)} />
          ))}
        </div>
      )}
    </section>
  );
}
