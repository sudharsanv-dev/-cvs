import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { EntryDetail } from "@/components/collection/entry-detail";
import { collections as enCollections } from "@/content/site";
import { getSite } from "@/lib/i18n-server";


export const dynamicParams = false;

export function generateStaticParams() {
  return enCollections["case-studies"].entries.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const { collections, collectionLabels } = await getSite();
  const collection = collections["case-studies"];
  const entry = collection.entries.find((e) => e.slug === slug);
  if (!entry) return {};
  return {
    title: entry.title,
    description: entry.description,
    alternates: { canonical: `/case-studies/${slug}` },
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
