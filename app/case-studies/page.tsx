import type { Metadata } from "next";
import { metaDescription } from "@/lib/seo";
import { PracticeHeading } from "@/components/practice-heading";
import { PracticeCollection } from "@/components/practice-collection";
import { hasDetailPage } from "@/content/site";
import { getSite, getLocale, localeAlternates } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const collection = (await getSite()).collections["case-studies"];
  return { title: collection.title, description: metaDescription(collection.description, (await getSite()).brand.positioning), alternates: await localeAlternates("/case-studies") };
}

const topics: Record<string, [string, string, string]> = {
  "planning-a-global-hcm-rollout": ["Global rollout", "التطبيق العالمي", "why-enterprise-visual.jpg"],
  "reconciling-worker-records": ["Data migration", "ترحيل البيانات", "insight-migration.jpg"],
};
export default async function CaseStudiesPage() {
  const { collections, collectionLabels } = await getSite();
  const ar = (await getLocale()) === "ar";
  const collection = collections["case-studies"];
  const rows = collection.entries.map(entry => {
    const topic = topics[entry.slug];
    return { slug: entry.slug, title: entry.title, description: entry.description,
      tag: topic?.[ar ? 1 : 0] ?? collection.title, image: "/images/" + (topic?.[2] ?? "architecture.webp"),
      href: hasDetailPage(entry) ? `/case-studies/${entry.slug}` : undefined };
  });
  const entries = rows;
  return <div className="site-container practice-page">
    <PracticeHeading page="case-studies" lead={collection.description} />
    <PracticeCollection base="case-studies" entries={entries} all={collectionLabels.allCaseStudies} featured={collectionLabels.illustrativeBadge} action={collectionLabels.exploreAction} />
    <p className="mt-5 max-w-prose text-sm text-ink-3">{collectionLabels.illustrativeNote}</p>
  </div>;
}
