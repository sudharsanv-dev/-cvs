import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { CollectionTabsPage } from "@/components/collection/collection-tabs-page";
import { collections as enCollections } from "@/content/site";
import { getSite, localeAlternates } from "@/lib/i18n-server";

export const dynamicParams = false;

export function generateStaticParams() {
  return enCollections.services.entries.map((entry) => ({ slug: entry.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const entry = (await getSite()).collections.services.entries.find((e) => e.slug === slug);
  if (!entry) return {};
  return { title: entry.title, description: entry.description, alternates: await localeAlternates(`/services/${slug}`) };
}

/** A service deep link: the Expertise page with this tab pre-selected (self-canonical). */
export default async function ServiceTabPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!enCollections.services.entries.some((e) => e.slug === slug)) notFound();
  return <CollectionTabsPage base="services" slug={slug} />;
}
