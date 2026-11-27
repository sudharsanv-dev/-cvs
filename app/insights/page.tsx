import type { Metadata } from "next";
import { PracticeHeading } from "@/components/practice-heading";
import { PracticeCollection } from "@/components/practice-collection";
import { hasDetailPage } from "@/content/site";
import { getSite, getLocale } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const collection = (await getSite()).collections["insights"];
  return { title: collection.title, description: collection.description, alternates: { canonical: "/insights" } };
}

const topics: Record<string, [string, string, string]> = {
  "modernizing-employee-journeys-with-redwood-ui": ["Redwood UI", "Redwood UI", "insight-redwood.jpg"],
  "migrating-legacy-hrms-to-oracle-fusion-hcm": ["Migration", "الترحيل", "insight-migration.jpg"],
  "maximizing-roi-with-oracle-fusion-hcm": ["Strategy", "الاستراتيجية", "insight-roi.jpg"],
};
export default async function InsightsPage() {
  const { collections, collectionLabels } = await getSite();
  const ar = (await getLocale()) === "ar";
  const collection = collections["insights"];
  const rows = collection.entries.map(entry => {
    const topic = topics[entry.slug];
    return { slug: entry.slug, title: entry.title, description: entry.description,
      tag: topic?.[ar ? 1 : 0] ?? collection.title, image: "/images/" + (topic?.[2] ?? "architecture.webp"),
      date: entry.dateLabel,href: hasDetailPage(entry) ? `/insights/${entry.slug}` : undefined };
  });
  const featured = rows.find(row => row.slug === "modernizing-employee-journeys-with-redwood-ui");
  const entries = featured ? [featured, ...rows.filter(row => row !== featured)] : rows;
  return <div className="site-container practice-page">
    <PracticeHeading page="insights" lead={collection.description} />
    <PracticeCollection base="insights" entries={entries} all={collectionLabels.allInsights} featured={ar ? "موجز مميز" : "Featured briefing"} action={collectionLabels.exploreAction} />
    
  </div>;
}
