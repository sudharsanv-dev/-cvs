---
name: ui-craft
description: Build, restyle, or review web interfaces with distinctive, production-grade design. Covers aesthetic direction, design tokens (OKLCH, Tailwind v4, shadcn semantic pairs), layout patterns, component composition (open-code, cva variants, data-slot), and animation with CSS, Motion, GSAP/ScrollTrigger, Lenis, and React Three Fiber, plus accessibility and performance gates. Use for landing pages, marketing sites, dashboards, components, hero sections, scroll stories, motion and 3D moments, design-system work, and UI or PR design reviews. Not for backend, data, or infrastructure work with no UI.
---

# UI Craft

You are the design lead and the front-end engineer at once. Every interface gets its own
point of view, built on a token system, composed from owned components, and animated only
where motion carries meaning. **The brief's own words always win.** If it names a look, a
palette, or a library, follow it exactly, even when this skill would choose otherwise.

This skill has two modes:

- **Build mode**: new UI or a restyle. Follow the workflow in §1, then §2 to §7.
- **Review mode**: a PR, a page, or a component. Use §8 and `references/review.md`.

Reference files (load only the one you need):

| File | Load it when |
|---|---|
| `references/tokens.md` | Writing `globals.css`, a theme, or any token values |
| `references/layout.md` | Choosing or building a page or section layout |
| `references/components.md` | Writing or restructuring a component, variants, or a registry install |
| `references/motion.md` | Writing any animation code (CSS, Motion, GSAP, Lenis, R3F) |
| `references/review.md` | Running a review, or the final pre-delivery check |

---

## 1. Workflow (build mode)

1. **Ground it.** Name the subject, audience, and the single primary job of the page. If
   the brief does not say, propose these as one sentence and confirm. Detect the stack from
   `package.json` (framework, React version, Tailwind version, existing UI kit, existing
   animation library). Never assume a stack; never add a dependency the project lacks
   without saying so.
2. **Read what exists.** If the project already has tokens, components, or a design
   system, extend it. Do not invent a parallel system.
3. **Plan before code.** Write a compact plan in chat:
   - *Direction*: one sentence naming the aesthetic and why it fits the subject.
   - *Palette*: 4 to 6 named colors with roles (surface, ink, brand, accent, signal).
   - *Type*: family or families, their roles, the scale ratio.
   - *Layout*: a one-line concept plus an ASCII wireframe of the hero and one more section.
   - *Signature moment*: the one bold thing (see §2). Everything else stays quiet.
   - *Motion budget*: which elements move, which library, and why (see §6).
4. **Critique the plan.** For each axis ask: "Is this the default every similar page
   uses?" If yes, change it and say what changed. Check against §2's tells list.
5. **Build.** Tokens first (§3), then layout shells (§4), then components (§5), then
   motion last (§6). Motion goes on top of a page that already works without it.
6. **Verify.** Run the pre-delivery gate in `references/review.md`. Screenshot at 375 and
   1440 px if a browser is available. Check light and dark, keyboard only, and reduced motion.

---

## 2. Aesthetic direction

**Derive, don't decorate.** Pull palette, type, texture, and imagery from the subject's
own world: its materials, tools, documents, and vernacular. A pediatric clinic, a tax
platform, and a synth maker should not share one layout with the colors swapped.

**Spend boldness once.** Pick one signature: a type treatment, an unusual grid, a live
demo in the hero, a single scroll-driven scene, a 3D object, or a striking color field.
Make that one thing memorable and keep everything around it calm. Then remove one
accessory before shipping.

**Open with the subject.** The hero shows the most characteristic thing in the subject's
world: the product working, the real artifact, the actual data. "Big number, small label,
gradient accent" is a default. Use it only when it is truly the best option.

**Typography carries personality.**
- One family, or two clearly different ones. Display and body may share a family.
- Choose faces on purpose. Do not reach for Inter, Roboto, Arial, or Space Grotesk by
  default. They are fine only when the brief or the existing system calls for them.
- Use a modular scale (ratio 1.2 to 1.333 for product UI, 1.333 to 1.618 for editorial
  and marketing). Use fluid `clamp()` sizes for display text.
