import type { Metadata } from "next";
import { metaDescription } from "@/lib/seo";
import { notFound } from "next/navigation";
import { EntryDetail } from "@/components/collection/entry-detail";
import { collections as enCollections, hasDetailPage } from "@/content/site";
import { getSite, localeAlternates } from "@/lib/i18n-server";


export const dynamicParams = false;

export function generateStaticParams() {
  return enCollections.insights.entries.filter(hasDetailPage).map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { collections, collectionLabels } = await getSite();
  const collection = collections.insights;
  // Only insights with article text get a page; the rest are listed on /insights only.
  const published = collection.entries.filter(hasDetailPage);
  const entry = published.find((e) => e.slug === slug);
  if (!entry) return {};
  return {
    title: entry.title,
    description: metaDescription(entry.description, (await getSite()).brand.positioning),
    alternates: await localeAlternates(`/insights/${slug}`),
  };
}

export default async function InsightDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { collections, collectionLabels } = await getSite();
  const collection = collections.insights;
  // Only insights with article text get a page; the rest are listed on /insights only.
  const published = collection.entries.filter(hasDetailPage);
  const entry = published.find((e) => e.slug === slug);
  if (!entry) notFound();

  return (
    <EntryDetail
      basePath="insights"
      collectionTitle={collection.title}
      entry={entry}
      otherEntries={published.filter((e) => e.slug !== slug)}
      otherTitle={collectionLabels.otherInsightsTitle}
      allLabel={collectionLabels.allInsights}
    />
  );
}
