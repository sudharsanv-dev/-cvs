"use client";

import { useState, type ReactNode } from "react";
import Link from "@/components/localized-link";
import { contactHref } from "@/lib/contact-link";


interface Industries3DProps {
  title: string;
  names: readonly string[];
  sectorKeys: readonly string[];
  descriptions: readonly string[];
  contactLabel: string;
  serviceLinks: {slug: string; label: string}[];
}

interface IndustryMeta {
  smallIcon: ReactNode;
  heroGraphic: ReactNode;
}

const INDUSTRY_META: Record<string, IndustryMeta> = {
  "Real Estate": {
    smallIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <path d="M3 21h18M5 21V7l7-4 7 4v14M9 21v-4h6v4M9 10h.01M15 10h.01M9 14h.01M15 14h.01" />
      </svg>
    ),
    heroGraphic: (
      <svg viewBox="0 0 120 84" fill="none" className="h-20 w-28 drop-shadow-[0_0_16px_rgba(56,189,248,0.45)]">
        <path d="M18 74h84" stroke="rgba(125,211,252,0.4)" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="34" y="24" width="26" height="50" rx="2" fill="rgba(14,165,233,0.22)" stroke="#7dd3fc" strokeWidth="1.5" />
        <rect x="60" y="12" width="28" height="62" rx="2" fill="rgba(37,99,235,0.3)" stroke="#bae6fd" strokeWidth="1.5" />
        <rect x="22" y="42" width="14" height="32" rx="1.5" fill="rgba(56,189,248,0.16)" stroke="#38bdf8" strokeWidth="1.2" />
        <path d="M42 32h10M42 40h10M42 48h10M68 22h12M68 30h12M68 38h12M68 46h12" stroke="#bae6fd" strokeWidth="1.4" strokeLinecap="round" />
      </svg>
    ),
  },
  Investment: {
    smallIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <path d="M4 20h16M7 17v-5M12 17V9M17 17V5" />
      </svg>
    ),
    heroGraphic: (
      <svg viewBox="0 0 120 84" fill="none" className="h-20 w-28 drop-shadow-[0_0_14px_rgba(56,189,248,0.4)]">
        <path d="M22 68h76" stroke="rgba(125,211,252,0.4)" strokeWidth="1.5" strokeLinecap="round" />
        <rect x="28" y="46" width="12" height="22" rx="2" fill="rgba(56,189,248,0.25)" stroke="#7dd3fc" strokeWidth="1.4" />
        <rect x="48" y="36" width="12" height="32" rx="2" fill="rgba(56,189,248,0.3)" stroke="#7dd3fc" strokeWidth="1.4" />
        <rect x="68" y="22" width="12" height="46" rx="2" fill="rgba(37,99,235,0.38)" stroke="#bae6fd" strokeWidth="1.5" />
        <path d="M26 42 L50 28 L66 32 L88 14" stroke="#bae6fd" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M80 14h8v8" stroke="#bae6fd" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
  Pharmacy: {
    smallIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <path d="m10.5 20.5 10-10a4.95 4.95 0 1 0-7-7l-10 10a4.95 4.95 0 1 0 7 7ZM8.5 8.5l7 7" />
      </svg>
    ),
    heroGraphic: (
      <svg viewBox="0 0 120 84" fill="none" className="h-20 w-28 drop-shadow-[0_0_14px_rgba(56,189,248,0.4)]">
        <rect x="30" y="28" width="42" height="22" rx="11" transform="rotate(-35 30 28)" fill="rgba(56,189,248,0.25)" stroke="#bae6fd" strokeWidth="1.6" />
        <circle cx="72" cy="48" r="16" fill="rgba(37,99,235,0.35)" stroke="#7dd3fc" strokeWidth="1.6" />
        <path d="M72 41v14M65 48h14" stroke="#e0f2fe" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    ),
  },
  "Oil & Gas": {
    smallIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <path d="M12 2v4M7 22l3-14h4l3 14M6 16h12M4 22h16" />
      </svg>
    ),
    heroGraphic: (
      <svg viewBox="0 0 120 84" fill="none" className="h-20 w-28 drop-shadow-[0_0_14px_rgba(56,189,248,0.4)]">
        <path d="M22 68h76M32 52h56" stroke="#7dd3fc" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M38 52v16M82 52v16M60 16v36" stroke="#bae6fd" strokeWidth="1.5" />
        <path d="M48 52 56 20h8l8 32" fill="rgba(56,189,248,0.22)" stroke="#bae6fd" strokeWidth="1.5" strokeLinejoin="round" />
        <path d="M51 36h18M49 44h22" stroke="#7dd3fc" strokeWidth="1.3" />
      </svg>
    ),
  },
  Automotive: {
    smallIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <path d="M5 17h14v-5l-2.5-5h-9L5 12v5ZM7 17v2M17 17v2" />
      </svg>
    ),
    heroGraphic: (
      <svg viewBox="0 0 120 84" fill="none" className="h-20 w-28 drop-shadow-[0_0_14px_rgba(56,189,248,0.4)]">
        <path d="M24 54h72l-4-12-16-12H46L30 42l-6 12Z" fill="rgba(37,99,235,0.3)" stroke="#bae6fd" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="40" cy="56" r="7" fill="#071633" stroke="#7dd3fc" strokeWidth="1.8" />
        <circle cx="80" cy="56" r="7" fill="#071633" stroke="#7dd3fc" strokeWidth="1.8" />
        <path d="M46 34h24l10 8H36l10-8Z" fill="rgba(125,211,252,0.2)" />
      </svg>
    ),
  },
  Drilling: {
    smallIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <path d="M12 3v18M8 21l4-18 4 18M6 15h12" />
      </svg>
    ),
    heroGraphic: (
      <svg viewBox="0 0 120 84" fill="none" className="h-20 w-28 drop-shadow-[0_0_14px_rgba(56,189,248,0.4)]">
        <path d="M28 70h64" stroke="#7dd3fc" strokeWidth="1.5" strokeLinecap="round" />
        <path d="M44 70 56 16h8l12 54" fill="rgba(56,189,248,0.22)" stroke="#bae6fd" strokeWidth="1.6" />
        <path d="M60 16v54M48 48h24M52 34h16" stroke="#7dd3fc" strokeWidth="1.4" />
      </svg>
    ),
  },
  Construction: {
    smallIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <path d="M4 21h16M7 21V5l12 4M7 9h12M16 9v6" />
      </svg>
    ),
    heroGraphic: (
      <svg viewBox="0 0 120 84" fill="none" className="h-20 w-28 drop-shadow-[0_0_14px_rgba(56,189,248,0.4)]">
        <path d="M24 70h72M40 70V18l48 12M40 30h48M78 30v16" stroke="#bae6fd" strokeWidth="1.6" strokeLinecap="round" />
        <rect x="70" y="46" width="16" height="14" rx="2" fill="rgba(56,189,248,0.28)" stroke="#7dd3fc" strokeWidth="1.4" />
      </svg>
    ),
  },
  Logistics: {
    smallIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <rect x="2" y="6" width="13" height="10" rx="1.5" />
        <path d="M15 9h4l3 3v4h-7V9ZM7 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM18 18a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z" />
      </svg>
    ),
    heroGraphic: (
      <svg viewBox="0 0 120 84" fill="none" className="h-20 w-28 drop-shadow-[0_0_14px_rgba(56,189,248,0.4)]">
        <rect x="22" y="28" width="48" height="30" rx="3" fill="rgba(37,99,235,0.28)" stroke="#bae6fd" strokeWidth="1.6" />
        <path d="M70 36h18l10 10v12H70V36Z" fill="rgba(56,189,248,0.22)" stroke="#7dd3fc" strokeWidth="1.6" strokeLinejoin="round" />
        <circle cx="38" cy="60" r="6" fill="#071633" stroke="#bae6fd" strokeWidth="1.8" />
        <circle cx="84" cy="60" r="6" fill="#071633" stroke="#bae6fd" strokeWidth="1.8" />
      </svg>
    ),
  },
  Science: {
    smallIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3" />
      </svg>
    ),
    heroGraphic: (
      <svg viewBox="0 0 120 84" fill="none" className="h-20 w-28 drop-shadow-[0_0_14px_rgba(56,189,248,0.4)]">
        <path d="M48 16h24M54 16v20L36 66a4 4 0 0 0 3.4 6h41.2a4 4 0 0 0 3.4-6L66 36V16" fill="rgba(56,189,248,0.22)" stroke="#bae6fd" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M44 54h32" stroke="#7dd3fc" strokeWidth="1.5" strokeLinecap="round" />
        <circle cx="56" cy="61" r="2.5" fill="#bae6fd" />
        <circle cx="66" cy="59" r="2" fill="#7dd3fc" />
      </svg>
    ),
  },
  Health: {
    smallIcon: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="size-4">
        <path d="M12 21s-7-4.5-9-9.5C1.4 7.5 4.5 4 8 4c2 0 3.4 1 4 2.2C12.6 5 14 4 16 4c3.5 0 6.6 3.5 5 7.5-2 5-9 9.5-9 9.5Z" />
      </svg>
    ),
    heroGraphic: (
      <svg viewBox="0 0 120 84" fill="none" className="h-20 w-28 drop-shadow-[0_0_14px_rgba(56,189,248,0.4)]">
        <path d="M60 72s-26-16-32-33c-5-14 6-25 18-25 7 0 11.5 3.8 14 8.2C62.5 17.8 67 14 74 14c12 0 23 11 18 25-6 17-32 33-32 33Z" fill="rgba(37,99,235,0.28)" stroke="#bae6fd" strokeWidth="1.6" />
        <path d="M40 42h10l5-10 7 18 5-8h13" stroke="#e0f2fe" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    ),
  },
};

