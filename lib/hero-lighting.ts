/**
 * Clock → lighting for the homepage waterfront hero, ported from C:\VIDEO\cvs-local-time.html.
 *
 * Shared by the inline first-paint script (components/home/skyline-hero.tsx) and the video
 * controller (components/home/waterfront-video.tsx), so the stills painted before hydration and
 * the video layers that follow always agree.
 *
 * The source film has nine lighting phases, starting at 0, 10 … 80 s. The first
 * 60 frames of each phase play forward at 24 fps. The hero clips use those frames
 * only: frames 16–43 play as-is, followed by a smoothstep dissolve from frames
 * 44–59 into frames 0–15. Every clip is 44 frames, so both lighting layers loop
 * together. The existing first-frame posters still provide the no-motion view.
 */

export type Schedule = ReadonlyArray<readonly [hour: number, phase: number]>;

/** [local hour, lighting phase] — unchanged from cvs-local-time.html. */
export const SCHEDULE: Schedule = [
  [0, 70], [4.5, 70], [5.55, 80], [6.5, 0], [9, 10],
  [13, 20], [16, 30], [17.5, 40], [18.35, 50],
  [19.25, 60], [21, 70], [24, 70],
];

/** How bright each phase is (0 night … 1 midday). Drives the text scrim via --hero-daylight. */
export const DAYLIGHT: Readonly<Record<number, number>> = { 0: 0.75, 10: 1, 20: 1, 30: 1, 40: 0.85, 50: 0.55, 60: 0.3, 70: 0, 80: 0.2 };

export type HeroLighting = {
  /** Phase shown underneath, and the phase blending in on top of it by `mix` (0…1, smoothstep). */
  first: number;
  second: number;
  mix: number;
  daylight: number;
  posterA: string;
  posterB: string;
};

/**
 * Lighting for a local hour (0…24). `pixels` is the viewport width in device pixels and picks
 * the poster size. Self-contained on purpose (no outer references, plain syntax): its source is
 * inlined into the first-paint script.
 */
export function heroLighting(hour: number, schedule: Schedule, daylight: Readonly<Record<number, number>>, pixels: number): HeroLighting {
  let end = 1;
  while (end < schedule.length - 1 && schedule[end][0] <= hour) end++;
  const from = schedule[end - 1];
  const to = schedule[end];
  const t = Math.min(1, Math.max(0, (hour - from[0]) / (to[0] - from[0])));
  const mix = t * t * (3 - 2 * t);
  const size = pixels > 1000 ? 1920 : 960;
  const poster = (phase: number) => "/videos/posters/phase-" + (phase < 10 ? "0" : "") + phase + "-" + size + ".webp";
  return {
    first: from[1],
    second: to[1],
    mix,
    daylight: daylight[from[1]] * (1 - mix) + daylight[to[1]] * mix,
    posterA: poster(from[1]),
    posterB: poster(to[1]),
  };
}

/**
 * Writes the lighting onto the hero: --hero-daylight (text scrim) on the section, and the two
 * poster stills plus their mix on .waterfront (app/homepage.css). Self-contained, like heroLighting.
 */
export function paintHeroLighting(hero: HTMLElement, stage: HTMLElement, lighting: HeroLighting) {
  hero.style.setProperty("--hero-daylight", lighting.daylight.toFixed(3));
  stage.style.setProperty("--waterfront-poster-a", 'url("' + lighting.posterA + '")');
  stage.style.setProperty("--waterfront-poster-b", lighting.first === lighting.second ? "none" : 'url("' + lighting.posterB + '")');
  stage.style.setProperty("--waterfront-mix", lighting.mix.toFixed(3));
}

export const localHour = (date: Date) =>
  date.getHours() + date.getMinutes() / 60 + (date.getSeconds() + date.getMilliseconds() / 1000) / 3600;

export const clipUrl = (phase: number, small: boolean) =>
  `/videos/clips/phase-${String(phase).padStart(2, "0")}-${small ? "720p" : "1080p"}.mp4?v=forward`;

/**
 * Inline script placed right after the hero background: paints the visitor's local-time stills
 * before first paint, so a midday visit never flashes the no-JS default (sunset) first.
 */
export function firstPaintScript() {
  return `(function(){try{var h=document.currentScript.closest("#hero-section"),w=h.querySelector(".waterfront"),d=new Date();` +
    `if(w)(${paintHeroLighting})(h,w,(${heroLighting})(d.getHours()+d.getMinutes()/60+d.getSeconds()/3600,` +
    `${JSON.stringify(SCHEDULE)},${JSON.stringify(DAYLIGHT)},innerWidth*(devicePixelRatio||1)))}catch(e){}})()`;
}
