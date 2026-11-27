import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";
import { getSite } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const page = (await getSite()).legalPages.accessibility;
  return { title: page.title, description: page.description, alternates: { canonical: "/accessibility" } };
}

export default async function AccessibilityPage() {
  const page = (await getSite()).legalPages.accessibility;
  return <LegalPage page={page} />;
}
