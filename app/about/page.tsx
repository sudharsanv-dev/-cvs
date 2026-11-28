import type { Metadata } from "next";
import { LeaderGrid } from "@/components/leader-grid";
import { PracticeHeading } from "@/components/practice-heading";
import { DeliveryNetwork } from "@/components/delivery-network";
import { ButtonLink } from "@/components/ui";
import { getSite, getLocale, localeAlternates } from "@/lib/i18n-server";
import { Reveal } from "@/components/motion/reveal";
import { headers } from "next/headers";
import { faqJsonLd, jsonLdString } from "@/lib/seo";

export async function generateMetadata(): Promise<Metadata> {
  const { about, primaryNav } = await getSite();
  return { title: primaryNav.find((n) => n.href === "/about")?.label, description: about.description, alternates: await localeAlternates("/about") };
}

/** About (v3): content from https://cloudvan-ui.onrender.com/about via content/site.ts. */
export default async function AboutPage() {
  const { about, offices, home, leaders, ui } = await getSite();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  return (
    <>
      <div className="site-container practice-top about-intro">
        <PracticeHeading page="about" lead={about.lead} />
        <DeliveryNetwork offices={offices} why={home.why} ar={(await getLocale()) === "ar"} />
      </div>

      {/* Our story */}
      <section aria-labelledby="story-title" className="site-container pb-10 md:pb-16">
        <Reveal>
          <div className="story-layout">
            <h2 id="story-title" className="type-section text-ink">{about.story.title}</h2>
            <div className="space-y-5 text-base leading-relaxed text-ink-2 md:text-lg">
              <p>{about.story.paragraphs[0]}</p>
              {about.story.paragraphs.length > 1 && (
                <details className="story-more">
                  <summary>{ui.leaders.readMore}<span aria-hidden="true" /></summary>
                  {about.story.paragraphs.slice(1).map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                </details>
              )}
            </div>
          </div>
        </Reveal>
      </section>



      {/* Vision and mission */}
      <section aria-labelledby="driving-force-title" className="site-container pb-10 md:pb-16">
        <h2 id="driving-force-title" className="type-section text-ink">
          {about.drivingForce.title}
        </h2>
        <Reveal stagger={0.1} className="mt-6 md:mt-8">
          <div className="grid gap-4 lg:grid-cols-2 lg:gap-5">
            {about.drivingForce.items.map((item) => (
              <article key={item.title} data-reveal-item className="principle-panel">
                <h3 className="text-2xl font-semibold tracking-tight text-ink">{item.title}</h3>
                <p className="mt-4 text-base leading-relaxed text-ink-2">{item.text}</p>
              </article>
            ))}
          </div>
        </Reveal>
      </section>

      {/* Core values */}
      <section aria-labelledby="values-title" className="site-container pb-10 md:pb-16">
        <h2 id="values-title" className="type-section text-ink">
          {about.values.title}
        </h2>
        <Reveal stagger={0.08} className="mt-6 md:mt-8">
          <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
            {about.values.items.map((value) => (
              <li key={value.title} data-reveal-item className="h-full">
                <div className="h-full border-t border-hairline py-5 pe-4">
                    <h3 className="text-xl font-semibold tracking-tight text-ink">{value.title}</h3>
                    <p className="mt-2 text-base text-ink-2">{value.text}</p>
                  </div>

              </li>
            ))}
          </ul>
        </Reveal>
      </section>

      {/* Leadership */}
      <section aria-labelledby="leadership-title" className="site-container pb-16 md:pb-24">
        <h2 id="leadership-title" className="type-section text-ink">
          {about.leadership.title}
        </h2>
        <p className="mt-4 max-w-[52ch] text-lg text-ink-2 md:text-xl">{about.leadership.subtitle}</p>
        <Reveal stagger={0.08} className="mt-8"><LeaderGrid leaders={leaders} labels={ui.leaders} /></Reveal>
      </section>

      {/* FAQ: native disclosure widgets (keyboard and screen-reader friendly, no JS) */}
      <section aria-labelledby="faq-title" className="site-container pb-16 md:pb-24">
        <h2 id="faq-title" className="type-section text-ink">
          {about.faq.title}
        </h2>
        <Reveal stagger={0.06} className="mt-6 md:mt-8">
          <div className="faq-list">
            {about.faq.items.map((item, i) => (
              <details key={item.q} data-reveal-item className="faq-item" open={i === 0}>
                <summary>
                  <h3>{item.q}</h3>
                  <span aria-hidden="true" />
                </summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </Reveal>
        <script
          type="application/ld+json"
          nonce={nonce}
          // Built from static content only; jsonLdString escapes "<".
          dangerouslySetInnerHTML={{ __html: jsonLdString(faqJsonLd(about.faq.items)) }}
        />
      </section>

      {/* Closing CTA */}
      <section aria-labelledby="about-contact-title" className="haze-center pb-28 pt-4 md:pb-36">
        <div className="site-container text-center">
          <h2 id="about-contact-title" className="type-statement mx-auto max-w-[16ch] text-ink">
            {home.contact.title}
          </h2>
          <p className="mx-auto mt-5 max-w-[42ch] text-lg text-ink-2 md:text-xl">{home.contact.text}</p>
          <ButtonLink href="/contact" className="mt-9">
            {home.contact.cta}
          </ButtonLink>
        </div>
      </section>
    </>
  );
}
