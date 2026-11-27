---
name: cinematic-motion-sites
description: Recreate the premium animated websites seen in Instagram/TikTok "I built this with AI" reels - scroll-scrubbed AI-video heroes (a jet that flies in and breaks apart), staged scroll stories (empty plot to blueprint to built house to interior), cursor-following 3D mascots, isometric miniature 3D worlds with a scroll camera rail, scroll-driven time-of-day landscapes (dawn to moonrise), and morphing glass "Dynamic Island" widgets. Covers the AI asset pipeline (image to video to ffmpeg frames), tested React/Next.js templates for each pattern (canvas, GSAP-free scroll conductor, React Three Fiber, Motion), and the performance, mobile, and reduced-motion rules. Use when the user shares reels or videos of animated sites and wants one like it, asks for a "cinematic", "animated", "3D", "scroll-scrubbed", "scrollytelling", or MotionSites-style hero or landing page, or names any of these effects. Pairs with ui-craft for tokens, layout, and motion basics.
---

# Cinematic Motion Sites

The reels look like heavy real-time 3D. Most of them are not. The trick is almost always
one of six patterns, and half of them are **pre-rendered AI imagery played back by scroll**.
Pick the pattern first, make the assets second, write code last.

Reference files (load only what the chosen pattern needs):

| File | Load it when |
|---|---|
| `references/asset-pipeline.md` | Any pattern that needs generated images or video (A, B, C, and D/E models) |
| `references/scroll-film.md` | Pattern A or B: scrubbed film or staged story |
| `references/gaze-character.md` | Pattern C: character that follows the cursor |
| `references/three-worlds.md` | Pattern D or E: isometric world or time-of-day landscape |
| `references/glass-island.md` | Pattern F: morphing glass widget |
| `SOURCES.md` | The reels this was learned from, and the sources behind each rule |

Templates in `templates/` are typechecked (strict TS) against three 0.187, R3F 9, drei 10,
motion 14, React 19, and were rendered and scrolled in a browser before shipping. Copy them
into the project (for example `components/motion/`), keep the relative import of
`scroll-conductor.ts`, and adapt. Do not rewrite them from scratch.

---

## 1. The six patterns

| | What the reel shows | How it is really built | Template | Weight |
|---|---|---|---|---|
| **A. Scrubbed film** | Jet (or product) flies in, turns, explodes into parts as you scroll | One AI video clip -> WebP frames -> canvas, frame index = scroll progress | `scroll-sequence.tsx` | 4-15 MB frames |
| **B. Staged story** | Empty plot -> blueprint -> framing -> finished house -> "Welcome home" interior | 4-7 AI stills from ONE locked camera, stacked and crossfaded by scroll, Ken Burns push-in, step rail. Upgrade: AI transition clips between stages and use A | `stage-story.tsx` | 1-3 MB |
| **C. Gaze character** | Pixar-style mascot whose head follows the cursor, blinks | 9 pre-rendered head angles (3x3 gaze grid) + blink frame, swapped by pointer direction. Not 3D | `gaze-character.tsx` | 0.5-1.5 MB |
| **D. Miniature world** | Whole company as a tiny isometric 3D city; camera glides over it; trucks move | Real-time three.js: orthographic camera on authored shots, clay-white world, one brand colour on everything that moves | `iso-world.tsx` | 1-6 MB |
| **E. Time of day** | Low-poly valley goes dawn -> midday -> golden hour -> dusk -> moon; live clock | Real-time three.js: scroll -> hour -> one keyframe table drives sky, fog, light, sun/moon, stars, birds, fireflies | `day-cycle.tsx` | < 1 MB (procedural) |
| **F. Glass island** | Pill at the top of the screen morphs into a glass card, tinted by album art, cards swipe | Motion layout animation + `backdrop-filter` + dominant-colour extraction into a registered CSS property | `glass-island.tsx` | ~40 KB JS |

All scroll patterns share `templates/scroll-conductor.ts`: native scroll position is the
only source of truth, progress goes into refs (never React state), copy "beats" toggle a
`data-active` attribute, and `useReducedMotion` / `useInViewport` gate everything.

## 2. Choose the pattern

- The hero is **photographic or cinematic** (vehicles, products, architecture, nature) and
  the user does not need to interact with it in 3D -> **A**. Cheapest way to look expensive.
- The story is a **sequence of states of one place or object** (construction, assembly,
  before/after, seasons) -> **B**, upgrade to A when there is budget for transition clips.
- The page needs a **personality / mascot** and should feel alive on hover -> **C**.
- The subject is a **system, map, operation, or place** the viewer should travel over, or it
  must stay interactive (hover a building, click a truck) -> **D**.
- The narrative is **time** (a day, a year, a lifecycle), or ambience is the point -> **E**.
- The request is a **UI widget / product chrome** moment, not a page -> **F**.

Rules: one primary pattern per page, at most one WebGL canvas per page, and a page made of
these patterns still needs ordinary, fast sections around them (proof, pricing, contact).
When torn between A and D, ask: "does the viewer need to change the camera?" No -> A.

