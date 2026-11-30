import type { Metadata } from "next";
import { metaDescription, openGraphFor } from "@/lib/seo";
import { CollectionTabsPage } from "@/components/collection/collection-tabs-page";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { collections, brand } = await getSite();
  return { title: collections.industries.title, description: metaDescription(collections.industries.description, brand.positioning), alternates: await localeAlternates("/industries"), openGraph: openGraphFor(await getSite(), await getLocale(), "/industries") };
}

export default function IndustriesPage() {
  return <CollectionTabsPage base="industries" />;
}
