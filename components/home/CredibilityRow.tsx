import type { home } from "@/content/site";

type CredibilityData = typeof home.credibility;

function CredibilityIcon({ name }: { name: string }) {
  switch (name) {
    case "wreath":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-[#56B8FF]">
          <circle cx="12" cy="10" r="3" />
          <path d="M5 12c0 3.5 2.5 6.5 5 8M19 12c0 3.5-2.5 6.5-5 8M6 7c-1 1.5-1 3.5 0 5M18 7c1 1.5 1 3.5 0 5" />
        </svg>
      );
    case "layers":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-[#56B8FF]">
          <path d="m12 3 9 4.5-9 4.5-9-4.5L12 3Z" />
          <path d="m3 12 9 4.5 9-4.5" />
          <path d="m3 16.5 9 4.5 9-4.5" />
        </svg>
      );
    case "shield":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-[#56B8FF]">
          <path d="M12 3 4.5 6v6c0 4.8 3.2 8.2 7.5 9.5 4.3-1.3 7.5-4.7 7.5-9.5V6L12 3Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
    case "pin":
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-[#56B8FF]">
          <path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11Z" />
          <circle cx="12" cy="10" r="2.4" />
        </svg>
      );
    default:
      return (
        <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" className="size-5 shrink-0 text-[#56B8FF]">
          <circle cx="12" cy="12" r="9" />
          <path d="M3 12h18M12 3c2.6 2.7 4 5.8 4 9s-1.4 6.3-4 9c-2.6-2.7-4-5.8-4-9s1.4-6.3 4-9Z" />
        </svg>
      );
  }
}

/**
 * Section 5: Evenly spaced partner & credibility bar with thin dividers (no box borders).
 */
export function CredibilityRow({ data }: { data: CredibilityData }) {
  return (
    <section
      aria-label={data.sectionLabel}
      className="site-container border-b border-[rgb(86_170_255/0.14)] pt-2 pb-10 lg:pb-12"
    >
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-4 text-sm text-[rgb(234_242_255/0.84)] xl:justify-between xl:gap-x-4">
        <span className="inline-flex items-center gap-2 text-base font-bold tracking-tight text-white">
          <span aria-hidden="true" className="font-extrabold tracking-[0.12em] text-[#F2453D]">ORACLE</span>
          <span aria-hidden="true" className="text-[#56B8FF]">·</span>
          <span className="sr-only">{data.partner}</span>
          <span aria-hidden="true">{data.partner.replace(/\s*Oracle\s*/i, " ").trim()}</span>
        </span>

        {data.items.map((item) => (
          <div key={item.label} className="flex items-center gap-4">
            <span aria-hidden="true" className="hidden h-5 w-px bg-[rgb(86_170_255/0.28)] sm:inline-block" />
            <span className="inline-flex items-center gap-2.5 font-medium text-[#EAF2FF]">
              <CredibilityIcon name={item.icon} />
              <span>{item.label}</span>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

export default CredibilityRow;
