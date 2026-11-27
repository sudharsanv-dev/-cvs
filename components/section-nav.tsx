"use client";

import { useEffect, useState, type MouseEvent } from "react";
import { useMotionPreferences } from "./motion/motion-preferences";

/** Home section anchors, in page order (ids live on the sections themselves). */
const SECTION_IDS = {
  top: "hero-section",
  journey: "journey",
  expertise: "expertise",
  why: "why",
  insights: "insights",
  industries: "industries",
  leadership: "leadership",
  contact: "contact",
} as const;
type Key = keyof typeof SECTION_IDS;

/**
 * "On this page" rail (wide screens): one dot per Home section, the current one highlighted
 * by an IntersectionObserver band around mid-screen (no scroll listeners). Clicking scrolls
 * smoothly to the section, clear of the sticky header (`scroll-margin-top` in globals.css),
 * moves focus there for keyboard and screen-reader users, and updates the URL hash.
 */
export function SectionNav({ label, backToTop, items }: { label: string; backToTop: string; items: Record<Key, string> }) {
  const { reduced } = useMotionPreferences();
  const [active, setActive] = useState<Key>("top");
  const keys = Object.keys(SECTION_IDS) as Key[];

  useEffect(() => {
    const byId = new Map<string, Key>(keys.map((k) => [SECTION_IDS[k], k]));
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(byId.get(e.target.id) ?? "top");
      },
      { rootMargin: "-45% 0px -50% 0px" },
    );
    keys.forEach((k) => {
      const el = document.getElementById(SECTION_IDS[k]);
      if (el) io.observe(el);
    });
    return () => io.disconnect();
    // keys is static
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (e: MouseEvent<HTMLAnchorElement>, key: Key) => {
    const el = document.getElementById(SECTION_IDS[key]);
    if (!el) return;
    e.preventDefault();
    el.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1");
    el.focus({ preventScroll: true });
    history.replaceState(null, "", key === "top" ? location.pathname : `#${SECTION_IDS[key]}`);
    setActive(key);
  };

  return (
    <nav aria-label={label} className="section-nav">
      <ol>
        {keys.map((key) => (
          <li key={key}>
            <a
              href={`#${SECTION_IDS[key]}`}
              onClick={(e) => go(e, key)}
              aria-current={active === key ? "location" : undefined}
              title={key === "top" ? backToTop : items[key]}
            >
              <span className="section-nav-label">{items[key]}</span>
              <span aria-hidden="true" className="section-nav-dot" />
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}

export default SectionNav;
