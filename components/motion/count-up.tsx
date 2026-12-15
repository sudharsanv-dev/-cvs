"use client";

import React from "react";

interface CountUpProps {
  value: string; // e.g. "20+", "30+"
  className?: string;
}

/**
 * Displays verified statistic values directly from first paint (no 0+ flash on scroll).
 */
export function CountUp({ value, className = "" }: CountUpProps) {
  return (
    <span className={`tabular-nums inline-flex items-baseline ${className}`}>
      <span>{value}</span>
    </span>
  );
}

export default CountUp;
