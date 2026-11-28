import Link from "@/components/localized-link";
import type { home } from "@/content/site";

export function SkylineHero({ hero, arabic }: { hero: typeof home.hero; arabic: boolean }) {
  return (
    <section id="hero-section" aria-labelledby="hero-title" className="skyline-hero">
      <div className="skyline-art" aria-hidden="true">
        <picture>
          <source media="(max-width: 760px)" srcSet="/images/homepage/cloud.webp" />
          <img src="/images/homepage/hero.webp" alt="" fetchPriority="high" />
        </picture>
      </div>
      <div className="skyline-copy">
        <p className="sig-eyebrow">{hero.eyebrow}</p>
        <h1 id="hero-title">
          {arabic ? <>{hero.titleWhite} <em>{hero.titleAccent}</em></> : <>
            Accelerating<br />Enterprise Value<br />with <em>Oracle Fusion<br />HCM Cloud</em>
          </>}
        </h1>
        <p className="skyline-intro">{hero.lead}</p>
        <div className="skyline-actions">
          <Link href={hero.primaryCta.href} className="sig-cta-pill">{hero.primaryCta.label} <span aria-hidden="true">↗</span></Link>
          <Link href={hero.secondaryCta.href} className="sig-ghost-pill">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><path d="M21 11a8 8 0 0 1-8 8H8l-5 2 1.5-5A8 8 0 1 1 21 11Z"/></svg>
            {hero.secondaryCta.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
