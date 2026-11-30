import type { Metadata } from "next";
import { metaDescription, openGraphFor } from "@/lib/seo";
import { CollectionTabsPage } from "@/components/collection/collection-tabs-page";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { collections, primaryNav, brand } = await getSite();
  const navLabel = primaryNav.find((n) => n.href === "/services")?.label ?? collections.services.title;
  return { title: `${navLabel}: Oracle Fusion HCM`, description: metaDescription(collections.services.description, brand.positioning), alternates: await localeAlternates("/services"), openGraph: openGraphFor(await getSite(), await getLocale(), "/services") };
}

export default function ServicesPage() {
  return <CollectionTabsPage base="services" />;
}
