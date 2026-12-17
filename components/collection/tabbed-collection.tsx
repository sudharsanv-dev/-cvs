"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { usePathname } from "next/navigation";
import Link from "@/components/localized-link";
import { IndustryArt, type IndustryArtId } from "./industry-art";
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
  artId?: IndustryArtId;
  detailArtId?: IndustryArtId;
  banner?: { avif?: string; webp: string };
  detailBanner?: { avif?: string; webp: string };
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
            data-industry={base === "industries" ? item.slug : undefined}
            onClick={(e) => {
              // Tabs are real links: Ctrl/Cmd/Shift/Alt or middle click opens the page in a new tab as usual.
              if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
              e.preventDefault();
              select(i);
            }}
            onKeyDown={(e) => onKey(e, i)}
          >
            <span className="sig-card-shine" aria-hidden="true" />
            {base === "industries" && (item.artId || item.banner) && (
              <span className="ind-tab-bg" aria-hidden="true">
                {item.artId ? (
                  <IndustryArt id={item.artId} />
                ) : item.banner ? (
                  <picture>
                    {item.banner.avif && <source srcSet={item.banner.avif} type="image/avif" />}
                    <img
                      src={item.banner.webp}
                      width={item.banner.avif ? 640 : 1024}
                      height={item.banner.avif ? 280 : 576}
                      sizes={item.banner.avif ? undefined : "(max-width: 640px) 66vw, (max-width: 900px) 34vw, 22vw"}
                      alt=""
                      loading={i < 8 ? "eager" : "lazy"}
                      decoding="async"
                    />
                  </picture>
                ) : null}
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
          data-industry={base === "industries" ? item.slug : undefined}
        >
          {isTime ? (
            <div className="tab-shift-visual" aria-hidden="true">
              <svg viewBox="0 0 180 180" className="tab-clock-backdrop" focusable="false">
                <defs>
                  <linearGradient id="clk-rim" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FDE68A" stopOpacity=".85" />
                    <stop offset="60%" stopColor="#D97706" stopOpacity=".5" />
                    <stop offset="100%" stopColor="#78350F" stopOpacity=".25" />
                  </linearGradient>
                  <radialGradient id="clk-face" cx=".5" cy=".5" r=".5">
                    <stop offset="0%" stopColor="#12243D" stopOpacity=".86" />
                    <stop offset="85%" stopColor="#081321" stopOpacity=".9" />
                    <stop offset="100%" stopColor="#081321" stopOpacity="0" />
                  </radialGradient>
                </defs>
                <circle cx="90" cy="90" r="80" fill="url(#clk-face)" stroke="url(#clk-rim)" strokeWidth="2.5" />
                <circle cx="90" cy="90" r="71" fill="none" stroke="#FDE68A" strokeOpacity=".22" strokeDasharray="2 7.3" strokeWidth="4" />
                <line x1="90" y1="90" x2="60" y2="62" stroke="#FDE68A" strokeOpacity=".78" strokeWidth="3.2" strokeLinecap="round" />
                <line x1="90" y1="90" x2="136" y2="54" stroke="#FEF3C7" strokeOpacity=".92" strokeWidth="2.4" strokeLinecap="round" />
                <circle cx="90" cy="90" r="4.5" fill="#FDE68A" />
              </svg>
              <div className="tab-shift-cards">
                <div className="tab-shift-card">
                  <svg className="tab-shift-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="4" y="5" width="16" height="15" rx="3" />
                    <path d="M8 3v3M16 3v3M4 10h16" />
                  </svg>
                  <span>{arabic ? "المناوبة المبكرة" : "Early Shift"}</span>
                </div>
                <div className="tab-shift-card">
                  <svg className="tab-shift-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="4" y="5" width="16" height="15" rx="3" />
                    <path d="M8 3v3M16 3v3M4 10h16" />
                  </svg>
                  <span>{arabic ? "المناوبة النهارية" : "Day Shift"}</span>
                </div>
                <div className="tab-shift-card is-active">
                  <svg className="tab-shift-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <rect x="4" y="5" width="16" height="15" rx="3" />
                    <path d="M8 3v3M16 3v3M4 10h16" />
                  </svg>
                  <span>{arabic ? "المناوبة الليلية" : "Night Shift"}</span>
                </div>
              </div>
              <div className="tab-shift-approved">
                <span className="tab-approved-dot">✓</span>
                <span>{arabic ? "معتمد" : "Approved"}</span>
              </div>
            </div>
          ) : item.detailArtId ? (
            <div className="tab-panel-media" aria-hidden="true">
              <IndustryArt id={item.detailArtId} />
            </div>
          ) : (() => {
            const detailMedia = item.detailBanner ?? item.banner;
            if (!detailMedia) return null;
            return (
              <div className="tab-panel-media" aria-hidden="true">
                <picture>
                  {detailMedia.avif && <source srcSet={detailMedia.avif} type="image/avif" />}
                  <img
                    src={detailMedia.webp}
                    width={1024}
                    height={576}
                    sizes="(max-width: 900px) 92vw, 48vw"
                    alt=""
                    loading={i === active ? "eager" : "lazy"}
                    decoding="async"
                  />
                </picture>
              </div>
            );
          })()}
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
