import { PageIntro } from "@/components/page-intro";
import { BadgeLabel, ButtonLink } from "@/components/ui";
import type { LegalPageContent } from "@/content/site";
import { getSite } from "@/lib/i18n-server";

/**
 * Text-first policy page (plan §8.1: fast, short line lengths, clear route back).
 * Shows a visible "Draft for review" label until `approved` is true.
 */
export async function LegalPage({ page }: { page: LegalPageContent }) {
  const { legalLabels } = await getSite();
  return (
    <>
      <PageIntro eyebrow={legalLabels.eyebrow} title={page.title} lead={page.description}>
        {(!page.approved || page.version) && (
          <div className="space-y-3">
            {!page.approved && (
              <div>
                <BadgeLabel>{legalLabels.draftBadge}</BadgeLabel>
                <p className="text-measure text-sm text-ink-2">{legalLabels.draftNote}</p>
              </div>
            )}
            {page.version && (
              <p className="text-sm text-ink-2">
                {legalLabels.versionLabel}: <span className="font-semibold text-ink">{page.version}</span>
              </p>
            )}
          </div>
        )}
      </PageIntro>

      <div className="site-container pb-14 pt-8 md:pb-20">
        <div className="text-measure space-y-12">
          {page.sections.map((section, i) => (
            <section key={section.title} aria-labelledby={`sec-${i}`}>
              <h2 id={`sec-${i}`} className="text-2xl font-bold md:text-3xl">
                {section.title}
              </h2>
              <div className="mt-4 space-y-4 text-lg">
                {section.paragraphs.map((p) => (
                  <p key={p.slice(0, 32)}>{p}</p>
                ))}
              </div>
            </section>
          ))}

          {page.cta && (
            <div className="border-t border-hairline pt-8">
              <ButtonLink href={page.cta.href}>{page.cta.label}</ButtonLink>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
