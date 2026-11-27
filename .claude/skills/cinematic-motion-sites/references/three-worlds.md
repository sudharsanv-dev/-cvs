# Patterns D and E: real-time 3D worlds driven by scroll

Templates: `templates/iso-world.tsx` (D), `templates/day-cycle.tsx` (E), on
`templates/scroll-conductor.ts`. Packages: `three`, `@react-three/fiber`,
`@react-three/drei` (+ `@types/three`). General R3F performance rules are in ui-craft
`references/motion.md` §5; this file covers what is specific to scroll worlds.

## Architecture (both patterns)

```
<section h=600vh ref>                      scroll distance = journey length
  <div sticky top-0 h-dvh>
    <Canvas frameloop={active ? "always" : "never"}>   one canvas for the whole journey
       camera/time read progress.current in useFrame    (no React state while scrolling)
    </Canvas>
    <copy cards / HUD with data-from/data-to beats>     semantic HTML over the canvas
  </div>
</section>
```

- One persistent scene. Scroll moves the camera or the clock; it never mounts/unmounts
  objects mid-journey (toggle `visible` instead).
- Same scroll position = same frame: camera targets are pure functions of progress; only
  the final approach is damped (exponential, frame-rate independent, `dt` capped at 1/30 s).
- Ambient life (trucks, birds, fireflies) may use the clock, but nothing that tells the
  story depends on elapsed time.

## Page assembly in Next.js (shared)

`next/dynamic` with `ssr: false` is only allowed inside a Client Component.

```tsx
// components/motion/day-story.tsx
"use client";
import dynamic from "next/dynamic";
import { useRef } from "react";
import { DayHud } from "./day-cycle";
import { useInViewport, useReducedMotion, useScrollProgress } from "./scroll-conductor";

const DayCycleScene = dynamic(() => import("./day-cycle"), {
  ssr: false,
  loading: () => <img src="/posters/day.webp" alt="" className="absolute inset-0 size-full object-cover" />,
});

const beat = "opacity-0 transition duration-700 data-active:opacity-100 motion-reduce:opacity-100";

export function DayStory() {
  const ref = useRef<HTMLElement>(null);
  const progress = useScrollProgress(ref);
  const visible = useInViewport(ref);
  const reduced = useReducedMotion();

  return (
    <section ref={ref} className="relative h-[600vh] motion-reduce:h-auto">
      <div className="sticky top-0 h-dvh overflow-hidden bg-[#141a33] motion-reduce:relative">
        {reduced ? (
          <img src="/posters/day.webp" alt="" className="absolute inset-0 size-full object-cover" />
        ) : (
          <DayCycleScene progress={progress} active={visible} />
        )}
        <DayHud sectionRef={ref} />
        <p className="absolute left-6 top-6 text-sm uppercase tracking-[0.3em] text-white/80">A day</p>
        <div className="absolute bottom-24 right-6 max-w-sm text-right text-white md:right-12">
          <h2 data-from="0.84" data-to="1" className={`font-serif text-5xl md:text-6xl ${beat}`}>And then, the moon.</h2>
        </div>
      </div>
    </section>
  );
}
```

Wrap the dynamic scene in an error boundary that renders the poster, so a lost WebGL
context or a device without WebGL still gets the full page.

## Pattern D: isometric miniature world

```tsx
"use client";
import IsoWorld, { Convoy, isoShot, useClay, type Vec3 } from "./iso-world";

// module-level so the camera rail keeps its identity across renders
const SHOTS = [
  isoShot([0, 0, 0], 12),          // overview: the whole company
  isoShot([18, 0, -12], 30),       // warehouse
  isoShot([-15, 0, 15], 22, 70),   // port, slightly rotated azimuth
  isoShot([20, 0, 20], 26),        // rail yard
];
const RING: Vec3[] = [[-27, 0, -27], [27, 0, -27], [27, 0, 27], [-27, 0, 27]];

function City() {
  const clay = useClay("#f3f3f1");
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} receiveShadow material={clay}><planeGeometry args={[160, 160]} /></mesh>
      {/* buildings, cranes, containers: procedural boxes or an optimised GLB, all in clay */}
      <Convoy path={RING} count={8} color="#e0262b" speed={0.03} />
    </>
  );
}
// <IsoWorld shots={SHOTS} progress={progress} active={visible}><City /></IsoWorld>
```

Art direction that makes it read as a "tiny city":

- Everything clay white / warm grey, roughness ~0.9; only vehicles and key props in the
  brand colour. That single rule is what makes viewers follow the trucks.
- Orthographic camera (no perspective distortion) from `isoShot` (azimuth 45 deg,
  elevation ~35 deg). Vary zoom and target between shots; rotate azimuth sparingly (<= 30 deg).
- Strong key light from the side, low hemisphere fill, visible cast shadows. A key light at
  the camera's azimuth hides every shadow behind its object (seen in testing).
- Frosted copy card on the left: `bg-white/70 backdrop-blur rounded-2xl p-6`, one beat per shot.
- Optional depth cue: `fog` in the background colour so far tiles fade out.

Tuning: one shot per beat; `lag` in `CameraRail` (default 5) trades responsiveness for
glide; `shadowExtent` must cover the visible area of every shot, or shadows clip. For very
large worlds, move the shadow light's target with the camera look point.

Interactivity (optional): R3F pointer events on meshes (`onPointerOver`, `onClick`) for a
hover tooltip or a click-to-focus that scrolls to that shot's beat. Keep it optional; the
journey must work by scrolling alone.

## Pattern E: time-of-day landscape

Everything is driven by `DAY_KEYS` (hour, label, sky top/bottom, fog, light colour and
intensity, ambient, star opacity). `hourAt(progress)` maps scroll to 06:00-22:00 and each
frame samples the table once. To restyle, edit the table, not the render code:

| Key | Visual |
|---|---|
| `top` / `bottom` | Sky dome gradient (custom shader, `colorspace_fragment` keeps colours correct) |
| `fog` | Fog colour, also the hemisphere light's ground colour |
| `light`, `lightIntensity` | Directional light that follows the sun until 18:30, then the moon |
| `ambient` | Hemisphere fill |
| `stars` | Opacity of a 1,400-point star field (upper hemisphere) |

Built in: sun and moon on an arc kept inside the camera's view (a first draft put them
above the frame; check with screenshots at midday and night), a V formation of birds in
daylight, fireflies (`drei` `Sparkles`) after 19:36, a gentle dolly forward, and `DayHud`
with a live clock and a timeline (44 px dot targets on phones, text labels on desktop).

Swap the procedural valley for a modelled scene by replacing `<Valley />`; keep the
`World` lighting and sky.

## Budgets and performance

| | Mobile | Desktop |
|---|---|---|
| DPR | `[1, 1.5]` | `[1, 1.75]`-`[1, 2]` |
| Visible triangles | < 300 k | < 1 M |
| Draw calls | < 80 | < 150 (instance anything repeated) |
| Shadow casters | 1 light, 1024-2048 map | 1 light, 2048 map |

- `frameloop={active ? "always" : "never"}` with `useInViewport`; pause when the tab is hidden.
- Use `shadows="percentage"` with three >= 0.18x (R3F's default and "soft" request the
  removed PCFSoftShadowMap).
- Never allocate in `useFrame`; the templates hoist every Vector3/Object3D.
- Instanced meshes cull with cached bounds: call `computeBoundingSphere()` after placing
  static instances (the valley trees do), and set `frustumCulled={false}` on instances that
  move every frame (the `Convoy` does), or they can vanish when the camera looks elsewhere.
- Test on a mid-range phone or with 4x CPU throttling; drop DPR before dropping content.
