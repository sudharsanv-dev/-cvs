import type { Metadata } from "next";
import { metaDescription, openGraphFor } from "@/lib/seo";
import { hasDetailPage } from "@/content/site";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";
import { TiltScope } from "@/components/home/tilt-scope";
import { CaseHero } from "@/components/case-studies/case-hero";
import { CaseExplorer, type CaseCard } from "@/components/case-studies/case-explorer";
import "./case-studies.css";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const collection = site.collections["case-studies"];
  return { title: collection.title, description: metaDescription(collection.description, site.brand.positioning), alternates: await localeAlternates("/case-studies"), openGraph: openGraphFor(await getSite(), await getLocale(), "/case-studies") };
}

export default async function CaseStudiesPage() {
  const { collections, collectionLabels, caseStudiesPage: page, home } = await getSite();
  const entries = collections["case-studies"].entries;
  const cards: CaseCard[] = page.studies.flatMap((s) => {
    const entry = entries.find((e) => e.slug === s.slug);
    if (!entry) return [];
    return [{
      ...s,
      title: entry.title,
      description: entry.description,
      href: hasDetailPage(entry) ? `/case-studies/${entry.slug}` : undefined,
      industryLabel: page.industries.find((o) => o.id === s.industry)?.label ?? s.industry,
    }];
  });

  return (
    <TiltScope className="sig-page cs-page">
      <svg className="cs-waves" aria-hidden="true" viewBox="0 0 1600 900" preserveAspectRatio="none" fill="none">
        <path d="M-50 640C260 520 520 760 860 620S1380 420 1680 520" />
        <path d="M-50 700C300 600 560 820 900 690S1400 500 1680 600" />
        <path d="M-50 260C200 120 420 320 640 210" />
      </svg>
      <CaseHero eyebrow={page.eyebrow} titleWhite={page.titleWhite} titleJoin={page.titleJoin} titleAccent={page.titleAccent}
        lead={page.lead} statsLabel={page.statsLabel} stats={home.trustStrip.stats} />
      <CaseExplorer cards={cards} filters={page.filters} industries={page.industries}
        labels={{ title: page.scenariosTitle, filters: page.filtersLabel, industry: page.industryLabel, view: page.viewCta, slides: page.slidesLabel,
          slide: page.slideLabel, empty: page.empty, reset: page.reset, badge: collectionLabels.illustrativeBadge, results: page.results }} />
      <p className="cs-note">{collectionLabels.illustrativeNote}</p>
    </TiltScope>
  );
}
