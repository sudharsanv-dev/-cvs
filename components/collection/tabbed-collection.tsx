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
  cta: { href: string; label: string };
  links?: readonly { href: string; label: string }[];
};

/**
 * Single-page collection with WAI-ARIA tabs (Expertise and Industries). Every panel is in the
 * HTML (SEO, no-JS); tabs are real links to /<base>/<slug>, so they work without JS and deep
 * links pre-select a tab. With JS, a tab click swaps panels in place and pushes a same-document
 * history entry (no scroll, no remount); Back/Forward re-select the tab from the URL.
 */
export function TabbedCollection({ base, items, initial, listLabel, linksLabel, titleAsH1 = false }: {
  base: string;
  items: readonly TabItem[];
  initial: number;
  listLabel: string;
  linksLabel?: string;
  /** Deep links: the active panel title is the page h1 (audit R-18). */
  titleAsH1?: boolean;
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
    <div className="tab-collection">
      <div className="tab-strip" role="tablist" aria-label={listLabel} aria-orientation="horizontal">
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
            {item.tabLabel ?? item.title}
          </Link>
        ))}
      </div>

      {items.map((item, i) => (
        <section
          key={item.slug}
          role="tabpanel"
          id={`panel-${item.slug}`}
          aria-labelledby={`tab-${item.slug}`}
          hidden={i !== active}
          tabIndex={0}
          className="tab-panel"
          data-tilt="panel"
        >
          <span className="tab-panel-shine" aria-hidden="true" />
          <div className="tab-panel-main">
            {item.label && <p className="tab-panel-label">{item.label}</p>}
            {titleAsH1 && i === active ? <h1>{item.title}</h1> : <h2>{item.title}</h2>}
            <p className="tab-panel-lead">{item.description}</p>
            {item.highlight && <p className="tab-panel-chip"><span aria-hidden="true" />{item.highlight}</p>}
            {item.sections.map((s, k) => (
              <div key={k} className="tab-panel-section">
                {s.title && <h3>{s.title}</h3>}
                <p>{s.text}</p>
              </div>
            ))}
            <div className="tab-panel-actions">
              <Link href={item.cta.href} className="tab-cta">
                {item.cta.label}<span aria-hidden="true" className="tab-cta-arrow">→</span>
              </Link>
            </div>
          </div>
          {(item.capabilities?.length || item.links?.length) ? (
            <div className="tab-panel-side">
              {item.capabilities?.length ? (
                <ul className="tab-caps">
                  {item.capabilities.map((c) => (
                    <li key={c}>
                      <svg aria-hidden="true" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 10.5l3.5 3.5L16 6" /></svg>
                      {c}
                    </li>
                  ))}
                </ul>
              ) : null}
              {item.links?.length ? (
                <nav aria-label={linksLabel ? `${linksLabel}: ${item.title}` : item.title} className="tab-links">
                  {linksLabel && <p className="tab-panel-label">{linksLabel}</p>}
                  <ul>
                    {item.links.map((l) => <li key={l.href}><Link href={l.href}>{l.label}</Link></li>)}
                  </ul>
                </nav>
              ) : null}
            </div>
          ) : null}
        </section>
      ))}
    </div>
  );
}
