"use client";
/**
 * Pattern B — staged scroll story ("empty plot -> blueprint -> framed -> built -> welcome home").
 *
 * N stills of the SAME camera angle (see references/asset-pipeline.md: generate the final
 * state first, then edit backwards) stacked in one pinned stage. Each later stage fades in
 * ON TOP of the previous one (no dip to background), with a slow Ken Burns push-in.
 * A step rail and per-stage serif headline track the active stage.
 *
 * Reduced motion: renders an ordinary vertical list of figures with captions.
 *
 * Usage:
 *   const STAGES = [{ src: "/story/0-plot.webp", alt: "Empty wooded plot", eyebrow: "Step 1",
 *                     title: <>Breaking <em>ground</em></>, body: "Survey, soil, and foundations." }, ...];
 *   <StageStory stages={STAGES} vhPerStage={110} />
 */
import { useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { observeScrollProgress, scrollToProgress, useReducedMotion } from "./scroll-conductor";

export type Stage = {
  src: string;
  alt: string;
  eyebrow?: string;
  /** Pair an uppercase serif with an italic accent: <>FULLY <em>framed</em></> */
  title: ReactNode;
  body?: string;
  /** Short label for the step rail; defaults to the eyebrow or the index. */
  label?: string;
};

type Props = {
  stages: Stage[];
  /** Scroll distance per stage, in vh. */
  vhPerStage?: number;
  /** Ken Burns scale at the start of each stage (1 = off). */
  zoomFrom?: number;
  className?: string;
};

export function StageStory({ stages, vhPerStage = 100, zoomFrom = 1.1, className = "" }: Props) {
  const sectionRef = useRef<HTMLElement>(null);
  const layerRefs = useRef<(HTMLDivElement | null)[]>([]);
  const titleRefs = useRef<(HTMLDivElement | null)[]>([]);
  const railRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduced = useReducedMotion();
  const n = stages.length;

  useEffect(() => {
    if (reduced || n < 2) return;
    const section = sectionRef.current;
    if (!section) return;
    let active = -1;
    return observeScrollProgress(section, (p) => {
      const s = p * (n - 1); // 0..n-1, fractional
      layerRefs.current.forEach((el, i) => {
        if (!el) return;
        const fadeIn = i === 0 ? 1 : Math.min(1, Math.max(0, s - (i - 1)));
        // push-in runs from the moment the layer starts appearing until the next one covers it
        const life = Math.min(1, Math.max(0, (s - (i - 1)) / 2));
        el.style.opacity = String(fadeIn);
        el.style.transform = `scale(${zoomFrom - (zoomFrom - 1) * life})`;
      });
      const next = Math.min(n - 1, Math.round(s));
      if (next !== active) {
        active = next;
        titleRefs.current.forEach((el, i) => el?.toggleAttribute("data-active", i === active));
        railRefs.current.forEach((el, i) => {
          if (!el) return;
          el.toggleAttribute("data-active", i === active);
          if (i === active) el.setAttribute("aria-current", "step");
          else el.removeAttribute("aria-current");
        });
      }
    });
  }, [reduced, n, zoomFrom]);

  if (reduced || n < 2) {
    return (
      <section className={`mx-auto grid max-w-5xl gap-16 px-4 py-24 ${className}`}>
        {stages.map((st, i) => (
          <figure key={i} className="grid gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={st.src} alt={st.alt} loading={i ? "lazy" : "eager"} className="aspect-video w-full rounded-lg object-cover" />
            <figcaption>
              {st.eyebrow && <p className="text-sm uppercase tracking-widest opacity-70">{st.eyebrow}</p>}
              <h2 className="stage-title text-4xl">{st.title}</h2>
              {st.body && <p className="mt-2 max-w-prose opacity-80">{st.body}</p>}
            </figcaption>
          </figure>
        ))}
      </section>
    );
  }

  return (
    <section
      ref={sectionRef}
      className={`relative h-(--story-h) ${className}`}
      style={{ "--story-h": `${n * vhPerStage}vh` } as CSSProperties}
    >
      <div className="sticky top-0 h-dvh overflow-hidden bg-black text-white">
        {stages.map((st, i) => (
          <div
            key={i}
            ref={(el) => {
              layerRefs.current[i] = el;
            }}
            className="absolute inset-0 will-change-[opacity,transform]"
            style={{ opacity: i === 0 ? 1 : 0, zIndex: i }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={st.src}
              alt={i === 0 ? st.alt : ""}
              loading={i < 2 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : "auto"}
              className="size-full object-cover"
            />
          </div>
        ))}

        {/* legibility scrim, bottom-left where the copy sits */}
        <div className="pointer-events-none absolute inset-0 z-[90] bg-linear-to-tr from-black/65 via-black/10 to-transparent" />

        <div className="absolute inset-x-0 bottom-0 z-[100] p-6 md:p-12">
          {stages.map((st, i) => (
            <div
              key={i}
              ref={(el) => {
                titleRefs.current[i] = el;
              }}
              data-active={i === 0 ? "" : undefined}
              className="absolute bottom-6 left-6 max-w-md translate-y-3 opacity-0 transition duration-500 data-active:translate-y-0 data-active:opacity-100 md:bottom-12 md:left-12"
            >
              {st.eyebrow && <p className="mb-2 text-xs uppercase tracking-[0.25em] opacity-80">{st.eyebrow}</p>}
              <h2 className="stage-title text-5xl leading-[0.95] md:text-7xl">{st.title}</h2>
              {st.body && <p className="mt-3 text-sm opacity-85 md:text-base">{st.body}</p>}
              <p className="mt-4 text-xs tabular-nums tracking-widest opacity-70">
                {String(i + 1).padStart(2, "0")} / {String(n).padStart(2, "0")}
              </p>
            </div>
          ))}
        </div>

        <nav aria-label="Story steps" className="absolute right-4 top-1/2 z-[100] -translate-y-1/2 md:right-8">
          <ol className="grid gap-3">
            {stages.map((st, i) => (
              <li key={i}>
                <button
                  ref={(el) => {
                    railRefs.current[i] = el;
                  }}
                  type="button"
                  aria-label={st.label ?? st.eyebrow ?? `Step ${i + 1}`}
                  onClick={() => sectionRef.current && scrollToProgress(sectionRef.current, i / (n - 1))}
                  className="grid size-6 place-items-center after:size-1.5 after:rounded-full after:bg-white/50 after:transition-all data-active:after:h-4 data-active:after:bg-white"
                />
              </li>
            ))}
          </ol>
        </nav>
      </div>
    </section>
  );
}
