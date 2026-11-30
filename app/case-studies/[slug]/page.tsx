import type { Metadata } from "next";
import { metaDescription, openGraphFor } from "@/lib/seo";
import { notFound } from "next/navigation";
import { EntryDetail } from "@/components/collection/entry-detail";
import { collections as enCollections } from "@/content/site";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";

// No `dynamicParams = false`: unknown slugs reach the page, whose notFound() renders the localized
// app/not-found.tsx inside the root layout (lang, header, title) with HTTP 404. With it, Next served
// an empty error shell (audit R-24 / SEO-F03). Known slugs are still listed by generateStaticParams.

export function generateStaticParams() {
  return enCollections["case-studies"].entries.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const site = await getSite();
  const entry = site.collections["case-studies"].entries.find((e) => e.slug === slug);
  if (!entry) return { title: site.ui.notFound.title };
  const path = `/case-studies/${slug}`;
  return {
    title: entry.title,
    description: metaDescription(entry.description, site.brand.positioning),
    alternates: await localeAlternates(path),
    openGraph: openGraphFor(site, await getLocale(), path, {}), // case studies carry no publication date yet
  };
}

export default async function CaseStudyDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { collections, collectionLabels } = await getSite();
  const collection = collections["case-studies"];
  const entry = collection.entries.find((e) => e.slug === slug);
  if (!entry) notFound();

  return (
    <EntryDetail
      basePath="case-studies"
      collectionTitle={collection.title}
      entry={entry}
      otherEntries={collection.entries.filter((e) => e.slug !== slug)}
      otherTitle={collectionLabels.otherCaseStudiesTitle}
      allLabel={collectionLabels.allCaseStudies}
      badge={collectionLabels.illustrativeBadge}
      note={collectionLabels.illustrativeNote}
    />
  );
}
