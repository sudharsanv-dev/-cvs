import type { Metadata } from "next";
import { metaDescription, openGraphFor } from "@/lib/seo";
import { LegalPage } from "@/components/legal-page";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getSite()).legalPages.accessibility;
  return { title: page.title, description: metaDescription(page.description, (await getSite()).brand.positioning), alternates: await localeAlternates("/accessibility"), openGraph: openGraphFor(await getSite(), await getLocale(), "/accessibility") };
}

export default async function AccessibilityPage() {
  const page = (await getSite()).legalPages.accessibility;
  return <LegalPage page={page} />;
}
