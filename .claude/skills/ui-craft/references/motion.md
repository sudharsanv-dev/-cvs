# Motion recipes

Use this file when writing animation code. Start at the top of the ladder and move down
only when the lighter tool cannot do the job:

**CSS → Motion → GSAP → Lenis (scroll feel only) → React Three Fiber (real 3D only)**

Before writing any of these, confirm the library is in `package.json`. If it is not, say
you are adding it and why. Every recipe below includes its reduced-motion branch. Keep it.

---

## 1. CSS (state feedback, simple enters, progressive scroll effects)

```css
/* State transitions: list the properties, never `transition: all` */
.chip {
  transition:
    background-color var(--dur-fast) var(--ease-out-quint),
    color var(--dur-fast) var(--ease-out-quint),
    transform var(--dur-instant) var(--ease-out-quint);
}
.chip:active { transform: scale(0.97); }
@media (hover: hover) { .chip:hover { background-color: var(--accent); } }

/* Enter animation for newly inserted or opened elements, no JS */
.popover {
  transition:
    opacity var(--dur-base) var(--ease-out-quint),
    translate var(--dur-base) var(--ease-out-quint),
    display var(--dur-base) allow-discrete,
    overlay var(--dur-base) allow-discrete;
  @starting-style { opacity: 0; translate: 0 6px; }
}
.popover:not(:popover-open) { opacity: 0; translate: 0 6px; }

/* Scroll-driven reveal as progressive enhancement only */
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .reveal {
      animation: reveal linear both;
      animation-timeline: view();
      animation-range: entry 10% cover 30%;
    }
  }
}
@keyframes reveal { from { opacity: 0; translate: 0 24px; } }
```

Content must be visible when the animation does not run. Never hide content with
`opacity: 0` in the base style and rely on JS to show it.

---

## 2. Motion (`motion/react`)

Package: `motion`. Import from `motion/react` (the old `framer-motion` name is legacy).
Every file using it needs `"use client"` in App Router projects.

### Root provider

```tsx
// app/providers.tsx
"use client";
import { MotionConfig } from "motion/react";
import { spring } from "@/lib/motion-tokens";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user" transition={spring.smooth}>
      {children}
    </MotionConfig>
  );
}
```
`reducedMotion="user"` disables transform and layout animations for users who ask for it,
but opacity and color still animate. Fades remain, movement goes.

### Orchestrated reveal (the one load or in-view moment)

```tsx
"use client";
import { motion, stagger, type Variants } from "motion/react";
import { dur, ease } from "@/lib/motion-tokens";

const list: Variants = {
  hidden: {},
  show: { transition: { delayChildren: stagger(0.05) } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: dur.slower, ease: ease.out } },
};

export function FeatureList({ items }: { items: { id: string; title: string }[] }) {
  return (
    <motion.ul
      variants={list}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.3 }}
      className="grid gap-4 md:grid-cols-3"
    >
      {items.map((f) => (
        <motion.li key={f.id} variants={item}>{f.title}</motion.li>
      ))}
    </motion.ul>
  );
}
```
Use this pattern for one section, not for every section on the page.

### Presence (mount and unmount)

```tsx
<AnimatePresence initial={false} mode="wait">
  {open && (
    <motion.div
      key="panel"
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      exit={{ opacity: 0, height: 0, transition: { duration: dur.fast } }}
    />
  )}
</AnimatePresence>
```
The conditional goes inside `AnimatePresence`. Each direct child needs a stable `key`.
Exits are shorter than enters. (Animating `height: "auto"` is the one sanctioned exception
to transform-only, because Motion measures it. Keep it to small panels.)

### Shared element (tabs, selection, expanding cards)

```tsx
{tabs.map((t) => (
  <button key={t.id} onClick={() => setActive(t.id)} className="relative px-3 py-2"
          aria-selected={active === t.id} role="tab">
    {t.label}
    {active === t.id && (
      <motion.span layoutId="tab-indicator" transition={spring.snappy}
                   className="absolute inset-x-0 -bottom-px h-0.5 bg-primary" />
    )}
  </button>
))}
```
Change layout through `className` or `style`, not through `animate`. Set `borderRadius` in
`style` so distortion correction applies. Wrap independent groups in `<LayoutGroup>`.

### Scroll-linked value

```tsx
const { scrollYProgress } = useScroll();
const scaleX = useSpring(scrollYProgress, { stiffness: 200, damping: 30, restDelta: 0.001 });
return <motion.div aria-hidden style={{ scaleX }}
         className="fixed inset-x-0 top-0 z-30 h-0.5 origin-left bg-primary" />;
```
Section-scoped: `useScroll({ target: ref, offset: ["start end", "end start"] })`, then
`useTransform(scrollYProgress, [0, 1], [40, -40])` for a parallax `y`. Keep parallax
distances small (under about 60 px) so it reads as depth, not motion sickness.

### Gestures

