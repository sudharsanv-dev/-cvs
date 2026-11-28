import type { Metadata } from "next";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";
import { Discovery } from "@/components/contact/discovery";
import { SkylineHero } from "@/components/home/skyline-hero";
import "./homepage.css";
import { ServiceCardsGrid } from "@/components/home/ServiceCardsGrid";
import { TrustStrip } from "@/components/home/TrustStrip";
import { CredibilityRow } from "@/components/home/CredibilityRow";
import { RecordJourney } from "@/components/home/record-journey";
import { GlobalDelivery } from "@/components/home/global-delivery";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: await localeAlternates("/") };
}

export default async function HomePage() {
  const { home } = await getSite();
  const locale = await getLocale();

  return (
    <div className="reference-home">
      <SkylineHero hero={home.hero} arabic={locale === "ar"} />
      <ServiceCardsGrid data={home.serviceCards} />
      <TrustStrip data={home.trustStrip} />
      <CredibilityRow data={home.credibility} />
      <RecordJourney />
      <GlobalDelivery data={home.globalDelivery} />
      <Discovery home from="/" />
    </div>
  );
}
