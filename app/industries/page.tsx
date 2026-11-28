import type { Metadata } from "next";
import { metaDescription } from "@/lib/seo";
import { CollectionTabsPage } from "@/components/collection/collection-tabs-page";
import { getSite, localeAlternates } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { collections, brand } = await getSite();
  return { title: collections.industries.title, description: metaDescription(collections.industries.description, brand.positioning), alternates: await localeAlternates("/industries") };
}

export default function IndustriesPage() {
  return <CollectionTabsPage base="industries" />;
}
