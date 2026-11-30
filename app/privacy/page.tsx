import type { Metadata } from "next";
import { metaDescription, openGraphFor } from "@/lib/seo";
import { LegalPage } from "@/components/legal-page";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getSite()).legalPages.privacy;
  return { title: page.title, description: metaDescription(page.description, (await getSite()).brand.positioning), alternates: await localeAlternates("/privacy"), openGraph: openGraphFor(await getSite(), await getLocale(), "/privacy") };
}

export default async function PrivacyPage() {
  const page = (await getSite()).legalPages.privacy;
  return <LegalPage page={page} />;
}
