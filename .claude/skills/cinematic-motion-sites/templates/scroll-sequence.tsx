"use client";
/**
 * Pattern A — scroll-scrubbed film (the "jet flies in and breaks apart" hero).
 *
 * A pinned, viewport-sized canvas draws one pre-rendered frame per scroll position.
 * Frames come from scripts/make-sequence.mjs (WebP, desktop 16:9 + mobile 9:16 sets).
 *
 * - Poster <img> is the LCP element and the reduced-motion / no-JS experience.
 * - Loads frame 0 first, then a coarse pass (every 8th frame), then fills the gaps, so
 *   a fast flick always shows the nearest loaded frame instead of a blank.
 * - Draws only when progress changes. No continuous loop.
 * - Copy lives in semantic HTML children; use data-from / data-to beats (see scroll-conductor).
 *
 * Tailwind v4 classes. Usage:
 *   <ScrollSequence desktop={{ pattern: "/seq/jet/desktop/f_%04d.webp", frameCount: 144 }}
 *                   mobile={{ pattern: "/seq/jet/mobile/f_%04d.webp", frameCount: 96 }}
 *                   poster="/seq/jet/poster.webp" scrollVh={320}>
 *     <h1 data-from="0" data-to="0.35" className="opacity-0 transition-opacity data-active:opacity-100 motion-reduce:opacity-100">Premium. Accessible.</h1>
 *   </ScrollSequence>
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { createBeats, observeScrollProgress, useReducedMotion } from "./scroll-conductor";

export type FrameSet = {
  /** Public URL pattern with a printf-style counter, 1-based: "/seq/jet/desktop/f_%04d.webp" */
  pattern: string;
  frameCount: number;
};

type Props = {
  desktop: FrameSet;
  /** Portrait set used below 768px wide. Falls back to `desktop`. */
  mobile?: FrameSet;
  poster: string;
  mobilePoster?: string;
  /** Empty string when the visual is decorative and the copy carries the meaning. */
  posterAlt?: string;
  /** Total section height in vh. 300 = the film plays over two extra screens of scroll. */
  scrollVh?: number;
  /** Like CSS object-position, 0..1 on each axis. Keeps the subject in frame when cropping. */
  position?: [number, number];
  /** Fill colour behind the frames while loading (match the film's background). */
  background?: string;
  children?: ReactNode;
  className?: string;
};

const MOBILE_QUERY = "(max-width: 767px)";
const MAX_PARALLEL = 6;

export function ScrollSequence({
  desktop,
  mobile,
  poster,
  mobilePoster,
  posterAlt = "",
  scrollVh = 300,
  position = [0.5, 0.5],
  background = "#000",
  children,
  className = "",
}: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduced = useReducedMotion();
  const [px, py] = position;

  useEffect(() => {
    if (reduced) return;
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d", { alpha: false });
    if (!section || !canvas || !ctx) return;

    const set = mobile && window.matchMedia(MOBILE_QUERY).matches ? mobile : desktop;
    const n = set.frameCount;
    const url = (i: number) =>
      set.pattern.replace(/%0?(\d*)d/, (_m, w: string) => String(i + 1).padStart(Number(w || 1), "0"));

    const frames: (HTMLImageElement | undefined)[] = new Array(n);
    const beats = createBeats(section);
    let alive = true;
    let target = 0;
    let drawn = -1;
    let raf = 0;
    let cw = 0;
    let ch = 0;

    // ---- coarse-to-fine load order
    const order: number[] = [];
    const queued = new Uint8Array(n);
    const enqueue = (i: number) => {
      if (i >= 0 && i < n && !queued[i]) {
        queued[i] = 1;
        order.push(i);
      }
    };
    enqueue(0);
    for (const step of [8, 4, 2, 1]) for (let i = 0; i < n; i += step) enqueue(i);
    enqueue(n - 1);

    let cursor = 0;
    let inflight = 0;
    const pump = () => {
      while (alive && inflight < MAX_PARALLEL && cursor < order.length) {
        const i = order[cursor++];
        inflight++;
        const img = new Image();
        img.decoding = "async";
        img.src = url(i);
        img
          .decode()
          .then(() => {
            if (!alive) return;
            frames[i] = img;
            if (drawn !== target) schedule();
          })
          .catch(() => {
            /* missing frame: nearest() skips it */
          })
          .finally(() => {
            inflight--;
            pump();
          });
      }
    };

    const nearest = (i: number) => {
      for (let d = 0; d < n; d++) {
        if (frames[i - d]) return i - d;
        if (frames[i + d]) return i + d;
      }
      return -1;
    };

    const draw = () => {
      raf = 0;
      const k = nearest(target);
      if (k < 0 || k === drawn || !cw || !ch) return;
      const img = frames[k]!;
      // object-fit: cover with an object-position focal point
      const s = Math.max(cw / img.naturalWidth, ch / img.naturalHeight);
      const w = img.naturalWidth * s;
      const h = img.naturalHeight * s;
      ctx.drawImage(img, (cw - w) * px, (ch - h) * py, w, h);
      drawn = k;
      if (!canvas.hasAttribute("data-ready")) canvas.setAttribute("data-ready", "");
    };
    function schedule() {
      if (!raf) raf = requestAnimationFrame(draw);
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const r = canvas.getBoundingClientRect();
      cw = canvas.width = Math.max(1, Math.round(r.width * dpr));
      ch = canvas.height = Math.max(1, Math.round(r.height * dpr));
      ctx.fillStyle = background;
      ctx.fillRect(0, 0, cw, ch);
      drawn = -1; // resizing clears the canvas
      schedule();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const stopScroll = observeScrollProgress(section, (p) => {
      target = Math.min(n - 1, Math.round(p * (n - 1)));
      beats(p);
      schedule();
    });

    pump();

    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      stopScroll();
      ro.disconnect();
    };
  }, [reduced, desktop, mobile, px, py, background]);

  const objectPosition = `${px * 100}% ${py * 100}%`;

  return (
    <section
      ref={sectionRef}
      className={`relative h-(--seq-h) motion-reduce:h-auto ${className}`}
      style={{ "--seq-h": `${scrollVh}vh` } as CSSProperties}
    >
      <div className="sticky top-0 h-dvh overflow-hidden motion-reduce:relative" style={{ background }}>
        <picture>
          {mobilePoster && <source media={MOBILE_QUERY} srcSet={mobilePoster} />}
          {/* eslint-disable-next-line @next/next/no-img-element -- LCP poster, sized by CSS */}
          <img
            src={poster}
            alt={posterAlt}
            fetchPriority="high"
            className="absolute inset-0 size-full object-cover"
            style={{ objectPosition }}
          />
        </picture>
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          className="absolute inset-0 size-full opacity-0 transition-opacity duration-300 data-ready:opacity-100 motion-reduce:hidden"
        />
        <div className="relative z-10 h-full">{children}</div>
      </div>
    </section>
  );
}