```tsx
<motion.button whileTap={{ scale: 0.97 }} whileHover={{ y: -1 }} transition={spring.snappy} />
```
Hover effects should be subtle and never the only signal of interactivity.

### Bundle size

```tsx
import { LazyMotion, domAnimation } from "motion/react";
import * as m from "motion/react-m";

<LazyMotion features={domAnimation} strict>
  <m.div animate={{ opacity: 1 }} />
</LazyMotion>
```
Use `domAnimation` for animations, variants, exit, and gestures; `domMax` adds layout and
drag.

### Reading the preference in logic

`useReducedMotion()` from `motion/react` returns a boolean. Use it to swap a looping or
autoplaying animation for a static frame.

---

## 3. GSAP (timelines, scrub, pin, text splitting)

Packages: `gsap`, `@gsap/react`. All plugins, including ScrollTrigger and SplitText, ship in
the `gsap` package and are free to use.

### Setup and the `useGSAP` rules

```tsx
"use client";
import { useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(useGSAP, ScrollTrigger);
```
- Always pass `{ scope: ref }` so selector strings only match inside the component.
- Everything created synchronously in the callback is reverted on unmount.
- Animations created later (click handlers, timeouts) must be wrapped in `contextSafe`.
- Strict Mode runs effects twice. Prefer `gsap.from` with `immediateRender` defaults inside
  `useGSAP` (which reverts properly) over hand-rolled `useEffect`.

### Pinned, scrubbed scene with reduced-motion and responsive branches

```tsx
export function PinnedScene() {
  const root = useRef<HTMLElement>(null);

  useGSAP(() => {
    const mm = gsap.matchMedia();
    mm.add(
      {
        animate: "(prefers-reduced-motion: no-preference)",
        desktop: "(min-width: 1024px)",
      },
      (ctx) => {
        const { animate, desktop } = ctx.conditions as { animate: boolean; desktop: boolean };
        if (!animate) return; // reduced motion: the static layout is the experience

        const tl = gsap.timeline({
          defaults: { ease: "power3.out" },
          scrollTrigger: {
            trigger: root.current,
            start: "top top",
            end: desktop ? "+=150%" : "+=100%",
            scrub: 1,
            pin: true,
          },
        });
        tl.from(".scene-card", { yPercent: 30, opacity: 0, stagger: 0.15 })
          .to(".scene-title", { scale: 0.85, ease: "none" }, "<");
      },
    );
    return () => mm.revert();
  }, { scope: root });

  return (
    <section ref={root} className="relative min-h-dvh overflow-hidden">
      <h2 className="scene-title">…</h2>
      <div className="scene-card">…</div>
    </section>
  );
}
```
Pinning rules: animate the pinned element's children, not the pinned element. A
`transform` or `will-change: transform` on an ancestor breaks pinning. Create triggers in
page order, or call `ScrollTrigger.refresh()` after layout changes (fonts, images). Use
`markers: true` only while developing.

### Event-driven animation

```tsx
const { contextSafe } = useGSAP({ scope: root });
const flip = contextSafe(() => gsap.to(".chevron", { rotate: "+=180", duration: 0.25 }));
```

### Text reveal with SplitText

```tsx
import { SplitText } from "gsap/SplitText";
gsap.registerPlugin(SplitText);

useGSAP(() => {
  const mm = gsap.matchMedia();
  mm.add("(prefers-reduced-motion: no-preference)", () => {
    SplitText.create(".hero-title", {
      type: "lines",          // split only what you animate
      mask: "lines",          // clip each line for a clean rise
      autoSplit: true,        // re-split on font load and resize
      onSplit: (self) =>      // returning the tween lets SplitText revert and resync it
        gsap.from(self.lines, { yPercent: 100, duration: 0.8, stagger: 0.08, ease: "expo.out" }),
    });
  });
  return () => mm.revert();
}, { scope: root });
```
SplitText's default `aria: "auto"` keeps the heading readable to screen readers. Do not
combine it with `text-wrap: balance`. Use it on one headline, not on body copy.

---

## 4. Lenis (smooth scrolling for narrative sites only)

Use Lenis for long-form, scroll-driven marketing or storytelling pages. Do not use it in
apps, dashboards, documentation, or anywhere with forms and nested scroll areas.

Package: `lenis`. Include its CSS: `import "lenis/dist/lenis.css"`.

### React provider synchronized with GSAP

```tsx
// app/smooth-scroll.tsx
"use client";
import { useEffect, useRef } from "react";
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

function ScrollTriggerSync() {
  useLenis(() => ScrollTrigger.update()); // keep ScrollTrigger in step with Lenis
  return null;
}

export function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<LenisRef>(null);

  useEffect(() => {
    const update = (time: number) => lenisRef.current?.lenis?.raf(time * 1000); // GSAP s -> Lenis ms
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => gsap.ticker.remove(update);
  }, []);

  return (
    <ReactLenis root ref={lenisRef} options={{ autoRaf: false, lerp: 0.1, anchors: true }}>
      <ScrollTriggerSync />
      {children}
    </ReactLenis>
  );
}
```
Without GSAP, use `options={{ autoRaf: true }}` and skip the ticker code.