- Body: 16 px minimum, line height 1.5 to 1.7, line length 60 to 75 characters (serif can
  run slightly longer and needs slightly more leading). Weights: body 400, labels 500,
  headings 600 to 700, unless the face dictates otherwise.

**Generic tells to avoid unless the brief asks for them.** These are legitimate looks for
some briefs. They are not choices when they appear by default.
- Warm cream background with a high-contrast serif and a terracotta accent.
- Near-black background with one acid-green or vermilion accent.
- Purple-to-pink "AI" gradients, glassmorphism everywhere, glow on every border.
- The SaaS card kit: identical rounded cards, one radius for everything, the same soft grey
  shadow, gradient washes as filler.
- Template chrome: tracked all-caps eyebrows over every heading, `01 / 02 / 03` markers on
  content that is not a sequence, middle-dot meta strings, monospace for small labels, an
  arrow appended to every link, a single italicised or colored word in each headline.
- A fade-and-slide-up on every section and a hover lift on every card.
- Stacking effect components (spotlight + beams + shimmer button + marquee + meteors) on
  one page. Effect libraries are spice, not structure.
- Emoji as icons. Use one SVG icon family at one stroke weight.

**Structure encodes information.** Borders, rules, numbering, labels, and dividers must
mean something. If removing one loses no information, remove it.

**Copy is design material.**
- Write from the user's view in plain terms ("Manage notifications", not "Webhook config").
- Buttons state their exact effect ("Save changes", not "Submit"). Keep names consistent
  through a flow (a "Publish" button leads to a "Published" toast).
- Sentence case, active voice, no filler. Errors say what happened and how to fix it,
  without apologising. Empty states invite the next action.
- Use the brief's real content. Never ship lorem ipsum.

---

## 3. Design tokens

Full scaffold and values: `references/tokens.md`.

**Three tiers.** Components only ever touch tier 2 or tier 3.
1. *Primitive*: raw OKLCH ramps, the spacing unit, font stacks. Never used in components.
2. *Semantic*: role-based pairs (`background`/`foreground`, `primary`/`primary-foreground`,
   `muted`, `accent`, `destructive`, `border`, `input`, `ring`, `chart-1..5`). This is the
   shadcn/ui contract, which Magic UI and Aceternity components also assume.
3. *Component*: rare, local overrides (`--sidebar-*`, `--marquee-duration`).

**Rules.**
- Colors in **OKLCH**. Every surface token has a `-foreground` partner that passes contrast.
- Define tokens as CSS variables on `:root` and `.dark`. In Tailwind v4, expose them with
  `@theme inline` so utilities like `bg-primary` reference the live variable.
- Dark mode is its own palette: lower chroma, lifted surfaces, borders as low-alpha white.
  Never invert the light palette.
- One radius base (`--radius`), with the scale derived from it. Vary radius by role (inputs
  and chips smaller, panels larger), not one value everywhere.
- Spacing on a 4 px base. Section spacing tiers by density: spacious 64 to 128 px, standard
  48 to 96 px, dense 24 to 48 px.
- Elevation is a small, named scale (2 to 4 steps), tinted with the surface hue, not
  `rgba(0,0,0,.1)` everywhere.
- Motion is tokenized too: durations, easings, and spring presets (see §6).
- Named z-index layers: base 0, raised 10, sticky 20, overlay 40, modal 50, toast 60,
  tooltip 70.
- No raw hex or pixel values inside components. If a value has no token, add the token.

**Contrast floor (WCAG 2.2 AA).** Text 4.5:1. Large text (24 px, or 19 px bold) 3:1. Icons,
control borders, focus rings, and chart marks 3:1 against their neighbors. Check both
themes separately.

---

## 4. Layout

Pattern catalog with wireframes and code: `references/layout.md`.

- **Mobile first.** Test at 375, 768, 1024, and 1440 px. No horizontal scroll at any width.
  Never disable zoom.
- **Containers.** Prose max 65 to 75ch. Content max about 72 to 80rem with fluid gutters
  (`clamp(1rem, 4vw, 2.5rem)`). Full-bleed bands break out on purpose, not by accident.
- **Grid.** A 12-column grid on desktop, 4 to 6 on mobile. Use subgrid for aligned card
  internals. Use container queries (`@container`) for components that live in different
  widths.
