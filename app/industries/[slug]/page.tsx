import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { metaDescription, openGraphFor } from "@/lib/seo";
import { CollectionTabsPage } from "@/components/collection/collection-tabs-page";
import { industrySlugs, industryTabs } from "@/lib/industries";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";

// No `dynamicParams = false`: unknown slugs reach the page, whose notFound() renders the localized
// app/not-found.tsx inside the root layout (lang, header, title) with HTTP 404. With it, Next served
// an empty error shell (audit R-24 / SEO-F03). Known slugs are still listed by generateStaticParams.

export function generateStaticParams() {
  return industrySlugs.map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const site = await getSite();
  const tab = industryTabs(site).find((t) => t.slug === slug);
  if (!tab) return { title: site.ui.notFound.title };
  const path = `/industries/${slug}`;
  return { title: tab.title, description: metaDescription(tab.description, site.brand.positioning), alternates: await localeAlternates(path), openGraph: openGraphFor(site, await getLocale(), path) };
}

/** An industry deep link: the Industries page with this tab pre-selected (self-canonical). */
export default async function IndustryTabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!industrySlugs.includes(slug)) notFound();
  return <CollectionTabsPage base="industries" slug={slug} />;
}
