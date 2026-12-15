import { headers } from "next/headers";
import Link from "@/components/localized-link";
import type { home } from "@/content/site";
import { WaterfrontVideo } from "@/components/home/waterfront-video";
import { firstPaintScript } from "@/lib/hero-lighting";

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
          the injected script is inert and WaterfrontVideo applies the lighting when it mounts.
          suppressHydrationWarning: browsers hide CSP nonces (the attribute reads nonce="" after
          parsing), so the hydrated innerHTML never matches the server markup. */}
      <span hidden suppressHydrationWarning dangerouslySetInnerHTML={{ __html: `<script${nonceAttribute}>${firstPaintScript()}</script>` }} />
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
    </section>
  );
}
