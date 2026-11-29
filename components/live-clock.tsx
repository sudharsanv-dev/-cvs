"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { SiteContent } from "@/content";
import type { Locale } from "@/lib/i18n";
import { astroDay, ZONES, type AstroZone } from "@/lib/astro";

type Strings = SiteContent["ui"]["clock"];

/**
 * Navbar "Sun & Moon" astronomical clock (follows the owner's watch-dial reference): a round
 * dark-navy face with a thin metallic bezel and minute markings, live digital time in the
 * centre, sunrise at the top, sunset on the right, moonset at the bottom and moonrise on the
 * left, linked by a clockwise orbit with a travelling light. The navbar shows a simplified
 * version of the same dial; clicking it opens the full dial with today's actual event times for
 * Chennai (IST) or Doha (AST). No hands or gauge. Time renders only after mount (no hydration
 * mismatch) and the button has a fixed size, so the navbar never shifts.
 */

const STORAGE_KEY = "cvs-clock-zone";
const C = 150; // expanded dial centre (viewBox 300 x 300)
const polar = (deg: number, r: number, c = C) => {
  const a = (deg * Math.PI) / 180;
  // Rounded: raw floats differ in the last digit between Node and the browser (hydration mismatch).
  return { x: Math.round((c + r * Math.sin(a)) * 100) / 100, y: Math.round((c - r * Math.cos(a)) * 100) / 100 };
};
/** Clockwise arc between two compass angles (0 = top). */
const arc = (from: number, to: number, r: number, c = C) => {
  const a = polar(from, r, c);
  const b = polar(to, r, c);
  return `M ${a.x.toFixed(2)} ${a.y.toFixed(2)} A ${r} ${r} 0 0 1 ${b.x.toFixed(2)} ${b.y.toFixed(2)}`;
};

