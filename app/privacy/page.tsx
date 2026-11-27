import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getSite } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getSite()).legalPages.privacy;
  return { title: page.title, description: page.description, alternates: { canonical: "/privacy" } };
}

export default async function PrivacyPage() {
  const page = (await getSite()).legalPages.privacy;
  return <LegalPage page={page} />;
}
