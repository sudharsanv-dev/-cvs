import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { metaDescription } from "@/lib/seo";
import { CollectionTabsPage } from "@/components/collection/collection-tabs-page";
import { industrySlugs, industryTabs } from "@/lib/industries";
import { getSite, localeAlternates } from "@/lib/i18n-server";

export const dynamicParams = false;

export function generateStaticParams() {
  return industrySlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const site = await getSite();
  const tab = industryTabs(site).find((t) => t.slug === slug);
  if (!tab) return {};
  return { title: tab.title, description: metaDescription(tab.description, site.brand.positioning), alternates: await localeAlternates(`/industries/${slug}`) };
}

/** An industry deep link: the Industries page with this tab pre-selected (self-canonical). */
export default async function IndustryTabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!industrySlugs.includes(slug)) notFound();
  return <CollectionTabsPage base="industries" slug={slug} />;
}
