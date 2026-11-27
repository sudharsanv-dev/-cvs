/**
 * Line icons for the six Oracle Cloud expertise areas on Home.
 * One family: 24px grid, 1.6 stroke, round caps, drawn in the accent-line colour.
 * Decorative only (the area title carries the meaning).
 */
import type { ReactNode } from "react";

const paths: Record<string, ReactNode> = {
  // Org chart: workforce structures
  "core-hr": (
    <>
      <rect x="9" y="3" width="6" height="4.5" rx="1.2" />
      <rect x="3" y="16.5" width="6" height="4.5" rx="1.2" />
      <rect x="15" y="16.5" width="6" height="4.5" rx="1.2" />
      <path d="M12 7.5v4.5M6 16.5v-2.25h12v2.25" />
    </>
  ),
  // Banknote: payroll
  payroll: (
    <>
      <rect x="2.5" y="6" width="19" height="12" rx="2.5" />
      <circle cx="12" cy="12" r="2.6" />
      <path d="M6 9.5v.01M18 14.5v.01" />
    </>
  ),
  // Clock with calendar tab: time and absence
  "time-and-absence": (
    <>
      <circle cx="12" cy="13" r="7.5" />
      <path d="M12 9.5V13l2.5 1.75M9 2.5h6" />
    </>
  ),
  // Person with check: talent and recruiting
  talent: (
    <>
      <circle cx="9.5" cy="8" r="3.5" />
      <path d="M3 20c.4-3.6 3.1-6 6.5-6 1.6 0 3 .5 4.1 1.4M15.5 17.5l2 2 3.5-4" />
    </>
  ),
  // Window with code brackets: Redwood UI and VBS extensions
  redwood: (
    <>
      <rect x="2.5" y="4" width="19" height="16" rx="2.5" />
      <path d="M2.5 8.5h19M9.5 12.5l-2 2 2 2M14.5 12.5l2 2-2 2" />
    </>
  ),
  // Database with bars: HDL and BI reporting
  integrations: (
    <>
      <ellipse cx="8.5" cy="5.5" rx="5.5" ry="2.5" />
      <path d="M3 5.5v11c0 1.4 2.5 2.5 5.5 2.5M3 11c0 1.4 2.5 2.5 5.5 2.5M14.5 20v-4.5M17.75 20v-7.5M21 20V9.5" />
    </>
  ),
};

export function ExpertiseIcon({ id, className = "" }: { id: string; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
    >
      {paths[id]}
    </svg>
  );
}
