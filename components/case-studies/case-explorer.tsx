"use client";

import { useMemo, useRef, useState } from "react";
import { useCarousel } from "@/components/motion/use-carousel";
import Link from "@/components/localized-link";
import { SigIcon } from "@/components/sig-icon";

const EXPLORE_CASE_ART: Record<string, { avif?: string; webp: string }> = {
  "global-hr-payroll-consolidation": { avif: "/images/explore/payroll.avif", webp: "/images/explore/payroll.webp" },
  "talent-transformation-global-workforce": { avif: "/images/explore/talent.avif", webp: "/images/explore/talent.webp" },
  "workforce-modernization-complex-industry": { webp: "/images/case-studies/energy.webp" },
  "planning-a-global-hcm-rollout": { avif: "/images/explore/core-hr.avif", webp: "/images/explore/core-hr.webp" },
};

function ReconcilingRecordsArt() {
  return (
    <svg viewBox="0 0 320 180" className="cs-reconcile-svg" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="rec-pane" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#93C5FD" stopOpacity=".24" />
          <stop offset="100%" stopColor="#0D1B30" stopOpacity=".92" />
        </linearGradient>
        <linearGradient id="rec-clasp" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#F59E0B" />
          <stop offset="50%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#D97706" />
        </linearGradient>
      </defs>
      <rect x="22" y="34" width="122" height="112" rx="12" fill="url(#rec-pane)" stroke="#60A5FA" strokeOpacity=".55" strokeWidth="1.5" />
      <circle cx="52" cy="70" r="11" fill="#60A5FA" fillOpacity=".35" />
      <path d="M36 96a16 14 0 0 1 32 0" fill="#60A5FA" fillOpacity=".28" />
      <path d="M80 64h44M80 78h34M38 116h86M38 128h64" stroke="#93C5FD" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" />
      <rect x="176" y="34" width="122" height="112" rx="12" fill="url(#rec-pane)" stroke="#60A5FA" strokeOpacity=".55" strokeWidth="1.5" />
      <circle cx="206" cy="70" r="11" fill="#60A5FA" fillOpacity=".35" />
      <path d="M190 96a16 14 0 0 1 32 0" fill="#60A5FA" fillOpacity=".28" />
      <path d="M234 64h44M234 78h34M192 116h86M192 128h64" stroke="#93C5FD" strokeOpacity=".6" strokeWidth="3" strokeLinecap="round" />
      <rect x="132" y="76" width="56" height="28" rx="9" fill="#081321" stroke="url(#rec-clasp)" strokeWidth="2.5" />
      <path d="M144 90h32" stroke="url(#rec-clasp)" strokeWidth="4" strokeLinecap="round" />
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
                  ) : EXPLORE_CASE_ART[c.slug] ? (
                    <picture>
                      {EXPLORE_CASE_ART[c.slug].avif && <source srcSet={EXPLORE_CASE_ART[c.slug].avif} type="image/avif" />}
                      <img src={EXPLORE_CASE_ART[c.slug].webp} width="960" height="600" alt="" loading={i < 3 ? "eager" : "lazy"} decoding="async" />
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
