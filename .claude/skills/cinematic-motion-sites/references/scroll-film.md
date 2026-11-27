# Patterns A and B: scrubbed film and staged story

Templates: `templates/scroll-sequence.tsx` (A), `templates/stage-story.tsx` (B), both on
`templates/scroll-conductor.ts`. No animation library required.

## How the scroll stage works

```
<section style="height: 320vh">          <- scroll distance = film length
  <div class="sticky top-0 h-dvh">       <- the stage stays pinned while the section scrolls past
    <img poster> <canvas> <copy beats>
  </div>
</section>
progress = clamp(-section.top / (section.height - viewport.height), 0, 1)
frame    = round(progress * (frameCount - 1))
```

CSS `position: sticky` does the pinning (no JS pin, no layout jump, works with Lenis because
Lenis drives native scroll). Progress is measured once per animation frame from
`getBoundingClientRect`, so it is exact in both directions and after reload.

## Pattern A: page assembly (Next.js App Router)

```tsx
// app/page.tsx  (Server Component)
import { JetHero } from "@/components/motion/jet-hero";
export default function Page() {
  return (<main><JetHero /> {/* ordinary sections follow */}</main>);
}
```

```tsx
// components/motion/jet-hero.tsx
"use client";
import { ScrollSequence, type FrameSet } from "./scroll-sequence";
import manifest from "@/public/seq/jet/manifest.json"; // written by make-sequence.mjs

// keep FrameSet objects module-level: inline objects would re-run the loader effect on every render
const DESKTOP: FrameSet = manifest.desktop;
const MOBILE: FrameSet = manifest.mobile;

const beat = "opacity-0 translate-y-4 transition duration-700 data-active:opacity-100 data-active:translate-y-0 motion-reduce:opacity-100 motion-reduce:translate-y-0";

export function JetHero() {
  return (
    <ScrollSequence desktop={DESKTOP} mobile={MOBILE} poster={manifest.poster} mobilePoster={manifest.mobilePoster}
      scrollVh={320} position={[0.6, 0.5]} background="#f2f2ef">
      <div className="mx-auto grid h-full max-w-7xl content-start gap-4 px-4 pt-[18vh] md:px-8">
        <h1 data-from="0" data-to="0.45" className={`max-w-[12ch] text-[clamp(3rem,9vw,8rem)] leading-[0.9] tracking-tight ${beat}`}>
          Premium.<br />Accessible.
        </h1>
        <p data-from="0.05" data-to="0.45" className={`max-w-sm text-lg ${beat}`}>Private aviation without the paperwork.</p>
      </div>
      <div className="absolute inset-x-0 bottom-[12vh] mx-auto max-w-7xl px-4 md:px-8">
        <h2 data-from="0.55" data-to="1" className={`ml-auto max-w-md text-4xl ${beat}`}>Every part, inspected.</h2>
      </div>
    </ScrollSequence>
  );
}
```

`resolveJsonModule` must be on (it is in Next.js defaults). If the manifest lives outside
`public/`, copy its numbers into a constant instead.

## Tuning A

| Knob | Start at | Effect |
|---|---|---|
| `scrollVh` | 250-350 | Film speed. ~100 vh per 2 seconds of footage feels natural. |
| Frame count | 24 fps x seconds | Halve fps before lowering resolution; 12-18 fps still reads smooth when scrubbed. |
| `position` | subject's x/y in the frame | Keeps the subject in view when the viewport crops the 16:9 film. |
| `background` | the film's backdrop colour | Fills the stage during load so there is no white flash. |
| Beat windows | `data-from`/`data-to` | Never show two headlines at once; leave a 0.05-0.1 gap. |

## Variants of A

- **Idle loop before scroll** (the OPTIKKA approach): play frames `0..k` on a timer while
  `progress === 0`, then hand over to scroll with a short tween of the frame index. Stop
  the loop under reduced motion and when the tab is hidden.