export function LiveClock({ locale, t }: { locale: Locale; t: Strings }) {
  const id = useId().replace(/:/g, "");
  const [zone, setZone] = useState<AstroZone>("qatar");
  const [now, setNow] = useState<number | null>(null);
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Remembered zone (per-viewer convenience only).
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "india" || saved === "qatar") setZone(saved);
    } catch {}
  }, []);

  // Live time, aligned to the second.
  useEffect(() => {
    setNow(Date.now());
    let timer = 0;
    const schedule = () => {
      timer = window.setTimeout(() => {
        setNow(Date.now());
        schedule();
      }, 1000 - (Date.now() % 1000));
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, []);

  // Today's events, recomputed when the zone or the local date changes.
  const dayKey = now === null ? null : `${zone}:${Math.floor((now + ZONES[zone].offsetMin * 60_000) / 86_400_000)}`;
  const events = useMemo(() => (now === null || dayKey === null ? null : astroDay(zone, now)), [dayKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Close on Escape (focus back to the button) and on outside click.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const z = ZONES[zone];
  const fmt = (ms: number | null) =>
    ms === null
      ? t.unavailable
      : new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: z.timeZone }).format(ms);
  const time = now === null ? "--:--" : fmt(now);
  const pending = events === null;

  const chooseZone = (next: AstroZone) => {
    setZone(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
  };

  // Event placements on the dial: sunrise top, sunset right, moonset bottom, moonrise left.
  const quadrants = [
    { key: "sunrise", deg: 0, ms: events?.sunrise ?? null, tone: "sun", rise: true },
    { key: "sunset", deg: 90, ms: events?.sunset ?? null, tone: "sun", rise: false },
    { key: "moonset", deg: 180, ms: events?.moonset ?? null, tone: "moon", rise: false },
    { key: "moonrise", deg: 270, ms: events?.moonrise ?? null, tone: "moon", rise: true },
  ] as const;

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={`${id}-panel`}
        aria-label={`${t.shortZone[zone]} · ${t.open} (${time} ${z.abbr})`}
        onClick={() => setOpen((v) => !v)}
        className="astro-trigger inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-transparent px-2 text-[#EAF2FF] transition-colors hover:border-[rgb(86_170_255/0.35)] hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#56B8FF]"
      >
        {/* Simplified dial: bezel, markings, sun/moon at the four quarters, orbiting light. */}
        <svg viewBox="0 0 100 100" className="size-8 shrink-0" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-mb`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" className="astro-metal-a" />
              <stop offset="0.5" className="astro-metal-b" />
              <stop offset="1" className="astro-metal-a" />
            </linearGradient>
            <radialGradient id={`${id}-mf`} cx="0.5" cy="0.45" r="0.6">
              <stop offset="0" className="astro-face-a" />
              <stop offset="1" className="astro-face-b" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="50" r="47" fill={`url(#${id}-mf)`} />
          <circle cx="50" cy="50" r="47" fill="none" stroke={`url(#${id}-mb)`} strokeWidth="3" />
          {[0, 90, 180, 270].map((d) => {
            const a = polar(d, 41, 50);
            const b = polar(d, 36, 50);
            return <line key={d} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="astro-tick-major" strokeWidth="2.5" strokeLinecap="round" />;
          })}
          <circle cx="50" cy="50" r="26" className="astro-orbit" fill="none" strokeWidth="1.2" />
          <circle cx="50" cy="24" r="5.5" className="astro-sun-fill" />
          <circle cx="76" cy="50" r="4.5" className="astro-sunset-fill" />
          <circle cx="50" cy="76" r="4.5" className="astro-moon-fill" />
          <path d="M 25.5 46 a 5 5 0 1 0 4.5 8 a 4 4 0 1 1 -4.5 -8 Z" className="astro-moon-fill" />
          <g className="astro-orbiter">
            <circle cx="50" cy="24" r="2.4" className="astro-light" />
          </g>
          <circle cx="50" cy="50" r="3" className="astro-hub" />
        </svg>
        <span className="hidden whitespace-nowrap text-xs font-medium text-[#EAF2FF] min-[1440px]:inline">
          {t.shortZone[zone]}
        </span>
      </button>

      <div
        id={`${id}-panel`}
        role="dialog"
        aria-modal="false"
        aria-labelledby={`${id}-title`}
        hidden={!open}
        className="astro-panel fixed inset-x-4 top-20 z-50 rounded-card border border-hairline bg-chrome p-4 shadow-panel sm:absolute sm:inset-x-auto sm:end-0 sm:top-full sm:mt-3 sm:w-[23rem]"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 id={`${id}-title`} className="text-sm font-semibold text-ink">{t.title}</h2>
          <div role="group" aria-label={t.zones} className="inline-flex rounded-full border border-hairline bg-white/5 p-1">
            {(["india", "qatar"] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={zone === key}
                onClick={() => chooseZone(key)}
                className={`min-h-9 rounded-full px-3 text-xs font-semibold transition-colors ${zone === key ? "bg-action text-white" : "text-ink-2 hover:text-ink"}`}
              >
                {t[key]} <span className="opacity-70">{ZONES[key].abbr}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Full dial. Labels and times are real text (readable by screen readers via the list below). */}
        <div dir="ltr" className="mx-auto mt-3 w-full max-w-[20rem]">
        <svg key={zone} viewBox="0 0 300 300" className="astro-dial block w-full" aria-hidden="true">
          <defs>
            <linearGradient id={`${id}-bezel`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" className="astro-metal-a" />
              <stop offset="0.45" className="astro-metal-b" />
              <stop offset="1" className="astro-metal-a" />
            </linearGradient>
            <radialGradient id={`${id}-face`} cx="0.5" cy="0.42" r="0.62">
              <stop offset="0" className="astro-face-a" />
              <stop offset="1" className="astro-face-b" />
            </radialGradient>
            <linearGradient id={`${id}-sunsetArc`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="astro-sun-stop" />
              <stop offset="1" className="astro-dusk-stop" />
            </linearGradient>
            <linearGradient id={`${id}-dawnArc`} x1="0" y1="1" x2="0" y2="0">
              <stop offset="0" className="astro-moon-stop" />
              <stop offset="1" className="astro-sun-stop" />
            </linearGradient>
            <marker id={`${id}-arrowSun`} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" className="astro-sun-fill" />
            </marker>
            <marker id={`${id}-arrowMoon`} viewBox="0 0 10 10" refX="6" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">
              <path d="M0 0 L10 5 L0 10 z" className="astro-moon-fill" />
            </marker>
          </defs>

          {/* Face, bezel and markings */}
          <circle cx={C} cy={C} r="146" fill={`url(#${id}-face)`} />
          <circle cx={C} cy={C} r="146" fill="none" stroke={`url(#${id}-bezel)`} strokeWidth="3" />
          {Array.from({ length: 60 }, (_, i) => {
            const quarter = i % 15 === 0;
            const five = i % 5 === 0;
            const a = polar(i * 6, 138);
            const b = polar(i * 6, quarter ? 124 : five ? 130 : 134);
            return (
              <line key={i} x1={a.x} y1={a.y} x2={b.x} y2={b.y} className={quarter ? "astro-tick-major" : "astro-tick"}
                strokeWidth={quarter ? 3 : five ? 1.6 : 0.8} strokeLinecap="round" />
            );
          })}

          {/* Distant mountains (lower half) */}
          <path d="M 40 205 L 78 178 L 98 190 L 132 160 L 160 182 L 186 166 L 222 194 L 262 205 Z" className="astro-mountains" />

          {/* Clockwise orbit: sunrise → sunset → moonset → moonrise → sunrise */}
          <path d={arc(20, 70, 104)} className="astro-arc-sun" fill="none" strokeWidth="2" strokeLinecap="round" markerEnd={`url(#${id}-arrowSun)`} />
          <path d={arc(110, 160, 104)} stroke={`url(#${id}-sunsetArc)`} fill="none" strokeWidth="2" strokeLinecap="round" markerEnd={`url(#${id}-arrowMoon)`} />
          <path d={arc(200, 250, 104)} className="astro-arc-moon" fill="none" strokeWidth="2" strokeLinecap="round" markerEnd={`url(#${id}-arrowMoon)`} />
          <path d={arc(290, 340, 104)} stroke={`url(#${id}-dawnArc)`} fill="none" strokeWidth="2" strokeLinecap="round" markerEnd={`url(#${id}-arrowSun)`} />
          <g className="astro-orbiter">
            <circle cx={C} cy={C - 104} r="3.4" className="astro-light" />
          </g>

          {/* Sunrise (top): rising sun with rays over a horizon */}
          <g className="astro-glow-sun">
            {[-60, -30, 0, 30, 60].map((d) => {
              const a = polar(d, 22, 0);
              const b = polar(d, 30, 0);
              return <line key={d} x1={C + a.x} y1={62 + a.y} x2={C + b.x} y2={62 + b.y} className="astro-ray" strokeWidth="2" strokeLinecap="round" />;
            })}
            <path d={`M ${C - 17} 62 A 17 17 0 0 1 ${C + 17} 62 Z`} className="astro-sun-fill" />
            <line x1={C - 28} y1="63.5" x2={C + 28} y2="63.5" className="astro-horizon" strokeWidth="1.5" strokeLinecap="round" />
          </g>
          {/* Sunset (right): setting sun on the horizon */}
          <g className="astro-glow-sun">
            <path d={`M ${C + 84} 128 A 15 15 0 0 1 ${C + 114} 128 Z`} className="astro-sunset-fill" />
            <line x1={C + 74} y1="129.5" x2={C + 124} y2="129.5" className="astro-horizon" strokeWidth="1.5" strokeLinecap="round" />
          </g>
          {/* Moonrise (left): crescent with stars */}
          <g className="astro-glow-moon">
            <path d={`M ${C - 92} 108 a 15 15 0 1 0 14 22 a 12 12 0 1 1 -14 -22 Z`} className="astro-moon-fill" />
            <path d={`M ${C - 70} 106 l 1.5 3.5 l 3.5 1.5 l -3.5 1.5 l -1.5 3.5 l -1.5 -3.5 l -3.5 -1.5 l 3.5 -1.5 Z`} className="astro-star" />
          </g>
          {/* Moonset (bottom): full moon sinking into clouds */}
          <g className="astro-glow-moon">
            <circle cx={C} cy="226" r="15" className="astro-fullmoon" />
            <path d={`M ${C - 30} 238 q 6 -9 14 -4 q 6 -10 16 -4 q 8 -8 16 2 q 10 -2 14 6 Z`} className="astro-cloud" />
          </g>

          {/* Event labels and actual times */}
          {[
            { x: C, y: 88, label: t.sunrise, ms: events?.sunrise ?? null, tone: "sun" },
            { x: C + 100, y: 150, label: t.sunset, ms: events?.sunset ?? null, tone: "sun" },
            { x: C, y: 262, label: t.moonset, ms: events?.moonset ?? null, tone: "moon" },
            { x: C - 100, y: 150, label: t.moonrise, ms: events?.moonrise ?? null, tone: "moon" },
          ].map((e) => (
            <g key={e.label} className="astro-swap">
              <text x={e.x} y={e.y} textAnchor="middle" className="astro-label">{e.label}</text>
              <text x={e.x} y={e.y + 16} textAnchor="middle" className={e.ms === null ? "astro-time-na" : e.tone === "sun" ? "astro-time-sun" : "astro-time-moon"}>
                {pending ? "--:--" : fmt(e.ms)}
              </text>
            </g>
          ))}

          {/* Centre: live digital time */}
          <rect x={C - 52} y={C - 26} width="104" height="52" rx="18" className="astro-centre" />
          <text x={C} y={C + 6} textAnchor="middle" className="astro-digital astro-swap">{time}</text>
          <text x={C} y={C + 19} textAnchor="middle" className="astro-label">{t.title} · {z.abbr}</text>
        </svg>
        </div>

        {/* Same data as an accessible list (the dial graphic is hidden from screen readers). */}
        <ul className="sr-only">
          <li>{t.title}: {time} {z.abbr}</li>
          {quadrants.map((q) => (
            <li key={q.key}>{t[q.key]}: {fmt(q.ms)}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export default LiveClock;
