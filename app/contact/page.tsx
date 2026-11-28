import type { Metadata } from "next";
import { metaDescription } from "@/lib/seo";
import { Discovery } from "@/components/contact/discovery";
import { getSite, localeAlternates } from "@/lib/i18n-server";
import { readContactParams } from "@/lib/contact-link";

export async function generateMetadata(): Promise<Metadata> {
  const { contactPage } = await getSite();
  return { title: contactPage.title, description: metaDescription(contactPage.description, (await getSite()).brand.positioning), alternates: await localeAlternates("/contact") };
}

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { collections } = await getSite();
  const { service, from } = readContactParams(await searchParams, collections.services.entries.map(s => s.slug));
  return <Discovery service={service} from={from} />;
}
