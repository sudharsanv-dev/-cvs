import type { Metadata } from "next";
import { metaDescription } from "@/lib/seo";
import { LegalPage } from "@/components/legal-page";
import { getSite, localeAlternates } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getSite()).legalPages.terms;
  return { title: page.title, description: metaDescription(page.description, (await getSite()).brand.positioning), alternates: await localeAlternates("/terms") };
}

export default async function TermsPage() {
  const page = (await getSite()).legalPages.terms;
  return <LegalPage page={page} />;
}
