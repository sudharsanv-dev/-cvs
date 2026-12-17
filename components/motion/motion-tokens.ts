/**
 * JS-consumed motion tokens synchronized with CSS custom properties in app/globals.css.
 * Timing/easing tokens live in CSS (:root --dur-*, --sig-ease) to avoid duplicate sources of truth.
 */

export const dur = {
  count: 1.4,
  staggerMs: 40,
  staggerCapMs: 160,
} as const;

/** Distances (CSS pixels / degrees) for pointer and reveal helpers. */
export const distance = {
  /** Largest translate the magnetic CTA applies in either axis. */
  magneticMax: 10,
  /** Default vertical travel for one-time reveals (matches CSS --reveal-y: 10px). */
  revealY: 10,
  /** Maximum 3D tilt angle in degrees for spacious cards (<= 2.5deg). */
  maxTiltDeg: 2.5,
} as const;
