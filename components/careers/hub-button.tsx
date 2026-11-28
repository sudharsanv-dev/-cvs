"use client";

import { SigIcon } from "@/components/sig-icon";
import { CITY_EVENT } from "@/components/career-openings";

/** A delivery hub row: filters the open positions to this city and scrolls to them. */
export function HubButton({ city, label, action }: { city: string; label: string; action: string }) {
  const go = () => {
    window.dispatchEvent(new CustomEvent(CITY_EVENT, { detail: city }));
    const target = document.getElementById("open-positions");
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target?.scrollIntoView({ behavior: smooth ? "smooth" : "auto", block: "start" });
    // Move keyboard/screen-reader focus with the scroll, so the next Tab continues in the results.
    document.getElementById("car-roles-title")?.focus({ preventScroll: true });
  };
  return (
    <button type="button" className="car-hub" onClick={go}>
      <SigIcon name="pin" className="car-hub-pin" />
      <span className="car-hub-text">
        {/* The accessible name is the visible text plus the action, so it always contains what is shown. */}
        <strong>{city}</strong>{" "}
        <span>{label}</span>
        <span className="sr-only">. {action}</span>
      </span>
      <span className="car-hub-go" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="m9 6 6 6-6 6" /></svg>
      </span>
    </button>
  );
}
