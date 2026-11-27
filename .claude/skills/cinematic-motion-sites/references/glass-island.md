# Pattern F: morphing glass island

Template: `templates/glass-island.tsx`. Packages: `motion` (import from `motion/react`),
`fast-average-color`.

## Anatomy

```
collapsed  (132 x 36, radius 999)       ( •  • )              pill is decorative (aria-hidden)
expanded   (min(440px,100%), radius 30) [art] Title / sub  1/3  drag-x or arrow keys to switch
the island element itself: role=group, tabIndex=0  -> the one persistent focus target
```

- The outer `motion.div` has `layout`; its size and radius change through `style`, and Motion
  animates the change with a spring (`visualDuration 0.45`, `bounce 0.22`). `borderRadius`
  sits in `style` so Motion corrects distortion during the scale animation.
- Contents swap inside `AnimatePresence mode="popLayout"` with a short blur + slide, keyed by
  card id; `custom={dir}` makes the slide follow the swipe direction.
- Centring uses a full-width flex wrapper, not `left-1/2 -translate-x-1/2`, because Tailwind
  v4's `translate` property and Motion's layout transform fight over the same box.
- Opens on hover, keyboard focus, tap, or Enter/Space. Escape closes and keeps focus on the
  island; arrow keys switch cards; focus leaving the island closes it.
- **Focus rule:** never make the collapsed pill a separate `<button>` that unmounts on open.
  The first draft did, and focus fell back to `<body>` the moment the island opened, which
  left arrow keys and Escape dead and the island stuck open. The island element is the focus
  target; only controls inside custom cards are additional tab stops.

## Glass CSS (paste into globals.css)

```css
@property --tint {
  syntax: "<color>";
  inherits: true;
  initial-value: #1d1d22;
}

.glass-island {
  color: white;
  background: color-mix(in oklab, var(--tint) 42%, rgb(20 20 24 / 0.55));
  backdrop-filter: blur(22px) saturate(170%);
  -webkit-backdrop-filter: blur(22px) saturate(170%);
  box-shadow:
    inset 0 1px 0 rgb(255 255 255 / 0.22),   /* top highlight = glass edge */
    inset 0 0 0 1px rgb(255 255 255 / 0.08), /* hairline rim */
    0 12px 40px -8px rgb(0 0 0 / 0.45);      /* lift */
  transition: --tint 700ms ease;              /* tint cross-fades because --tint is a registered <color> */
}

@supports not (backdrop-filter: blur(1px)) {
  .glass-island { background: color-mix(in oklab, var(--tint) 60%, #111); }
}
@media (prefers-reduced-transparency: reduce) {
  .glass-island { backdrop-filter: none; -webkit-backdrop-filter: none; background: color-mix(in oklab, var(--tint) 60%, #111); }
}
```

## Adaptive tint

`FastAverageColor.getColorAsync(src, { algorithm: "dominant", crossOrigin: "anonymous",
silent: true })` returns `{ hex, isDark, error? }`; the component writes `hex` to `--tint` on
the island element. Images must be same-origin or served with CORS headers, otherwise the
canvas is tainted and the tint silently stays at its previous value. For text contrast on
very light art, use `isDark` to switch `color` to near-black, or keep the 55 % dark base in
the mix (the default) so white text always passes.

## Content ideas from the reel

Media card (art, title, artist, progress, controls), a focus timer (`25:00`, big tabular
numerals), and an agent status card ("Claude Code: running tests"). Each card is an
`IslandCard` with optional custom `content`.

## Desktop-app version (outside the browser)

Reel 6 runs this as a Windows overlay. That is a desktop shell, not web: a frameless,
transparent, always-on-top window (Tauri or Electron) loading the same React component,
with the OS acrylic/mica effect behind it. Treat it as a separate project; the web
component above is the reusable part.

## Checks

- Hover, Tab focus, and tap all open it; Escape closes; arrows switch; screen reader hears
  the group label and the `1/3` counter (polite live region).
- `MotionConfig reducedMotion="user"` turns the morph into an instant swap and keeps fades.
- Verify the tint actually changes (in testing, a red artwork turned the collapsed pill red
  shortly after load, before the card was ever opened).
