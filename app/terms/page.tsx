import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getSite } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getSite()).legalPages.terms;
  return { title: page.title, description: page.description, alternates: { canonical: "/terms" } };
}

export default async function TermsPage() {
  const page = (await getSite()).legalPages.terms;
  return <LegalPage page={page} />;
}