## 3. Workflow

1. **Ground it.** Read `package.json` (Next.js version, React, Tailwind, any of `three`,
   `@react-three/fiber`, `@react-three/drei`, `motion`, `gsap`, `lenis`). In Next.js
   projects read the bundled docs the project points to (for example `AGENTS.md`) before
   touching routing or `next/dynamic`. Never add a dependency without saying so; list the
   exact packages from §5 in the plan.
2. **Write the beat ledger** before any asset or code: 3-7 beats, each with an id, what is
   on screen, eyebrow (2-4 words), headline (3-8 words), one-sentence body, and scroll weight
   (0.7-1.5 viewport heights). One CTA, at the end. Headlines are HTML, never baked into frames.
3. **Write a five-line style bible:** mood (3 adjectives), palette (4-6 named colours, one
   accent), type pairing (see §4), material (clay, glass, photographic, low-poly), and the one
   motion verb (glide, assemble, rise, orbit). Reuse its wording byte-for-byte in every
   generation prompt.
4. **Assets first** (`references/asset-pipeline.md`). Never spend the user's generation
   credits or run paid tools without asking. If the user has no generator access, build
   with clearly labelled placeholders (the template demos use SVG stand-ins) and hand over
   the exact prompts.
5. **Static page first.** Poster image + semantic copy must make sense with JS off and with
   reduced motion. Then add the pattern's template on top.
6. **Tune** scroll distance, frame count, shot list, or keyframe table, in config, not in
   event handlers.
7. **Verify** with the checklist in §6. Screenshots at 390 and 1440 px at three scroll
   positions per pattern are the minimum evidence.

## 4. Art direction the reels share

- **Huge, quiet type over a busy visual.** Display serif in caps paired with an italic
  accent word in a warm metallic tone ("FULLY *framed*", "WELCOME *home*"), or a tight
  grotesk at 8-12 vw ("Premium. Accessible."). Body copy small, 1-2 lines.
- **One accent colour that also lives in the scene** (brand red trucks, gold italic, orange
  mascot backdrop). Everything else neutral: clay white, warm grey, near-black.
- **Chrome stays tiny:** step rail dots, `03 / 07` counters, a clock, a thin progress line.
- **Legibility scrim** under copy on imagery (a corner gradient, not a full overlay).
- **Motion grammar:** slow, continuous, scroll-owned. Nothing autoplays except subtle
  ambient life (vehicles, birds, blink) that stops under reduced motion.

## 5. Dependencies (checked 2026-11-20 with `npm view`)

| Pattern | Packages |
|---|---|
| A, B, C | none beyond React (optional `gsap` if the project already uses it, see scroll-film.md) |
| D, E | `three@0.187` `@react-three/fiber@9` `@react-three/drei@10` (+ `@types/three` dev) |
| F | `motion@14` `fast-average-color@9` |
| Smooth scroll (optional, narrative pages only) | `lenis@1.3` (setup in ui-craft `references/motion.md`) |

Re-run `npm view <pkg> version` before pinning; these move fast. Known with three 0.187:
R3F's `shadows` (true) and `shadows="soft"` ask for the removed `PCFSoftShadowMap` and log a
warning; use `shadows="percentage"`. A `THREE.Clock` deprecation warning comes from R3F
itself and is harmless.

## 6. Verify before claiming done

- [ ] Scroll forward, backward, slow, and one fast flick: no blank frame, no jump, no flash.
- [ ] Reload mid-page: the visual matches the scroll position immediately.
- [ ] 390 x 844 and 1440 x 900 screenshots at the start, middle, and end of each pattern.
- [ ] No horizontal scroll at 375 px; tap targets >= 44 px; nothing important behind the
      notch or under the copy scrim.
- [ ] Reduced motion: no pinning, no scrubbing, no ambient loops; the poster and full story
      remain (the templates do this; check custom code does too).
- [ ] Console clean (ignore Tailwind CDN / R3F Clock warnings only in throwaway demos).
- [ ] Network: first view under ~1.5 MB before the sequence starts streaming; total frame
      payload within the budgets printed by `make-sequence.mjs`.
- [ ] WebGL canvas pauses off-screen (`active` prop) and the page is complete without it.
- [ ] Copy is real HTML (selectable, readable by screen readers, in the right heading order).

## 7. Anti-patterns

- Baking headlines or UI into AI frames. Copy must stay HTML.
- Real-time 3D for something a 6-second clip would do better (and 10x lighter on mobile).
- Mixing the reel's scroll-scrub with a second smooth-scroll library fighting it, or
  integrating wheel delta instead of reading scroll position.
- Video `currentTime` scrubbing with a default-GOP MP4 (stutters backwards); use frames, or
  re-encode with a short GOP (`make-sequence.mjs --video`).
- Generating every stage of a story separately (the camera drifts between images). Generate
  the final state, then edit backwards (asset-pipeline.md).
- Spending a user's paid credits, or publishing generated media, without asking.