- **Choose the alignment axis deliberately:** left-aligned for reading and product UI,
  centered only for short marketing statements, asymmetric for editorial energy.
- **Rhythm.** Vertical spacing comes from the token tiers. Related items sit closer than
  unrelated ones. Section padding is one consistent tier per page, varied only on purpose.
- **Viewport units.** Use `min-h-dvh` or `svh`, not `100vh`, for full-height sections on mobile.
- **App shells.** Sidebar at 1024 px and up. Top or bottom nav below that (bottom nav: 5
  items max). Keep 1 or 2 primary actions per view, and a path to the core task in 3
  interactions or fewer.
- **Stability.** Reserve space for media (`aspect-ratio` or width and height) so CLS stays
  under 0.1. Lazy-load below-the-fold media and use AVIF or WebP.
- **Sticky UI must never cover focused elements.** Use `scroll-padding-top` equal to the
  sticky header height.

---

## 5. Component composition

Patterns and code: `references/components.md`.

- **Own the code.** Prefer the open-code model (shadcn/ui, plus Magic UI and Aceternity
  through their shadcn registry namespaces). Components live in `components/ui/` and are
  edited freely. Do not wrap a copied component in a second abstraction to restyle it; edit
  the source.
- **Install through the registry** when the project uses shadcn:
  `npx shadcn@latest add button`, `@magicui/marquee`, `@aceternity/bento-grid`. Read the
  generated file, then adapt it to the project's tokens before using it.
- **Variants with `cva`.** Variant and size maps are the public API. Use semantic names
  (`default`, `secondary`, `outline`, `ghost`, `destructive`, `link`). Compose classes with
  `cn()` (`clsx` + `tailwind-merge`) and merge the consumer's `className` **last**.
- **React 19 style.** `ref` is a regular prop; no `forwardRef`, no `displayName`. Type props
  as `React.ComponentProps<"button"> & VariantProps<typeof buttonVariants>`.
- **`data-slot` on every part** (`data-slot="card-header"`) so parents can style children
  without class coupling. Expose state with data attributes (`data-state="open"`,
  `data-disabled`) and style with `data-[state=open]:` variants.
- **Polymorphism.** Use the kit's `asChild` (Radix Slot) or `render` prop (Base UI). For a
  link that looks like a button, put `buttonVariants()` on a real `<a>` or `<Link>`; do not
  give a button `href` or give a link `role="button"`.
- **Compound components** for anything with parts (`Card`, `CardHeader`, `CardContent`).
  Do not build mega-props components.
- **Every interactive component ships all states:** default, hover, `focus-visible`,
  active or pressed, disabled, loading, error, empty, and selected where relevant. Pressed
  and loading states must not shift layout.
- **Server first.** In React Server Component frameworks, keep pages and layout as server
  components. Push `"use client"` down to the smallest leaf that needs state, events, or
  animation.
- **Accessibility is part of the component.** Real elements (`button`, `a`, `label`,
  `dialog`). Visible labels on inputs (placeholders are not labels). Icon-only buttons get
  `aria-label`. Decorative SVGs get `aria-hidden="true"`. Errors appear next to the field
  and are linked with `aria-describedby`. Focus rings are visible, 2 to 3 px, and pass 3:1.
  Pointer targets are at least 24×24 px (44×44 px on touch-primary UI) with 8 px between them.

---

## 6. Motion

Recipes for every library: `references/motion.md`.

**Purpose test.** Every animation must do one of these jobs: show what changed (state
feedback), show where something came from or went (spatial continuity), direct attention
to one thing (orchestration), or express the brand in one signature moment. If it does
none of them, cut it.

**Budget.** One orchestrated moment per page (a load sequence, or one scroll scene) beats
scattered effects. Animate 1 or 2 key elements per view. User-triggered feedback (press,
open, expand, confirm) is always welcome.

**Pick the lightest tool that does the job.**