export function Industries3D({ title, names, sectorKeys, descriptions, contactLabel, serviceLinks }: Industries3DProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  if (!names.length) return null;
  const relevant: Record<string, string[]> = {
    "Real Estate": ["core-hr", "payroll"], Investment: ["payroll", "talent"], Pharmacy: ["time-and-absence", "talent"],
    "Oil & Gas": ["time-and-absence", "payroll"], Automotive: ["time-and-absence", "talent"], Drilling: ["time-and-absence", "core-hr"],
    Construction: ["core-hr", "talent"], Logistics: ["time-and-absence", "payroll"], Science: ["talent", "core-hr"], Health: ["time-and-absence", "talent"],
  };
  const links = serviceLinks.filter(s => relevant[sectorKeys[activeIndex]]?.includes(s.slug));
  const selected = INDUSTRY_META[sectorKeys[activeIndex]];

  return (
    <section id="industries" aria-label={title} className="site-container pb-6">
      <div className="sector-explorer">
        <label className="sector-picker">
          {title}
          <select aria-controls="sector-detail" value={activeIndex} onChange={(event) => setActiveIndex(Number(event.target.value))}>
            {names.map((name, index) => <option key={sectorKeys[index]} value={index}>{name}</option>)}
          </select>
        </label>
        <div className="sector-choices" role="group" aria-label={title}>
          {names.map((name, index) => (
            <button
              key={sectorKeys[index]}
              type="button"
              aria-pressed={activeIndex === index}
              aria-controls="sector-detail"
              onClick={() => setActiveIndex(index)}
            >
              <span aria-hidden="true">{INDUSTRY_META[sectorKeys[index]]?.smallIcon}</span>
              {name}
            </button>
          ))}
        </div>
        <div className="sector-detail" id="sector-detail">
          <div aria-live="polite" aria-atomic="true">
            <h2 className="text-3xl font-semibold tracking-tight">{names[activeIndex]}</h2>
            <p className="mt-2 max-w-[36ch] text-ink-2">{descriptions[activeIndex]}</p>
          </div>
          <div className="sector-links">{links.map(s => <Link key={s.slug} href={`/services/${s.slug}`}>{s.label} ↗</Link>)}</div>
          <Link href={contactHref({ from: "/industries" })} className="sector-contact">
            {contactLabel} <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
          </Link>
          <div key={sectorKeys[activeIndex]} className="sector-glyph" aria-hidden="true">{selected?.heroGraphic}</div>
        </div>
      </div>
    </section>
  );
}
