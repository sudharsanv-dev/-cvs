import Link from "@/components/localized-link";
import { PageIntro } from "@/components/page-intro";
import { entryMorphName } from "./morph-name";
import { BadgeLabel, ButtonLink, Eyebrow } from "@/components/ui";
import type { Entry } from "@/content/site";
import { getLocale, getSite } from "@/lib/i18n-server";
import { headers } from "next/headers";
import { entryJsonLd, jsonLdString } from "@/lib/seo";
import { contactHref } from "@/lib/contact-link";
import { Reveal } from "@/components/motion/reveal";
import { TiltScope } from "@/components/home/tilt-scope";

interface EntryDetailProps {
  basePath: string;
  collectionTitle: string;
  entry: Entry;
  otherEntries: Entry[];
  otherTitle: string;
  allLabel: string;
  /** Optional badge under the intro, e.g. "Illustrative" for case studies. */
  badge?: string;
  /** Optional note under the badge, e.g. the illustrative disclaimer. */
  note?: string;
}

/** Detail page for a collection entry (v3 glass layout). */
export async function EntryDetail({
  basePath,
  collectionTitle,
  entry,
  otherEntries,
  otherTitle,
  allLabel,
  badge,
  note,
}: EntryDetailProps) {
  const { brand, collectionLabels, primaryNav } = await getSite();
  const locale = await getLocale();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  // Carry this page (and, for services, the service itself) into the contact form.
  const contact = contactHref({
    service: basePath === "services" ? entry.slug : undefined,
    from: `/${basePath}/${entry.slug}`,
  });
  return (
    <TiltScope className="sig-page">
      <script
        type="application/ld+json"
        nonce={nonce}
        // Built from static content only; jsonLdString escapes "<".
        dangerouslySetInnerHTML={{ __html: jsonLdString(entryJsonLd(basePath, primaryNav.find((item) => item.href === `/${basePath}`)?.label ?? collectionTitle, entry, brand.name, locale)) }}
      />
      <PageIntro
        eyebrow={entry.label ?? collectionTitle}
        title={entry.title}
        lead={entry.description}
        morphName={entryMorphName(basePath, entry.slug)}
      >
        {(badge || note) && (
          <div className="mb-6">
            {badge && <BadgeLabel>{badge}</BadgeLabel>}
            {note && <p className="text-sm text-ink-3">{note}</p>}
          </div>
        )}
        <Link
          href={`/${basePath}`}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-link transition-colors hover:text-ink"
        >
          <span aria-hidden="true" className="inline-block rtl:-scale-x-100">&larr;</span> {allLabel}
        </Link>
      </PageIntro>

      <article className="site-container pb-[clamp(3.5rem,6vw,5.75rem)] pt-6">
        <div className="grid gap-5 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-7 xl:col-span-8">
            {/* Body text */}
            <Reveal>
              <div className="glass squircle space-y-6 rounded-card p-5 sm:p-7">
                {entry.sections.map((section, i) => (
                  <section key={section.title ?? i} className="space-y-3">
                    {section.title && <h2 className="text-xl font-bold md:text-2xl text-ink">{section.title}</h2>}
                    <p className="text-measure text-base md:text-lg leading-relaxed text-ink-2">{section.text}</p>
                  </section>
                ))}
              </div>
            </Reveal>

            {/* Key capabilities (services) with staggered list & popping highlight chip */}
            {entry.capabilities && entry.capabilities.length > 0 && (
              <Reveal stagger={0.05}>
                <section aria-labelledby="capabilities-title" className="glass squircle rounded-card p-5 sm:p-7">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <h2 id="capabilities-title" className="text-xl font-semibold md:text-2xl text-ink">
                      {collectionLabels.capabilitiesTitle}
                    </h2>
                    {entry.highlight && (
                      <p className="inline-flex items-center gap-2 rounded-full border border-hairline bg-chrome/60 px-3 py-1 text-xs font-semibold text-ink transition-transform hover:scale-105">
                        <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-line" />
                        {entry.highlight}
                      </p>
                    )}
                  </div>
                  <ul className="mt-6 grid gap-3 sm:grid-cols-2">
                    {entry.capabilities.map((capability) => (
                      <li key={capability} data-reveal-item className="flex items-start gap-3 text-ink">
                        <svg
                          aria-hidden="true"
                          viewBox="0 0 20 20"
                          className="mt-1 size-4 shrink-0 text-accent-line"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <path d="M4 10.5l3.5 3.5L16 6" />
                        </svg>
                        {capability}
                      </li>
                    ))}
                  </ul>
                  <ButtonLink href={contact} className="mt-8">
                    {collectionLabels.consultCta}
                  </ButtonLink>
                </section>
              </Reveal>
            )}

            {/* Contextual inquiry block (plan §8.1) */}
            {!entry.capabilities && (
              <Reveal>
                <div className="glass squircle sig-hover-card relative overflow-clip rounded-card p-5 sm:p-7">
                  <span aria-hidden="true" className="sig-card-shine" />
                  <Eyebrow className="mb-3">{collectionLabels.inquiry.eyebrow}</Eyebrow>
                  <h2 className="text-lg font-bold md:text-xl text-ink">{collectionLabels.inquiry.title}</h2>
                  <p className="text-measure mt-2 text-base text-ink-2">{collectionLabels.inquiry.text}</p>
                  <ButtonLink href={contact} className="mt-5">
                    {collectionLabels.inquiry.cta}
                  </ButtonLink>
                </div>
              </Reveal>
            )}
          </div>

          {/* Related entries */}
          {otherEntries.length > 0 && (
            <aside aria-labelledby="other-entries-title" className="lg:col-span-5 xl:col-span-4">
              <Reveal>
                <div className="glass squircle sig-hover-card relative overflow-clip rounded-card p-5 sm:p-6">
                  <span aria-hidden="true" className="sig-card-shine" />
                  <h2 id="other-entries-title" className="text-lg font-semibold text-ink">
                    {otherTitle}
                  </h2>
                  <ul className="mt-5 divide-y divide-hairline">
                    {otherEntries.map((other) => (
                      <li key={other.slug} className="py-4 first:pt-0 last:pb-0">
                        <Link href={`/${basePath}/${other.slug}`} className="group block">
                          <h3 className="text-base font-semibold tracking-tight text-ink transition-colors group-hover:text-link">
                            {other.shortTitle ?? other.title}
                          </h3>
                          <p className="mt-1 text-sm text-ink-2">{other.description}</p>
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <div className="mt-6 border-t border-hairline pt-4">
                    <Link
                      href={`/${basePath}`}
                      className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-link transition-colors hover:text-ink"
                    >
                      {allLabel} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">&rarr;</span>
                    </Link>
                  </div>
                </div>
              </Reveal>
            </aside>
          )}
        </div>
      </article>
    </TiltScope>
  );
}

export default EntryDetail;