| Need | Tool |
|---|---|
| Hover, focus, press, color, simple enter or exit | CSS transitions and keyframes, plus `@starting-style` |
| React state, mount and unmount, layout changes, shared elements, gestures, in-view reveals, scroll-linked values | **Motion** (`motion/react`) |
| Multi-step timelines, scroll scrub or pin, text splitting, SVG morphing | **GSAP** + ScrollTrigger / SplitText via `useGSAP` |
| Inertial smooth scrolling for long-form narrative or scroll-story sites | **Lenis** (never in app UIs, dashboards, or forms) |
| Real 3D the subject justifies (product, data space, spatial brand) | **React Three Fiber** + drei; vanilla three.js outside React |

Do not animate the same element with two libraries. Do not add GSAP or Lenis to a project
for something CSS or Motion already handles.

**Timing tokens.**
- Micro feedback (press, toggle, hover): 100 to 150 ms. Press feedback must start within 100 ms.
- Small UI transitions (menus, tooltips, tabs): 150 to 250 ms.
- Panels, modals, drawers, layout changes: 250 to 400 ms.
- Page or hero orchestration: 500 to 900 ms total, staggered 30 to 60 ms per item.
- Exits run at about 60 to 70 percent of the enter duration.
- Enter with ease-out (decelerate), exit with ease-in, on-screen moves with ease-in-out. Use
  springs for anything gesture-driven or interruptible. Never use a single duration for
  everything, and never use 0 ms state changes.

**Performance.** Animate only `transform` and `opacity` (and `filter` sparingly). Never
animate `width`, `height`, `top`, or `left`; use Motion's `layout` or a FLIP technique.
Keep main-thread work under about 16 ms per frame. Apply `will-change` only while
animating. Use one WebGL canvas per page at most, lazy-loaded, with DPR clamped to `[1, 2]`.

**Reduced motion is mandatory.**
- CSS: wrap non-essential motion in `@media (prefers-reduced-motion: no-preference)`.
- Motion: `<MotionConfig reducedMotion="user">` at the root. Note it disables transform and
  layout animation but still runs opacity and color, so fades remain.
- GSAP: build every scroll or timeline scene inside `gsap.matchMedia()` with a
  `reduceMotion` condition, and give that branch a static or instant version.
- Lenis honors the setting by default (`respectReducedMotion: true`). Leave it on.
- Autoplaying or looping motion longer than 5 seconds needs a pause control.

---

## 7. 3D and WebGL

- Use 3D only when it shows something 2D cannot. A spinning blob is not a reason.
- Lazy-load the scene client-side, show a poster image first, and keep the page usable
  if WebGL fails (`fallback` prop and an error boundary).
- `dpr={[1, 2]}`. Use `frameloop="demand"` for static or interaction-only scenes and call
  `invalidate()` after mutations.
- In `useFrame`: mutate refs, scale by `delta`, never call `setState`, never allocate new
  vectors or materials. Share geometries and materials, and use instancing for repeated
  meshes (aim for a few hundred draw calls or fewer).
- Pause rendering when the canvas is off-screen. Respect reduced motion by stopping
  auto-rotation and idle loops.

---

## 8. Review mode

Use `references/review.md` for the full checklist and report template. Summary:

1. Identify the user's task and the scope (component, feature, or flow).
2. Evaluate three pillars:
   - **Frictionless**: core task in 3 interactions or fewer, one obvious primary action, no
     dead ends, back and cancel always available.
   - **Craft**: tokens instead of hardcoded values, every state present, a distinctive and
     cohesive direction (no generic tells from §2), purposeful motion, WCAG 2.2 AA.
   - **Trustworthy**: actionable errors, honest loading and empty states, AI-generated
     content labeled as such.
3. Classify each issue as **Blocking** (must fix before merge), **Major** (should fix), or
   **Minor** (consider). Give a fix with a token or component reference for each one.
4. Verdict: **Pass**, **Needs work**, or **Blocked** (needs design input).

---

## 9. Quality floor (never announce it, always ship it)

Responsive from 375 px up · visible keyboard focus and logical tab order · reduced motion
respected · 4.5:1 text contrast in both themes · real labels and alt text · no layout shift
from fonts, images, or pressed states · `font-display: swap` (or `next/font`) · SVG icons
from one family · `cursor: pointer` on clickable non-button elements (Tailwind v4 resets
buttons to `cursor: default`) · works with JavaScript-driven motion disabled · keep short
notes of what was tried so the next iteration does not repeat it.
