"use client";
/**
 * Pattern C — character that looks at the cursor (Pixar-style mascot hero).
 *
 * Not 3D: nine pre-rendered head angles of one character (3x3 gaze grid, row-major:
 * up-left, up, up-right, left, center, right, down-left, down, down-right) plus an
 * optional blink frame. All frames are stacked; the one matching the pointer direction
 * is shown with a short crossfade. Blinks at random intervals and drifts back to center
 * when the pointer goes idle. A few px of parallax sells the depth.
 *
 * Assets: references/asset-pipeline.md -> "Character gaze sheet".
 *
 * Usage:
 *   <GazeCharacter alt="Buddy, our mascot, smiling"
 *     frames={["/buddy/ul.webp","/buddy/u.webp","/buddy/ur.webp","/buddy/l.webp","/buddy/c.webp",
 *              "/buddy/r.webp","/buddy/dl.webp","/buddy/d.webp","/buddy/dr.webp"]}
 *     blink="/buddy/blink.webp" className="aspect-square w-[min(80vw,520px)]" />
 */
import { useEffect, useRef } from "react";
import { useReducedMotion } from "./scroll-conductor";

type Props = {
  /** Exactly 9 frames, row-major from up-left to down-right. Index 4 is "looking at you". */
  frames: string[];
  blink?: string;
  alt: string;
  className?: string;
  /** Fraction of half the viewport inside which the gaze stays centered (hysteresis band). */
  deadZone?: number;
  /** Max parallax shift in px toward the pointer. 0 disables. */
  parallax?: number;
  /** ms without pointer movement before the gaze returns to center. */
  idleMs?: number;
};

const CENTER = 4;

export function GazeCharacter({
  frames,
  blink,
  alt,
  className = "",
  deadZone = 0.12,
  parallax = 8,
  idleMs = 2500,
}: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const imgRefs = useRef<(HTMLImageElement | null)[]>([]);
  const blinkRef = useRef<HTMLImageElement>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    const root = rootRef.current;
    if (!root || frames.length !== 9) return;

    let current = CENTER;
    let raf = 0;
    let px = 0;
    let py = 0;
    let idle: ReturnType<typeof setTimeout> | undefined;
    let blinkTimer: ReturnType<typeof setTimeout> | undefined;

    const show = (idx: number) => {
      if (idx === current) return;
      imgRefs.current[current]?.removeAttribute("data-on");
      imgRefs.current[idx]?.setAttribute("data-on", "");
      current = idx;
    };

    // classify with hysteresis so the gaze does not flicker on the zone border
    const axis = (v: number, prev: number) => {
      const band = prev === 1 ? deadZone : deadZone * 0.6;
      return v < -band ? 0 : v > band ? 2 : 1;
    };

    const update = () => {
      raf = 0;
      const r = root.getBoundingClientRect();
      const cx = r.left + r.width / 2;
      const cy = r.top + r.height * 0.4; // eyes sit above the box center
      const dx = (px - cx) / (window.innerWidth / 2);
      const dy = (py - cy) / (window.innerHeight / 2);
      const col = axis(dx, current % 3);
      const row = axis(dy, Math.floor(current / 3));
      show(row * 3 + col);
      if (parallax && !reduced) {
        const k = Math.max(-1, Math.min(1, dx)) * parallax;
        const j = Math.max(-1, Math.min(1, dy)) * parallax * 0.6;
        root.style.transform = `translate3d(${k}px, ${j}px, 0)`;
      }
    };

    const onPointer = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      if (!raf) raf = requestAnimationFrame(update);
      clearTimeout(idle);
      if (!reduced) {
        idle = setTimeout(() => {
          show(CENTER);
          root.style.transform = "";
        }, idleMs);
      }
    };

    const scheduleBlink = () => {
      blinkTimer = setTimeout(() => {
        const b = blinkRef.current;
        if (b && current === CENTER && !document.hidden) {
          b.setAttribute("data-on", "");
          setTimeout(() => b.removeAttribute("data-on"), 130);
        }
        scheduleBlink();
      }, 2500 + Math.random() * 3500);
    };

    window.addEventListener("pointermove", onPointer, { passive: true });
    window.addEventListener("pointerdown", onPointer, { passive: true });
    if (blink && !reduced) scheduleBlink();

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(idle);
      clearTimeout(blinkTimer);
      window.removeEventListener("pointermove", onPointer);
      window.removeEventListener("pointerdown", onPointer);
    };
  }, [frames.length, blink, deadZone, parallax, idleMs, reduced]);

  const base =
    "absolute inset-0 size-full object-contain opacity-0 transition-opacity ease-out data-on:opacity-100 select-none";
  const layer = `${base} duration-150`;

  return (
    <div
      ref={rootRef}
      className={`relative transition-transform duration-500 ease-out ${className}`}
      role="img"
      aria-label={alt}
    >
      {frames.map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          ref={(el) => {
            imgRefs.current[i] = el;
          }}
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          fetchPriority={i === CENTER ? "high" : "low"}
          data-on={i === CENTER ? "" : undefined}
          className={layer}
        />
      ))}
      {blink && (
        // eslint-disable-next-line @next/next/no-img-element
        <img ref={blinkRef} src={blink} alt="" aria-hidden="true" draggable={false} className={`${base} duration-75`} />
      )}
    </div>
  );
}
