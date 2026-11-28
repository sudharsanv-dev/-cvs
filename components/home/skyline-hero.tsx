import Link from "@/components/localized-link";
import type { home } from "@/content/site";

export function SkylineHero({ hero }: { hero: typeof home.hero }) {
  return (
    <section id="hero-section" aria-labelledby="hero-title" className="skyline-hero" data-tilt="hero">
      <div className="skyline-art" aria-hidden="true">
        <div className="skyline-drift">
          <div className="skyline-stage">
            <picture>
              <source media="(max-width: 760px)" srcSet="/images/homepage/cloud.webp" />
              <img src="/images/homepage/hero.webp" alt="" fetchPriority="high" />
            </picture>
            {/* Light effects aligned to the cloud in hero.webp (desktop art only) */}
            <div className="skyline-fx">
              <span className="fx-pedestal" />
              <span className="fx-glint" />
              <span className="fx-orbit fx-orbit-a"><span className="fx-arm"><i /><i /></span></span>
              <span className="fx-orbit fx-orbit-b"><span className="fx-arm"><i /><i /></span></span>
            </div>
          </div>
        </div>
      </div>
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
