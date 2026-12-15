"use client";

import { useMemo, useRef, useState } from "react";
import { useCarousel } from "@/components/motion/use-carousel";
import Link from "@/components/localized-link";
import { SigIcon } from "@/components/sig-icon";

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
          {shown.map((c, i) => (
            <li key={c.slug} className="cs-card" data-tilt="card">
              <div className="cs-card-media" aria-hidden="true">
                <img src={`/images/case-studies/${c.image}.webp`} width="480" height="106" alt="" loading={i < 3 ? "eager" : "lazy"} decoding="async" />
              </div>
              <span className="cs-card-shine" aria-hidden="true" />
              <p className="cs-chip"><SigIcon name={c.icon} /><span>{c.industryLabel}</span></p>
              <span className="cs-badge">{labels.badge}</span>
              <div className="cs-card-body">
                <h3>{c.title}</h3>
                <p className="cs-card-text">{c.description}</p>
                <div className="cs-metrics-wrap">
                  <p className="cs-metrics-qualifier">{labels.badge}</p>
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
          ))}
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
