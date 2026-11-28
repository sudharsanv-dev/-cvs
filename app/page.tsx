import type { Metadata } from "next";
import { getSite, localeAlternates } from "@/lib/i18n-server";
import { Discovery } from "@/components/contact/discovery";
import { SkylineHero } from "@/components/home/skyline-hero";
import "./homepage.css";
import { ServiceCardsGrid } from "@/components/home/ServiceCardsGrid";
import { TrustStrip } from "@/components/home/TrustStrip";
import { CredibilityRow } from "@/components/home/CredibilityRow";
import { RecordJourney } from "@/components/home/record-journey";
import { GlobalDelivery } from "@/components/home/global-delivery";
import { TiltScope } from "@/components/home/tilt-scope";

export async function generateMetadata(): Promise<Metadata> {
  return { alternates: await localeAlternates("/") };
}

export default async function HomePage() {
  const { home } = await getSite();

  return (
    <TiltScope className="reference-home">
      <SkylineHero hero={home.hero} />
      <ServiceCardsGrid data={home.serviceCards} />
      <TrustStrip data={home.trustStrip} />
      <CredibilityRow data={home.credibility} />
      <RecordJourney />
      <GlobalDelivery data={home.globalDelivery} />
      <Discovery home from="/" />
    </TiltScope>
  );
}
