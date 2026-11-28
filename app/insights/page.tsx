import type { Metadata } from "next";
import Link from "@/components/localized-link";
import { metaDescription } from "@/lib/seo";
import { PracticeHeading } from "@/components/practice-heading";
import { PracticeCollection } from "@/components/practice-collection";
import { hasDetailPage } from "@/content/site";
import { getSite, getLocale, localeAlternates } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const collection = (await getSite()).collections["insights"];
  return { title: collection.title, description: metaDescription(collection.description, (await getSite()).brand.positioning), alternates: await localeAlternates("/insights") };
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
    <section className="sig-glass-card mt-12 flex flex-col items-start justify-between gap-4 p-6 sm:flex-row sm:items-center">
      <div>
        <h2 className="text-xl font-semibold text-[#EAF2FF]">{collections["case-studies"].title}</h2>
        <p className="mt-1 text-sm text-[rgb(234_242_255/0.78)]">{collections["case-studies"].description}</p>
      </div>
      <Link href="/case-studies" className="practice-action shrink-0">
        <span>{collectionLabels.allCaseStudies}</span>
        <span aria-hidden="true" className="rtl:-scale-x-100">→</span>
      </Link>
    </section>
  </div>;
}
