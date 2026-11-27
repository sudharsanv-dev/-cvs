# Layout patterns

Use this file when choosing or building a page or section layout. Each pattern lists when
it fits, a wireframe, and the build notes. Pick patterns from the subject, not from habit.
Two pages for different subjects should not end up with the same section stack.

## Foundations

```tsx
// Page container: fluid gutters, capped width
<div className="mx-auto w-full max-w-7xl px-(--gutter)">…</div>

// Full-bleed band inside a constrained flow
<section className="relative left-1/2 w-screen -translate-x-1/2">…</section>
// or, better, make the page grid own the bleed:
```

```css
/* Named-line page grid: content, wide, and full-bleed tracks */
.page {
  display: grid;
  grid-template-columns:
    [full-start] minmax(var(--gutter), 1fr)
    [wide-start] minmax(0, 8rem)
    [content-start] min(68ch, 100% - 2 * var(--gutter)) [content-end]
    minmax(0, 8rem) [wide-end]
    minmax(var(--gutter), 1fr) [full-end];
}
.page > * { grid-column: content; }
.page > .wide { grid-column: wide; }
.page > .full { grid-column: full; }
```

- Use container queries for components placed at several widths:
  `<div className="@container">` then `@md:grid-cols-2` on children.
- Use `subgrid` (`grid-rows-subgrid`, `row-span-3`) so card titles, bodies, and footers align
  across a row.
- Full-height sections: `min-h-dvh` (or `min-h-svh` when the mobile URL bar must not
  cause jumps). Never `h-screen` for content that can grow.

## Hero patterns

**Split hero (product or service with a demonstrable artifact)**
```
┌──────────────────────────────────────────────┐
│ Headline (5–6 col)       │  Live demo /      │
│ One-line value prop      │  real screenshot  │
│ [Primary] [Secondary]    │  / product render │
└──────────────────────────────────────────────┘
```
Text on the left at 5 to 6 columns, artifact at 6 to 7 columns. Stacks on mobile with the
artifact *after* the CTA. The artifact is real UI or a real photo, not an abstract blob.

**Type-led hero (editorial, studio, cultural, personal brand)**
```
┌──────────────────────────────────────────────┐
│ ENORMOUS DISPLAY LINE                        │
│        that breaks the grid on purpose       │
│ short paragraph (4 col)        [Action]      │
└──────────────────────────────────────────────┘
```
Display type at `text-6xl` and larger, with optical tracking. Asymmetric offsets. The
typography *is* the visual. Good candidate for a SplitText line reveal as the one
orchestrated moment.

**Immersive hero (spatial product, hardware, 3D brand)**
```
┌──────────────────────────────────────────────┐
│          full-bleed canvas / video           │
│  Headline overlay (bottom-left, scrim)       │
└──────────────────────────────────────────────┘
```
Poster image renders first; canvas lazy-loads. A scrim guarantees 4.5:1 for overlay text.
Provide a pause control for any video or loop.

**Tool-first hero (utility, calculator, search, converter)**
The hero is the working tool with a one-line headline above it. The user does the job
before scrolling.

## Section patterns

**Bento grid (a feature set with uneven importance)**
```
┌───────────┬─────┬─────┐
│  Big 2×2  │ 1×1 │ 1×1 │
│           ├─────┴─────┤
│           │   2×1     │
└───────────┴───────────┘
```
`grid grid-cols-1 md:grid-cols-4 auto-rows-[minmax(12rem,auto)] gap-4`, with tiles using
`md:col-span-2 md:row-span-2`. Cell size must follow importance. If every tile is equal,
use a list instead. Vary tile treatment (one image, one stat, one interactive) rather than
repeating the same card. Available as `@magicui/bento-grid` and `@aceternity/bento-grid`;
restyle to tokens after installing.

**Sticky scroll story (a process, a product walkthrough, a narrative)**
```
┌──────────────┬────────────────┐
│ Step text 1  │                │
│ Step text 2  │  sticky media  │
│ Step text 3  │  (swaps per    │
│ Step text 4  │   active step) │
└──────────────┴────────────────┘
```
Left column scrolls; right column is `sticky top-(--header-h) h-[calc(100dvh-var(--header-h))]`.
Track the active step with Motion `useInView` (or a ScrollTrigger `onToggle`) and crossfade
the media. Numbered steps are appropriate here because the content really is a sequence.
On mobile, interleave the media under each step instead of sticking.

**Pinned scroll scene (one signature moment)**
A section pinned with ScrollTrigger `pin: true, scrub: 1, end: "+=150%"` while a timeline
plays. Use at most once per page. Provide a static layout for reduced motion.

**Logo or proof strip**
A static, evenly spaced row is usually best. Use a marquee (`@magicui/marquee`, CSS-driven)
only when there are too many items to show at once. It needs `pauseOnHover`, an
edge-fade mask, `aria-hidden` on the duplicated set, and it stops under reduced motion.

**Comparison or pricing**
Columns aligned with subgrid so features line up across plans. One recommended plan is
highlighted by a border or surface change, not by scale. Prices use tabular numbers.

**Testimonials**
Real names, roles, and photos, or leave them out. Prefer 1 to 3 strong quotes laid out
editorially over a carousel. If a carousel is used, it must have controls, no autoplay or
a pause button, and keyboard support.

**Timeline (history or changelog)**
A single vertical rule with dated entries. Left-aligned on mobile, alternating only on wide
screens when the content benefits.

**FAQ**
`<details>`/`<summary>` or an accessible accordion. Answers are short and link onward.

**Footer**
The sitemap in a few columns, contact, legal. It is a navigation tool, so give it real
hierarchy rather than tiny grey text.

## App and dashboard shells

```
┌────────┬─────────────────────────────┐
│Sidebar │ Top bar: title · search · me │
│ (≥1024)├─────────────────────────────┤
│        │ KPI row (3–5 tiles max)     │
│        │ Primary chart / table       │
│        │ Secondary panels            │
└────────┴─────────────────────────────┘
```
- Sidebar at 1024 px and up (collapsible to icons). Below that, a top bar with a sheet menu
  or a bottom nav with 5 items max.
- Density: compact spacing (8 to 32 px), `text-sm` body is acceptable in data tables, but
  keep 16 px for inputs on mobile to prevent iOS zoom.
- 1 or 2 primary actions per view. Secondary actions go in menus (progressive disclosure).
- Tables: sticky header, right-aligned tabular numbers, row hover, keyboard row focus.
  Virtualize at 50 rows or more.
- Charts: no pie or donut beyond 5 categories, direct labels over legends where possible,
  never color as the only encoding, and aggregate data above about 1000 points.
- Empty, loading (skeletons for waits over 1 second), and error states for every panel.

## Responsive checklist

- 375 px: single column, no horizontal scroll, tap targets 44 px, body 16 px.
- 768 px: two-column sections allowed, nav may still collapse.
- 1024 px: full nav or sidebar, multi-column grids.
- 1440 px: content capped. Extra width becomes margin or a deliberate full-bleed band,
  never stretched line lengths.
- Landscape phones: sticky headers shrink or hide on scroll so content remains visible.
