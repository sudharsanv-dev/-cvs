/**
 * Motion Tokens: shared animation durations (seconds) for the JS-driven motion helpers.
 */

export const dur = {
  count: 1.4,
} as const;

/** Distances (CSS pixels) for pointer-driven helpers. */
export const distance = {
  /** Largest translate the magnetic CTA applies in either axis. */
  magneticMax: 10,
} as const;
