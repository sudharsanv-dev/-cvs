"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/localized-link";
import "./tabbed-collection.css";

export type TabItem = {
  slug: string;
  title: string;
  /** Short label on the tab button (falls back to title). */
  tabLabel?: string;
  /** Small label above the panel title, e.g. "Module 01". */
  label?: string;
  description: string;
  sections: readonly { title?: string; text: string }[];
  capabilities?: readonly string[];
  highlight?: string;
  banner?: { avif?: string; webp: string };
  cta: { href: string; label: string };
  links?: readonly { href: string; label: string }[];
};

/**
 * Single-page collection with WAI-ARIA tabs (Expertise and Industries). Every panel is in the
 * HTML (SEO, no-JS); tabs are real links to /<base>/<slug>, so they work without JS and deep
 * links pre-select a tab. With JS, a tab click swaps panels in place and pushes a same-document
 * history entry (no scroll, no remount); Back/Forward re-select the tab from the URL.
 */
export function TabbedCollection({ base, items, initial, listLabel, linksLabel, titleAsH1 = false, arabic = false }: {
  base: string;
  items: readonly TabItem[];
  initial: number;
  listLabel: string;
  linksLabel?: string;
  /** Deep links: the active panel title is the page h1 (audit R-18). */
  titleAsH1?: boolean;
  arabic?: boolean;
}) {
  const [active, setActive] = useState(initial);
  const tabs = useRef<(HTMLAnchorElement | null)[]>([]);
  // Next syncs native pushState/popstate with usePathname, so the URL is the source of truth.
  const pathname = usePathname();
  useEffect(() => {
    const slug = pathname.split("/").filter(Boolean).at(-1);
    const i = items.findIndex((item) => item.slug === slug);
    setActive(i >= 0 ? i : initial);
  }, [pathname, items, initial]);

  const select = (i: number, focus = false) => {
    setActive(i);
    const el = tabs.current[i];
    if (!el) return;
    if (focus) el.focus();
    // Same document, new history entry: Back/Forward step through tabs and sharing keeps the choice.
    if (el.href !== window.location.href) window.history.pushState(null, "", el.href);
  };

  const onKey = (e: KeyboardEvent<HTMLAnchorElement>, i: number) => {
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const next = { ArrowRight: rtl ? -1 : 1, ArrowLeft: rtl ? 1 : -1, ArrowDown: 1, ArrowUp: -1 } as Record<string, number>;
    let to: number | null = null;
    if (e.key in next) to = (i + next[e.key] + items.length) % items.length;
    else if (e.key === "Home") to = 0;
    else if (e.key === "End") to = items.length - 1;
    else if (e.key === " ") to = i;
    if (to === null) return;
    e.preventDefault();
    select(to, true);
  };

  return (
    <div className="tab-collection" data-base={base}>
      <div className="tab-strip" role="tablist" aria-label={listLabel} aria-orientation={base === "services" ? "vertical" : "horizontal"}>
        {items.map((item, i) => (
          <Link
            key={item.slug}
            ref={(el) => { tabs.current[i] = el; }}
            href={`/${base}/${item.slug}`}
            role="tab"
            id={`tab-${item.slug}`}
            aria-selected={i === active}
            aria-controls={`panel-${item.slug}`}
            tabIndex={i === active ? 0 : -1}
            className="tab-btn"
            onClick={(e) => { e.preventDefault(); select(i); }}
            onKeyDown={(e) => onKey(e, i)}
          >
            {base === "industries" && item.banner && (
              <span className="ind-tab-bg" aria-hidden="true">
                <picture>
                  {item.banner.avif && <source srcSet={item.banner.avif} type="image/avif" />}
                  <img src={item.banner.webp} width={640} height={280} alt="" loading={i < 8 ? "eager" : "lazy"} decoding="async" />
                </picture>
              </span>
            )}
            {item.tabLabel ?? item.title}
          </Link>
        ))}
      </div>

      {items.map((item, i) => {
        const isTime = base === "services" && item.slug === "time-and-absence";
        const isManufacturing = base === "industries" && item.slug === "manufacturing";
        return (
        <section
          key={item.slug}
          role="tabpanel"
          id={`panel-${item.slug}`}
          aria-labelledby={`tab-${item.slug}`}
          hidden={i !== active}
          tabIndex={0}
          className="tab-panel"
          data-showcase={isTime ? "time" : isManufacturing ? "manufacturing" : undefined}
        >
          {isTime ? (
            <div className="tab-shift-visual" aria-hidden="true">
              <div className="tab-clock-backdrop" />
              <div className="tab-shift-cards">
                <div className="tab-shift-card">
                  <span className="tab-shift-icon" />
                  <span>{arabic ? "المناوبة المبكرة" : "Early Shift"}</span>
                </div>
                <div className="tab-shift-card">
                  <span className="tab-shift-icon" />
                  <span>{arabic ? "المناوبة النهارية" : "Day Shift"}</span>
                </div>
                <div className="tab-shift-card is-active">
                  <span className="tab-shift-icon" />
                  <span>{arabic ? "المناوبة الليلية" : "Night Shift"}</span>
                </div>
              </div>
              <div className="tab-shift-approved">
                <span className="tab-approved-dot" />
                <span>{arabic ? "معتمد" : "Approved"}</span>
              </div>
            </div>
          ) : item.banner && (
            <div className="tab-panel-media" aria-hidden="true">
              <picture>
                {item.banner.avif && <source srcSet={item.banner.avif} type="image/avif" />}
                <img src={item.banner.webp} width={960} height={540} alt="" loading={i === active ? "eager" : "lazy"} decoding="async" />
              </picture>
            </div>
          )}
          {(item.label || item.highlight) && (
            <div className="tab-panel-badges">
              {item.label && <span className="tab-panel-label">{item.label}</span>}
              {item.highlight && <span className="tab-panel-chip">{item.highlight}</span>}
            </div>
          )}
          {base === "industries" && !item.label && (
            <div className="tab-panel-badges">
              <span className="tab-panel-label">{arabic ? "القطاع" : "Industry"}</span>
            </div>
          )}
          <div className="tab-panel-grid">
            <div className="tab-panel-main">
              <span className="tab-accent-bar" aria-hidden="true" />
              {titleAsH1 && i === active ? <h1>{item.title}</h1> : <h2>{item.title}</h2>}
              <p className="tab-panel-lead">{item.description}</p>
              {item.sections.map((s, k) => (
                <div key={k} className="tab-panel-section">
                  {s.title && <h3>{s.title}</h3>}
                  <p>{s.text}</p>
                  {isManufacturing && k === 0 && (
                    <div className="ind-workflow-strip" aria-hidden="true">
                      <div className="ind-workflow-nodes">
                        <span className="ind-wf-node">{arabic ? "المصنع المصدر" : "Origin plant"}</span>
                        <span className="ind-wf-arrow rtl:-scale-x-100">→</span>
                        <span className="ind-wf-node is-active">{arabic ? "نقل" : "Transfer"}</span>
                        <span className="ind-wf-arrow rtl:-scale-x-100">→</span>
                        <span className="ind-wf-node">{arabic ? "المصنع المستلم" : "Receiving plant"}</span>
                      </div>
                      <p className="ind-wf-caption">{arabic ? "توضيحي" : "Illustrative"}</p>
                    </div>
                  )}
                </div>
              ))}
              <div className="tab-panel-actions">
                <Link href={item.cta.href} className="tab-cta sig-cta-pill">
                  <span>{item.cta.label}</span>
                  <span aria-hidden="true" className="tab-cta-arrow">→</span>
                </Link>
                {isTime && (
                  <div className="tab-flow-strip" aria-hidden="true">
                    <span>{arabic ? "الجدولة" : "Schedule"}</span>
                    <span className="tab-flow-arrow rtl:-scale-x-100">→</span>
                    <span>{arabic ? "الاعتماد" : "Approve"}</span>
                    <span className="tab-flow-arrow rtl:-scale-x-100">→</span>
                    <span className="is-ready">{arabic ? "جاهز للرواتب" : "Payroll-ready"}</span>
                  </div>
                )}
              </div>
            </div>
            {(item.capabilities?.length || item.links?.length) ? (
              <div className="tab-panel-side">
                {item.capabilities?.length ? (
                  <ul className="tab-caps">
                    {item.capabilities.map((c) => (
                      <li key={c}>
                        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10.5l3.5 3.5L16 6" /></svg>
                        <span>{c}</span>
                      </li>
                    ))}
                  </ul>
                ) : null}
                {item.links?.length ? (
                  <nav aria-label={linksLabel ? `${linksLabel}: ${item.title}` : item.title} className="tab-links">
                    {linksLabel && <p className="tab-links-heading">{linksLabel}</p>}
                    <ul>
                      {item.links.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}
                    </ul>
                  </nav>
                ) : null}
              </div>
            ) : null}
          </div>
        </section>
        );
      })}
    </div>
  );
}
