# Design tokens: scaffold and values

Use this file when writing `globals.css`, a theme, or token values. The values below are a
**neutral scaffold**. Replace the hues and chroma with the palette from your plan. Do not
ship the scaffold colors as the design.

## 1. Building a palette in OKLCH

1. Pick 1 or 2 brand hues from the subject's world (materials, signage, product, heritage).
   Write each as an OKLCH hue angle (0 to 360).
2. Build each ramp by stepping lightness and keeping chroma moderate. Chroma peaks near the
   middle and drops toward the white and black ends:

   | Step | L | C (brand) | Typical role |
   |---|---|---|---|
   | 50 | 0.97 | 0.01 to 0.02 | Tinted surface |
   | 100 | 0.94 | 0.03 | Subtle fill, hover |
   | 200 | 0.88 | 0.06 | Border on tinted surface |
   | 300 | 0.80 | 0.10 | Disabled brand |
   | 400 | 0.70 | 0.14 | Dark-mode brand |
   | 500 | 0.62 | 0.16 | Brand, large elements |
   | 600 | 0.54 | 0.16 | Brand text and buttons on light |
   | 700 | 0.46 | 0.14 | Pressed |
   | 800 | 0.38 | 0.11 | Ink on tinted surface |
   | 900 | 0.28 | 0.07 | Dark-mode surface tint |
   | 950 | 0.20 | 0.04 | Dark-mode background tint |

3. Neutrals: same lightness steps, chroma 0.003 to 0.015, at the brand hue, so greys feel
   related to the brand instead of pure grey.
4. Signal colors (destructive, warning, success, info): pick hues that do not collide with
   the brand, at L 0.55 to 0.62 on light themes and 0.68 to 0.72 on dark themes.
5. Verify every `X` / `X-foreground` pair at 4.5:1 or better, in both themes. Signal
   colors must also pass 4.5:1 when used as text.
6. Never rely on color alone. Pair it with an icon, a label, or a pattern.

## 2. Tailwind v4 + shadcn-compatible scaffold

