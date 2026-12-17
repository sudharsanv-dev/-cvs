import type { Metadata } from "next";
import Link from "@/components/localized-link";
import { headers } from "next/headers";
import { LeaderGrid } from "@/components/leader-grid";
import { TiltScope } from "@/components/home/tilt-scope";
import { SigIcon } from "@/components/sig-icon";
import { CountUp } from "@/components/motion/count-up";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";
import { faqJsonLd, jsonLdString, openGraphFor } from "@/lib/seo";
import "./about.css";

export async function generateMetadata(): Promise<Metadata> {
  const { about, primaryNav } = await getSite();
  return { title: primaryNav.find((n) => n.href === "/about")?.label, description: about.description, alternates: await localeAlternates("/about"), openGraph: openGraphFor(await getSite(), await getLocale(), "/about") };
}

/**
 * Wave behind the fact cards. It passes y=120 with a flat tangent at each column centre (x = 118,
 * 339, 560, 781, 1002 of 1120, for 5 columns across 104% of the row), so every node, set at the
 * same offset in about.css, sits on the line at any width and in RTL.
 */
const WAVE = "M0 126C50 126 80 120 118 120C200 120 260 102 339 120C420 138 480 136 560 120C640 104 700 100 781 120C860 140 930 134 1002 120C1050 111 1090 110 1120 112";

const CAPABILITY_MEDIA: Record<string, { src: string; width: number; height: number; slot: "wide" | "narrow"; isPhoto: boolean }> = {
  "cap-consulting": { src: "/images/about/about-capability-strategy.webp", width: 1344, height: 756, slot: "wide", isPhoto: true },
  "cap-implementation": { src: "/images/about/about-capability-implementation.webp", width: 1152, height: 864, slot: "narrow", isPhoto: true },
  "cap-integration": { src: "/images/about/about-capability-integration.webp", width: 1024, height: 682, slot: "narrow", isPhoto: true },
  "cap-support": { src: "/images/about/about-capability-support.webp", width: 1344, height: 756, slot: "wide", isPhoto: true },
};