- **GSAP project:** if `gsap` is already installed, the same component can take progress
  from `ScrollTrigger.create({ trigger, start: "top top", end: "bottom bottom", scrub: true,
  onUpdate: (s) => render(s.progress) })`. Do not add GSAP only for this; sticky + the
  conductor is enough.
- **`<video>` renderer** (lighter payload, choppier backwards on weak phones): encode with
  `make-sequence.mjs --video`, fetch it to a Blob URL before enabling scrub, set
  `muted playsInline preload="auto"`, and write `video.currentTime = p * duration` at most
  once per frame, skipping the write while `video.seeking` is true. Keep the poster on top
  until `loadeddata`. Prefer frames whenever the film carries the page.
- **WebCodecs decode** (advanced): decode `scrub.mp4` into `VideoFrame`s up front and draw
  them like images. Only worth it for very long films; check browser support first.

## Pattern B: staged story

```tsx
"use client";
import { StageStory, type Stage } from "./stage-story";

const STAGES: Stage[] = [
  { src: "/story/0-blueprint.webp", alt: "Blueprint lines over an empty wooded plot", eyebrow: "The plan",
    title: <>DRAWN <em>first</em></>, body: "Every beam placed before a tree is cut." },
  { src: "/story/1-framed.webp", alt: "Timber frame of a two-storey house", eyebrow: "Week 6",
    title: <>FULLY <em>framed</em></>, body: "Structure and roofline in place." },
  { src: "/story/2-built.webp", alt: "Finished white farmhouse among pines", eyebrow: "Week 18",
    title: <>BRICK <em>by brick</em></>, body: "Envelope closed, windows in." },
  { src: "/story/3-interior.webp", alt: "Sunlit open-plan living room", eyebrow: "Handover",
    title: <>WELCOME <em>home</em></>, body: "Open the door and walk in." },
];

export function BuildStory() {
  return <StageStory stages={STAGES} vhPerStage={110} zoomFrom={1.1} />;
}
```

Title styling (globals.css), matching the reel's serif caps + italic gold accent:

```css
.stage-title { font-family: var(--font-display, "Playfair Display", Georgia, serif); font-weight: 800; letter-spacing: -0.01em; text-transform: uppercase; }
.stage-title em { font-style: italic; font-weight: 500; text-transform: none; color: var(--accent, #e9c27a); }
```

Behaviour: each later stage fades in on top of the previous one, so the image never dips
to black mid-transition; every layer pushes in from `zoomFrom` to 1 across its life; the
step rail buttons scroll to their stage (`scrollToProgress`); the active headline and rail
dot get `data-active`/`aria-current="step"`. Under reduced motion the component renders a
plain list of figures with captions.

Tuning: `vhPerStage` 90-130 (shorter feels like a slideshow, longer feels stuck);
`zoomFrom` 1.05-1.15; keep 4-7 stages. With Lenis, swap `window.scrollTo` inside
`scrollToProgress` for `lenis.scrollTo(top)` so rail clicks ease the same way as the wheel.

## Gotchas

- An ancestor with `overflow: hidden`, `transform`, or `contain: paint` breaks `sticky`.
  Check the parents of the section first when the stage refuses to pin.
- Use `h-dvh` for the stage, not `h-screen`, so mobile URL bars do not crop the copy.
- Do not put the frame canvas inside a `next/image`-style wrapper; the poster `<img>` is
  plain on purpose (it is the LCP element and is sized by CSS).
- Canvas memory: 150 decoded 1600 x 900 frames is roughly 0.9 GB of RGBA bitmaps if all are
  kept as `ImageBitmap`s (1600 x 900 x 4 bytes = 5.8 MB each). The template keeps `HTMLImageElement`s and lets the browser manage
  decoded memory. Do not convert everything to bitmaps on mobile.
- Changing breakpoints after load does not swap frame sets (chosen once on mount); that is
  deliberate, to avoid downloading both sets.
