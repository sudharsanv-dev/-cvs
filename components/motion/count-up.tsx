"use client";

import React from "react";

interface CountUpProps {
  value: string; // e.g. "20+", "30+"
  className?: string;
}

/**
 * Displays verified statistic values directly from first paint (no 0+ flash on scroll)
 * while keeping separate numeric and suffix spans for assistive & QA parity.
 */
export function CountUp({ value, className = "" }: CountUpProps) {
  const match = value.match(/^(\d+)(.*)$/);
  const targetNumber = match ? parseInt(match[1], 10) : 0;
  const suffix = match ? match[2] : "";

  return (
    <span className={`tabular-nums inline-flex items-baseline ${className}`}>
      <span className="sr-only">{value}</span>
      <span aria-hidden="true" className="inline-flex">
        <span>{match ? targetNumber : value}</span>
        {suffix && <span>{suffix}</span>}
      </span>
    </span>
  );
}

export default CountUp;