/** About (approved Signature Blue mockup, 2026-11-28). Copy: content/site.ts `aboutPage` + `about`. */
export default async function AboutPage() {
  const { about, aboutPage: page, brand, home, leaders, ui } = await getSite();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const lastMilestone = page.milestones.length - 1;

  const leadWords = `${page.leadTitle} ${page.leadAccent}`.trim().split(/\s+/);
  const leadWarmAccent = leadWords.pop() ?? "";
  const leadHeadlineMain = leadWords.join(" ");

  return (
    <TiltScope className="sig-page abt-page">
      <svg className="abt-waves" aria-hidden="true" viewBox="0 0 1600 1000" preserveAspectRatio="none" fill="none">
        <path d="M-50 270C300 200 600 330 940 250S1400 160 1680 230" />
        <path d="M-50 880C320 820 640 940 980 860S1420 760 1680 820" />
      </svg>

      {/* Hero */}
      <section className="abt-hero" data-tilt="hero" aria-labelledby="abt-title">
        <div className="abt-hero-art" aria-hidden="true">
          <div className="abt-hero-drift">
            <div className="abt-hero-stage">
              <img src="/images/about/about-hero-vantage-atrium.webp" width="1922" height="818" alt="" fetchPriority="high" decoding="sync" />
            </div>
          </div>
        </div>
        <div className="abt-hero-copy">
          <p className="abt-eyebrow abt-eyebrow-line">{page.eyebrow}</p>
          <h1 id="abt-title">{page.titleWhite} <span className="sig-h1-accent">{page.titleAccent}</span></h1>
          <p className="abt-lead">{page.lead}</p>
          <div className="abt-hero-actions">
            <a href="#our-story" className="abt-cta">{page.storyCta}<span aria-hidden="true" className="abt-chev">›</span></a>
            <a href="#leadership" className="abt-ghost"><SigIcon name="people" />{page.teamCta}</a>
          </div>
        </div>
      </section>

      {/* Vision / mission / values */}
      <section className="abt-pillars" aria-label={`${page.vision.title} ${page.vision.accent}, ${page.mission.title} ${page.mission.accent}, ${page.valuesTitle} ${page.valuesAccent}`.trim()}>
        <article className="abt-pillar" data-tilt="card">
          <span className="sig-card-shine" aria-hidden="true" />
          <SigIcon name="target" className="abt-pillar-icon" />
          <div>
            <h2>{page.vision.title} <span className="sig-h1-accent">{page.vision.accent}</span></h2>
            <p>{page.vision.text}</p>
          </div>
          <span className="abt-pillar-wave" aria-hidden="true" />
        </article>
        <article className="abt-pillar" data-tilt="card">
          <span className="sig-card-shine" aria-hidden="true" />
          <SigIcon name="layers" className="abt-pillar-icon" />
          <div>
            <h2>{page.mission.title} <span className="sig-h1-accent">{page.mission.accent}</span></h2>
            <p>{page.mission.text}</p>
          </div>
          <span className="abt-pillar-wave" aria-hidden="true" />
        </article>
        <article className="abt-pillar abt-values" data-tilt="card">
          <span className="sig-card-shine" aria-hidden="true" />
          <div className="abt-values-head">
            <SigIcon name="diamond" className="abt-pillar-icon" />
            <h2>{page.valuesTitle} <span className="sig-h1-accent">{page.valuesAccent}</span></h2>
          </div>
          <ul>
            {about.values.items.map((v, i) => (
              <li key={v.title} className="abt-value">
                <SigIcon name={page.valueIcons[i] ?? "shield"} />
                <span>{v.title}</span>
                <span className="sr-only">: {v.text}</span>
              </li>
            ))}
          </ul>
        </article>
      </section>

      {/* Story + milestones */}
      <section id="our-story" className="abt-band abt-story" aria-labelledby="abt-story-title">
        <div className="abt-band-head">
          <p className="abt-eyebrow abt-eyebrow-line">{page.storyEyebrow}</p>
          <h2 id="abt-story-title" tabIndex={-1}>{page.storyTitle} <span className="sig-h1-accent">{page.storyAccent}</span></h2>
          <p className="abt-band-lead">{page.storyLead}</p>
          <details className="abt-more">
            <summary>{page.storyMore}<span aria-hidden="true" /></summary>
            <div className="abt-more-body">
              <div className="abt-more-copy">
                {about.story.paragraphs.map((p) => <p key={p}>{p}</p>)}
              </div>
              <div className="abt-more-brand" aria-hidden="true">
                <img
                  src="/images/brand/cvs-logo-stacked.webp"
                  alt=""
                  width={520}
                  height={421}
                  loading="lazy"
                  decoding="async"
                />
              </div>
            </div>
          </details>
        </div>
        <div className="abt-timeline">
          <svg className="abt-timeline-wave" viewBox="0 0 1120 160" preserveAspectRatio="none" aria-hidden="true" fill="none">
            <path className="abt-wave-base" d={WAVE} />
            <path className="abt-wave-glow" d={WAVE} />
          </svg>
          <ul aria-label={page.timelineLabel}>
            {page.milestones.map((m, i) => (
              <li key={m.label} className={i === lastMilestone ? "abt-milestone is-now" : "abt-milestone"}>
                <div className="abt-milestone-card" data-tilt="card">
                  <span className="sig-card-shine" aria-hidden="true" />
                  <SigIcon name={m.icon} />
                  <h3>{m.label}</h3>
                  <p>{m.text}</p>
                </div>
                <span className="abt-node" aria-hidden="true" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Capabilities */}
      <section className="abt-band abt-caps" aria-labelledby="abt-caps-title">
        <div className="abt-band-head">
          <p className="abt-eyebrow abt-eyebrow-line">{page.capsEyebrow}</p>
          <h2 id="abt-caps-title">{page.capsTitle}</h2>
          <p className="abt-band-lead">{page.capsLead}</p>
        </div>
        <ul className="abt-cap-list">
          {page.capabilities.map((c) => {
            const media = CAPABILITY_MEDIA[c.image] ?? { src: `/images/about/${c.image}.webp`, width: 330, height: 240, slot: "narrow" as const, isPhoto: false };
            const leadWords = `${page.leadTitle} ${page.leadAccent}`.trim().split(/\s+/);
  const leadWarmAccent = leadWords.pop() ?? "";
  const leadHeadlineMain = leadWords.join(" ");

  return (
              <li
                key={c.title}
                className={`abt-cap abt-cap--${media.slot}${media.isPhoto ? "" : " abt-cap--fallback-art"}`}
                data-tilt="card"
              >
                <div className="abt-cap-media" aria-hidden="true">
                  <img
                    src={media.src}
                    width={media.width}
                    height={media.height}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    className="abt-cap-art"
                  />
                </div>
                <div className="abt-cap-copy">
                  <h3>{c.title}</h3>
                  <p>{c.text}</p>
                </div>
                <span className="abt-cap-shine sig-card-shine" aria-hidden="true" />
              </li>
            );
          })}
        </ul>
      </section>

      {/* Leadership Spotlight (id + aria-labelledby used by tests/e2e/leadership-modal.spec.ts) */}
      <section id="leadership" className="abt-band abt-leaders" aria-labelledby="leadership-title">
        <div className="abt-band-head">
          <p className="abt-eyebrow abt-eyebrow-line">{page.leadEyebrow}</p>
          <h2 id="leadership-title" tabIndex={-1}>
            {leadHeadlineMain}{leadHeadlineMain && leadWarmAccent ? " " : ""}
            {leadWarmAccent && <span className="abt-lead-warm">{leadWarmAccent}</span>}
          </h2>
          <p className="abt-band-lead">{page.leadLead}</p>
        </div>
        <LeaderGrid leaders={leaders} labels={{ ...ui.leaders, readMore: ui.leaders.viewProfile, readMoreAbout: ui.leaders.viewProfileOf }}
          companyLinkedin={brand.socials.find((s) => s.name === "LinkedIn")?.href} directoryLabel={page.leadEyebrow} />
      </section>

      {/* Stats + CTA */}
      <div className="abt-closing">
        <ul className="abt-stats" aria-label={page.statsLabel}>
          {home.trustStrip.stats.map((s) => (
            <li key={s.label}>
              <SigIcon name={s.icon} />
              <p><strong><CountUp value={s.value} /></strong><span>{s.label}</span></p>
            </li>
          ))}
        </ul>
        <section className="abt-cta-card" aria-labelledby="abt-cta-title">
          <h2 id="abt-cta-title">{page.ctaTitle}</h2>
          <Link href="/contact" className="abt-cta">{page.ctaButton}<span aria-hidden="true" className="abt-chev abt-chev-flip">↗</span></Link>
        </section>
      </div>

      {/* FAQ: native disclosure widgets (also published as FAQPage structured data) */}
      <section className="abt-faq" aria-labelledby="faq-title">
        <h2 id="faq-title">{about.faq.title}</h2>
        <div className="abt-faq-list">
          {about.faq.items.map((item, i) => (
            <details key={item.q} className="abt-faq-item" open={i === 0}>
              <summary><h3>{item.q}</h3><span aria-hidden="true" /></summary>
              <p>{item.a}</p>
            </details>
          ))}
        </div>
        <script
          type="application/ld+json"
          nonce={nonce}
          // Built from static content only; jsonLdString escapes "<".
          dangerouslySetInnerHTML={{ __html: jsonLdString(faqJsonLd(about.faq.items)) }}
        />
      </section>
    </TiltScope>
  );
}