Rules:
- Lenis respects `prefers-reduced-motion` by default (1:1 scrolling, instant programmatic
  scrolls). Keep `respectReducedMotion` on.
- Add `data-lenis-prevent` to modals, menus, code blocks, and any inner scroll container.
- Stop it while a modal is open (`lenis.stop()` / `lenis.start()`).
- `anchors: true` keeps in-page links working. `position: sticky` keeps working because
  Lenis drives native scroll.
- Lenis has no CSS scroll-snap support; use `lenis/snap` if snapping is required.

---

## 5. React Three Fiber (real 3D only)

Packages: `three`, `@react-three/fiber` (v9 pairs with React 19), `@react-three/drei`.

### Lazy, poster-first, pausable canvas

```tsx
// components/hero-visual.tsx
"use client";
import dynamic from "next/dynamic";
import { useRef } from "react";
import { useInView, useReducedMotion } from "motion/react";

const HeroScene = dynamic(() => import("./hero-scene"), {
  ssr: false,
  loading: () => <img src="/hero-poster.avif" alt="" className="size-full object-cover" />,
});

export function HeroVisual() {
  const ref = useRef<HTMLDivElement>(null);
  const visible = useInView(ref, { margin: "200px" });
  const reduced = useReducedMotion();
  return (
    <div ref={ref} className="relative aspect-[4/3] w-full">
      <HeroScene active={visible && !reduced} />
    </div>
  );
}
```

```tsx
// components/hero-scene.tsx
"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import { Suspense, useRef } from "react";
import type { Mesh } from "three";

function Object3DModel() {
  const ref = useRef<Mesh>(null);
  useFrame((_, delta) => {
    if (ref.current) ref.current.rotation.y += delta * 0.3; // frame-rate independent, no setState
  });
  return (
    <mesh ref={ref}>
      <torusKnotGeometry args={[1, 0.3, 128, 16]} />
      <meshStandardMaterial roughness={0.35} metalness={0.2} />
    </mesh>
  );
}

export default function HeroScene({ active }: { active: boolean }) {
  return (
    <Canvas
      dpr={[1, 2]}
      frameloop={active ? "always" : "demand"}  // idle when off-screen or reduced motion
      camera={{ position: [0, 0, 5], fov: 40 }}
      fallback={<img src="/hero-poster.avif" alt="" />}
      aria-hidden="true"
    >
      <Suspense fallback={null}>
        <ambientLight intensity={0.4} />
        <directionalLight position={[3, 4, 5]} intensity={1.2} />
        <Object3DModel />
        <Environment preset="studio" />
      </Suspense>
    </Canvas>
  );
}
```

### Performance rules

- `frameloop="demand"` for static or interaction-only scenes; call `invalidate()` (from
  `useThree`) after imperative changes. Drei controls invalidate automatically.
- Never `setState` in `useFrame` or in `onPointerMove`. Mutate refs. Read fast-changing
  store values with `getState()` inside the frame loop.
- Never allocate in the loop. Hoist `const v = new Vector3()` outside the component.
- Share geometries and materials (`useMemo`, or declare once and reuse).
- Repeated objects use `<instancedMesh args={[undefined, undefined, count]}>` with
  `setMatrixAt` and `instanceMatrix.needsUpdate = true`. Keep draw calls in the low hundreds.
- Load assets with `useGLTF` / `useLoader` (cached). Generate JSX for models with `gltfjsx`.
  Compress models (Draco or Meshopt) and textures (KTX2).
- Toggle `visible` instead of mounting and unmounting heavy subtrees.
- Use drei `<PerformanceMonitor>` to lower DPR on weak devices, and `<Detailed>` for LOD.
- Wrap the canvas in an error boundary for WebGL context loss. The page must stay complete
  without the canvas.

### Vanilla three.js (outside React)

- `renderer.setPixelRatio(Math.min(devicePixelRatio, 2))`, and drive the loop with
  `renderer.setAnimationLoop(fn)`; pass `null` to pause when off-screen.
- Dispose geometries, materials, textures, and the renderer on teardown.
- `WebGPURenderer` (from `three/webgpu`, `await renderer.init()`) is available and falls back
  to WebGL. Only adopt it when the project already targets it.

---

## 6. Anti-patterns

- Fade-and-slide-up on every section, hover lift on every card.
- Two libraries animating the same element, or GSAP and Motion both driving scroll.
- `transition: all`, animating `width`/`height`/`top`/`left`, permanent `will-change`.
- Content hidden in the base style and revealed only by JavaScript.
- Scroll hijacking that changes scroll speed or direction, or blocks reaching the footer.
- Parallax on text, large parallax distances, or scroll scenes without a reduced-motion branch.
- Infinite loops without a pause control, autoplaying carousels.
- More than one WebGL canvas per page, or a canvas rendering while off-screen.
