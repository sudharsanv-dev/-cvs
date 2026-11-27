/**
 * Motion Tokens (Build Plan Stage 10: "A Day of Delivery").
 * The ONLY place animation timing, ease, stagger and distance constants live.
 */

export const dur = {
  micro: 0.12,
  quick: 0.2,
  base: 0.36,
  enter: 0.6,
  hero: 0.9,
  count: 1.4,
} as const;

export const ease = {
  out: "expo.out",
  outCubic: "cubic-bezier(0.16, 1, 0.3, 1)",
  inOut: "power2.inOut",
  soft: "power3.out",
  press: "cubic-bezier(0.2, 0.8, 0.2, 1)",
} as const;

export const spring = {
  default: { type: "spring", visualDuration: 0.45, bounce: 0.2 },
  snappy: { type: "spring", visualDuration: 0.25, bounce: 0.15 },
  soft: { type: "spring", visualDuration: 0.6, bounce: 0.1 },
} as const;

export const stagger = {
  words: 0.04,
  lines: 0.08,
  cards: 0.08,
  chips: 0.03,
} as const;

export const distance = {
  revealYDesktop: 40,
  revealYMobile: 24,
  parallaxMax: 60,
  tiltMax: 6,
  magneticMax: 8,
} as const;

export const scrub = {
  smooth: 0.8,
  direct: true,
} as const;