```css
@import "tailwindcss";
/* Optional: shadcn's animation utilities (replaces tailwindcss-animate) */
/* @import "tw-animate-css"; */

@custom-variant dark (&:where(.dark, .dark *));

:root {
  /* ---- Radius ---- */
  --radius: 0.625rem;

  /* ---- Semantic color (light) — REPLACE hues/chroma with your palette ---- */
  --background: oklch(0.99 0.004 250);
  --foreground: oklch(0.18 0.01 250);
  --card: oklch(1 0 0);
  --card-foreground: var(--foreground);
  --popover: oklch(1 0 0);
  --popover-foreground: var(--foreground);
  --primary: oklch(0.54 0.16 250);
  --primary-foreground: oklch(0.99 0.004 250);
  --secondary: oklch(0.95 0.01 250);
  --secondary-foreground: oklch(0.25 0.02 250);
  --muted: oklch(0.96 0.006 250);
  --muted-foreground: oklch(0.48 0.015 250);   /* helper text, placeholders: still 4.5:1 */
  --accent: oklch(0.94 0.02 250);               /* hover, focus, active surfaces */
  --accent-foreground: oklch(0.25 0.02 250);
  --destructive: oklch(0.577 0.245 27.3);
  --destructive-foreground: oklch(0.99 0 0);
  --border: oklch(0.90 0.008 250);
  --input: oklch(0.88 0.01 250);                /* form-control borders: 3:1 vs surface */
  --ring: oklch(0.54 0.16 250);                 /* focus ring: 3:1 vs surface */
  --chart-1: oklch(0.62 0.16 250);
  --chart-2: oklch(0.68 0.14 160);
  --chart-3: oklch(0.72 0.15 75);
  --chart-4: oklch(0.60 0.18 330);
  --chart-5: oklch(0.55 0.12 200);

  /* ---- Typography (set the vars from next/font or @font-face) ---- */
  /* --ff-display and --ff-body come from next/font `variable` options */
  --text-base-size: 1rem;
  --leading-body: 1.6;
  --measure: 68ch;

  /* ---- Motion ---- */
  --dur-instant: 100ms;
  --dur-fast: 150ms;
  --dur-base: 220ms;
  --dur-slow: 320ms;
  --dur-slower: 480ms;
  --stagger: 40ms;

  /* ---- Layout ---- */
  --gutter: clamp(1rem, 4vw, 2.5rem);
  --header-h: 4rem;
}

.dark {
  --background: oklch(0.16 0.01 250);
  --foreground: oklch(0.96 0.005 250);
  --card: oklch(0.20 0.012 250);
  --card-foreground: var(--foreground);
  --popover: oklch(0.22 0.012 250);
  --popover-foreground: var(--foreground);
  --primary: oklch(0.70 0.14 250);              /* lighter, lower chroma than light theme */
  --primary-foreground: oklch(0.16 0.02 250);
  --secondary: oklch(0.26 0.015 250);
  --secondary-foreground: oklch(0.94 0.005 250);
  --muted: oklch(0.24 0.01 250);
  --muted-foreground: oklch(0.72 0.012 250);
  --accent: oklch(0.28 0.02 250);
  --accent-foreground: oklch(0.96 0.005 250);
  --destructive: oklch(0.70 0.19 22);
  --destructive-foreground: oklch(0.16 0.02 22);
  --border: oklch(1 0 0 / 10%);
  --input: oklch(1 0 0 / 16%);
  --ring: oklch(0.70 0.14 250);
}

@theme inline {
  /* Colors -> bg-*, text-*, border-*, ring-* utilities */
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-card: var(--card);
  --color-card-foreground: var(--card-foreground);
  --color-popover: var(--popover);
  --color-popover-foreground: var(--popover-foreground);
  --color-primary: var(--primary);
  --color-primary-foreground: var(--primary-foreground);
  --color-secondary: var(--secondary);
  --color-secondary-foreground: var(--secondary-foreground);
  --color-muted: var(--muted);
  --color-muted-foreground: var(--muted-foreground);
  --color-accent: var(--accent);
  --color-accent-foreground: var(--accent-foreground);
  --color-destructive: var(--destructive);
  --color-destructive-foreground: var(--destructive-foreground);
  --color-border: var(--border);
  --color-input: var(--input);
  --color-ring: var(--ring);
  --color-chart-1: var(--chart-1);
  --color-chart-2: var(--chart-2);
  --color-chart-3: var(--chart-3);
  --color-chart-4: var(--chart-4);
  --color-chart-5: var(--chart-5);

  /* Radius scale derived from one base (shadcn convention) */
  --radius-sm: calc(var(--radius) * 0.6);
  --radius-md: calc(var(--radius) * 0.8);
  --radius-lg: var(--radius);
  --radius-xl: calc(var(--radius) * 1.4);
  --radius-2xl: calc(var(--radius) * 1.8);

  /* Fonts -> font-display, font-sans */
  --font-display: var(--ff-display);
  --font-sans: var(--ff-body);

  /* Easings -> ease-out-quint etc. */
  --ease-out-quint: cubic-bezier(0.22, 1, 0.36, 1);
  --ease-out-expo: cubic-bezier(0.16, 1, 0.3, 1);
  --ease-in-quint: cubic-bezier(0.64, 0, 0.78, 0);
  --ease-in-out-quint: cubic-bezier(0.83, 0, 0.17, 1);
  --ease-emphasized: cubic-bezier(0.2, 0, 0, 1);
}

@layer base {
  * { @apply border-border outline-ring/50; }
  html { scroll-padding-top: var(--header-h); }
  body {
    @apply bg-background text-foreground font-sans antialiased;
    line-height: var(--leading-body);
  }
  /* Tailwind v4 sets buttons to cursor: default */
  button:not(:disabled), [role="button"]:not([aria-disabled="true"]) { cursor: pointer; }
  :focus-visible { outline: 2px solid var(--ring); outline-offset: 2px; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    scroll-behavior: auto !important;
  }
}
```

