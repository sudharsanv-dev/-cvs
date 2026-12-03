import { headers } from "next/headers";
import Link from "@/components/localized-link";
import type { home } from "@/content/site";
import { WaterfrontVideo } from "@/components/home/waterfront-video";
import { firstPaintScript } from "@/lib/hero-lighting";

/**
 * The two orbital rings painted in cv-logo-glass.webp, traced in its pixel space (1400 x 559).
 * A small white light travels each ring (CSS stroke-dash animation, app/homepage.css). Each ring is
 * split by a line through its two side extremes: the back arc is drawn by the copy behind the image
 * (so the cloud hides it), the front arc by the copy in front of the image.
 */
const RINGS = [
  {
    id: "a",
    d: "M104,200C99,180 113,164 122,152C131,140 147,133 160,126C173,119 183,116 200,112C217,108 237,103 260,100C283,97 313,95 340,95C367,95 396,99 420,101C444,103 437,109 485,108C533,107 634,96 710,96C786,96 892,103 940,108C988,113 977,118 1000,125C1023,132 1053,140 1080,150C1107,160 1133,172 1160,187C1187,202 1217,222 1240,241C1263,260 1286,283 1300,301C1314,319 1324,334 1325,350C1326,366 1315,382 1305,395C1295,408 1291,415 1265,425C1239,435 1211,448 1150,455C1089,462 983,470 900,470C817,470 730,466 650,455C570,444 485,426 420,405C355,384 305,352 260,330C215,308 176,292 150,270C124,248 109,220 104,200Z",
    back: "0,0 1400,0 1400,359 0,187",
    front: "0,187 1400,359 1400,559 0,559",
  },
  {
    id: "b",
    d: "M1120,511C1188,515 1185,508 1210,506C1235,504 1254,503 1268,498C1282,493 1291,483 1296,474C1301,465 1302,454 1298,446C1294,438 1286,429 1275,424C1264,419 1244,420 1230,414C1216,408 1208,396 1190,385C1172,374 1168,358 1120,345C1072,332 987,315 900,305C813,295 695,288 600,285C505,282 393,289 330,290C267,291 248,291 220,290C192,289 173,283 160,285C147,287 138,294 140,300C142,306 155,313 175,322C195,331 206,335 260,352C314,369 410,400 500,422C590,444 697,466 800,481C903,496 1052,507 1120,511Z",
    back: "0,0 1400,0 1400,430 0,287",
    front: "0,287 1400,430 1400,559 0,559",
  },
] as const;

function RingLights({ layer }: { layer: "back" | "front" }) {
  return (
    <svg className={`hero-ring-lights hero-ring-${layer}`} viewBox="0 0 1400 559" aria-hidden="true" focusable="false">
      <defs>
        {RINGS.map((r) => (
          <clipPath key={r.id} id={`hero-ring-${r.id}-${layer}`}>
            <polygon points={r[layer]} />
          </clipPath>
        ))}
      </defs>
      {RINGS.map((r) => (
        <g key={r.id} className={`ring-${r.id}`} clipPath={`url(#hero-ring-${r.id}-${layer})`}>
          <path className="ring-glow" d={r.d} pathLength={1000} />
          <path className="ring-trail" d={r.d} pathLength={1000} />
          <path className="ring-head" d={r.d} pathLength={1000} />
        </g>
      ))}
    </svg>
  );
}

/**
 * Homepage hero: local-time waterfront video (components/home/waterfront-video.tsx),
 * a readability scrim, the floating glass logo as its own layer (3D hover + ring lights), and the copy.
 * Logo size, position and float are CSS custom properties on .skyline-hero
 * (app/homepage.css, "Hero" block) — no video editing needed to change them.
 */
export async function SkylineHero({ hero }: { hero: typeof home.hero }) {
  const nonce = (await headers()).get("x-nonce") ?? "";
  const nonceAttribute = /^[A-Za-z0-9+/=]+$/.test(nonce) ? ` nonce="${nonce}"` : "";
  return (
    // suppressHydrationWarning: the first-paint script sets --hero-daylight here before hydration.
    <section id="hero-section" aria-labelledby="hero-title" className="skyline-hero" data-tilt="hero" suppressHydrationWarning>
      <div className="skyline-art" aria-hidden="true">
        <WaterfrontVideo />
        <div className="skyline-scrim" />
      </div>
      {/* The browser runs this trusted markup while parsing the document. On client navigation
          the injected script is inert and WaterfrontVideo applies the lighting when it mounts. */}
      <span hidden dangerouslySetInnerHTML={{ __html: `<script${nonceAttribute}>${firstPaintScript()}</script>` }} />
      <div className="skyline-copy">
        <p className="sig-eyebrow">{hero.eyebrow}</p>
        <h1 id="hero-title">
          {hero.titleWhite} <em>{hero.titleAccent}</em>
        </h1>
        <p className="skyline-intro">{hero.lead}</p>
        <div className="skyline-actions">
          <Link href={hero.primaryCta.href} className="sig-cta-pill">{hero.primaryCta.label} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">↗</span></Link>
          <Link href={hero.secondaryCta.href} className="sig-ghost-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M21 11a8 8 0 0 1-8 8H8l-5 2 1.5-5A8 8 0 1 1 21 11Z"/></svg>
            {hero.secondaryCta.label}
          </Link>
        </div>
      </div>
      {/* After the copy in source order: on phones it flows below the buttons instead of over them. */}
      <div className="hero-logo" aria-hidden="true">
        <div className="hero-logo-stage">
          <RingLights layer="back" />
          {/* ?v=2: the base plate was removed from this file; the query busts the 1-day image cache. */}
          <img src="/images/homepage/cv-logo-glass.webp?v=2" alt="" width={1400} height={559} decoding="async" />
          <RingLights layer="front" />
        </div>
      </div>
    </section>
  );
}
