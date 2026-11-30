import type { Metadata } from "next";
import { metaDescription, openGraphFor } from "@/lib/seo";
import { notFound } from "next/navigation";
import { EntryDetail } from "@/components/collection/entry-detail";
import { collections as enCollections, hasDetailPage } from "@/content/site";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";

// No `dynamicParams = false`: unknown slugs reach the page, whose notFound() renders the localized
// app/not-found.tsx inside the root layout (lang, header, title) with HTTP 404. With it, Next served
// an empty error shell (audit R-24 / SEO-F03). Known slugs are still listed by generateStaticParams.

export function generateStaticParams() {
  return enCollections.insights.entries.filter(hasDetailPage).map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const site = await getSite();
  // Only insights with article text get a page; the rest are listed on /insights only.
  const entry = site.collections.insights.entries.filter(hasDetailPage).find((e) => e.slug === slug);
  if (!entry) return { title: site.ui.notFound.title };
  const path = `/insights/${slug}`;
  return {
    title: entry.title,
    description: metaDescription(entry.description, site.brand.positioning),
    alternates: await localeAlternates(path),
    openGraph: openGraphFor(site, await getLocale(), path, { publishedTime: entry.date }),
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