Usage in markup: `bg-primary text-primary-foreground`, `rounded-lg`, `font-display`,
`ease-out-quint`, `duration-(--dur-base)` (Tailwind v4 shorthand for a CSS variable).

Adding a token: define `--warning` and `--warning-foreground` in `:root` and `.dark`, then
add `--color-warning: var(--warning)` (and the foreground) to `@theme inline`.

## 3. Type scale

Fluid display sizes with `clamp(min, preferred, max)`. Example with a 1.25 body ratio and
a larger display jump:

```css
@theme {
  --text-xs: 0.75rem;     /* captions only, never body */
  --text-sm: 0.875rem;
  --text-base: 1rem;
  --text-lg: 1.125rem;
  --text-xl: 1.25rem;
  --text-2xl: clamp(1.5rem, 1.2rem + 1vw, 1.875rem);
  --text-3xl: clamp(1.875rem, 1.4rem + 1.8vw, 2.5rem);
  --text-4xl: clamp(2.25rem, 1.5rem + 3vw, 3.5rem);
  --text-5xl: clamp(2.75rem, 1.6rem + 4.8vw, 5rem);
  --text-6xl: clamp(3.25rem, 1.5rem + 7vw, 7rem);
}
```

- Headings: line height 1.0 to 1.2, tighter tracking at large sizes (`-0.01em` to `-0.03em`).
- Body: line height 1.5 to 1.7, `max-width: var(--measure)`.
- Use `text-wrap: balance` on headings and `text-wrap: pretty` on paragraphs (but not on
  text you split with GSAP SplitText).
- Use tabular numbers (`font-variant-numeric: tabular-nums`) for tables, prices, and counters.
- Load fonts with `next/font` (or `font-display: swap` plus size-adjusted fallbacks) to
  avoid layout shift.

## 4. Spacing, elevation, z-index

- Spacing: Tailwind's 4 px scale (`--spacing: 0.25rem`). Stick to a short list of steps per
  page: 1, 2, 3, 4, 6, 8, 12, 16, 24, 32.
- Section padding tiers: dense `py-12 md:py-16`, standard `py-16 md:py-24`, spacious
  `py-24 md:py-32`.
- Elevation (tint shadows with the surface hue; in dark mode prefer lighter surfaces over
  shadows):

  ```css
  @theme {
    --shadow-xs: 0 1px 2px oklch(0.2 0.02 250 / 0.06);
    --shadow-sm: 0 1px 3px oklch(0.2 0.02 250 / 0.08), 0 1px 2px oklch(0.2 0.02 250 / 0.04);
    --shadow-md: 0 4px 12px -2px oklch(0.2 0.02 250 / 0.10), 0 2px 4px -2px oklch(0.2 0.02 250 / 0.06);
    --shadow-lg: 0 16px 40px -8px oklch(0.2 0.02 250 / 0.16);
  }
  ```

- z-index layers (CSS variables or Tailwind `z-*`): base 0, raised 10, sticky 20,
  overlay 40, modal 50, toast 60, tooltip 70.

## 5. Motion tokens in JavaScript

Keep JS motion values in one module so CSS and JS agree:

```ts
// lib/motion-tokens.ts
export const dur = { instant: 0.1, fast: 0.15, base: 0.22, slow: 0.32, slower: 0.48 } as const;
export const ease = {
  out: [0.22, 1, 0.36, 1],
  outExpo: [0.16, 1, 0.3, 1],
  in: [0.64, 0, 0.78, 0],
  inOut: [0.83, 0, 0.17, 1],
} as const;
export const spring = {
  snappy: { type: "spring", visualDuration: 0.25, bounce: 0 },
  smooth: { type: "spring", visualDuration: 0.4, bounce: 0.1 },
  playful: { type: "spring", visualDuration: 0.5, bounce: 0.3 },
} as const;
export const stagger = 0.04;
// GSAP equivalents: "power3.out" ≈ out, "expo.out" ≈ outExpo, "power3.in" ≈ in
```
