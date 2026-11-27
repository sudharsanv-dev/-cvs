# Pattern C: character that looks at the cursor

Template: `templates/gaze-character.tsx`. No dependencies.

## Why it is not 3D

Reel 3's mascot reads as a live 3D model, but it is nine renders of the same character
(a 3x3 grid of head directions) plus a blink frame. The component picks the frame whose
direction matches the pointer and cross-fades in 150 ms. It costs ~10 images and no WebGL,
and it looks exactly like the art direction because it *is* the art.

```
frames (row-major)      pointer zones (relative to the character's eyes)
 0 up-left   1 up    2 up-right        dx < -dead | centre | dx > dead
 3 left      4 YOU   5 right      ->   rows by dy the same way, with hysteresis
 6 down-left 7 down  8 down-right      so the gaze does not flicker on a border
```

Assets and slicing: `asset-pipeline.md` -> "C. Character gaze sheet".

## Use

```tsx
"use client";
import { GazeCharacter } from "./gaze-character";

const FRAMES = Array.from({ length: 9 }, (_, i) => `/buddy/${i}.webp`);

export function MascotHero() {
  return (
    <section className="relative grid min-h-dvh items-end overflow-hidden bg-[#ff6a00] md:grid-cols-2">
      <div className="z-10 p-6 pb-16 md:p-16">
        <h1 className="text-[clamp(2.5rem,7vw,6rem)] font-black uppercase leading-[0.9] text-white">
          Your day just got a little easier.
        </h1>
      </div>
      <GazeCharacter frames={FRAMES} blink="/buddy/blink.webp" alt="Buddy, the app's mascot, smiling"
        className="aspect-square w-full max-w-[640px] justify-self-center" />
    </section>
  );
}
```

## Props worth tuning

| Prop | Default | Notes |
|---|---|---|
| `deadZone` | 0.12 | Fraction of half the viewport that still counts as "looking at you". Larger = calmer. |
| `parallax` | 8 px | The whole character leans toward the pointer. 0 turns it off. |
| `idleMs` | 2500 | Gaze returns to centre after the pointer rests. |
| `blink` | none | Random 2.5-6 s interval, only while looking at centre, paused when the tab is hidden. |

## Rules

- All frames must share **eye height and scale**. Misaligned frames make the head bob.
- Frames are stacked `<img>`s, all eager-loaded (they are small). Only the centre frame
  gets `fetchPriority="high"`. The wrapper is `role="img"` with one meaningful `alt`.
- Touch: there is no hover, so the character looks toward taps (`pointerdown`) and drifts
  back to centre. Do not request device-orientation permission for a mascot.
- Reduced motion: following the pointer stays (user-driven), blink and idle drift stop,
  parallax is off.
- Upgrade path (true 3D): a rigged `.glb` in R3F, rotating the head bone toward the pointer
  with clamped yaw/pitch and damping. Only when the character must also walk, wave, or be
  viewed from many angles; it costs a WebGL canvas and a rig.
