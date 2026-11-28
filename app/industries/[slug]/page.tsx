import type { Metadata } from "next";
import { metaDescription } from "@/lib/seo";
import { notFound } from "next/navigation";
import { EntryDetail } from "@/components/collection/entry-detail";
import { collections as enCollections } from "@/content/site";
import { getSite, localeAlternates } from "@/lib/i18n-server";

export const dynamicParams = false;

export function generateStaticParams() {
  return enCollections.industries.entries.map((entry) => ({
    slug: entry.slug,
  }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { collections, collectionLabels } = await getSite();
  const entry = collections.industries.entries.find((e) => e.slug === slug);
  if (!entry) return {};

  return {
    title: entry.title,
    description: metaDescription(entry.description, (await getSite()).brand.positioning),
    alternates: await localeAlternates(`/industries/${slug}`),
  };
}

export default async function IndustryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const { collections, collectionLabels } = await getSite();
  const entry = collections.industries.entries.find((e) => e.slug === slug);

  if (!entry) {
    notFound();
  }

  const otherEntries = collections.industries.entries.filter((e) => e.slug !== slug);

  return (
    <EntryDetail
      basePath="industries"
      collectionTitle={collections.industries.title}
      entry={entry}
      otherEntries={otherEntries}
      otherTitle={collectionLabels.otherIndustriesTitle}
      allLabel={collectionLabels.allIndustries}
    />
  );
}
