import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionTabsPage } from "@/components/collection/collection-tabs-page";
import { collections as enCollections } from "@/content/site";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";
import { openGraphFor } from "@/lib/seo";

// No `dynamicParams = false`: unknown slugs reach the page, whose notFound() renders the localized
// app/not-found.tsx inside the root layout (lang, header, title) with HTTP 404. With it, Next served
// an empty error shell (audit R-24 / SEO-F03). Known slugs are still listed by generateStaticParams.

export function generateStaticParams() {
  return enCollections.services.entries.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const site = await getSite();
  const entry = site.collections.services.entries.find((e) => e.slug === slug);
  if (!entry) return { title: site.ui.notFound.title };
  const path = `/services/${slug}`;
  return { title: entry.title, description: entry.description, alternates: await localeAlternates(path), openGraph: openGraphFor(site, await getLocale(), path) };
}

/** A service deep link: the Expertise page with this tab pre-selected (self-canonical). */
export default async function ServiceTabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!enCollections.services.entries.some((e) => e.slug === slug)) notFound();
  return <CollectionTabsPage base="services" slug={slug} />;
}
