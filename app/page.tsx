import type { Metadata } from "next";
import { getLocale, getSite, localeAlternates } from "@/lib/i18n-server";
import { openGraphFor } from "@/lib/seo";
import { Discovery } from "@/components/contact/discovery";
import { SkylineHero } from "@/components/home/skyline-hero";
import "./homepage.css";
// Below-the-hero section refinements; loaded after homepage.css so it can adjust those rules
// without touching the hero styles.
import "./home-sections.css";
import { ServiceCardsGrid } from "@/components/home/ServiceCardsGrid";
import { TrustStrip } from "@/components/home/TrustStrip";
import { RecordJourney } from "@/components/home/record-journey";
import { GlobalDelivery } from "@/components/home/global-delivery";
import { TiltScope } from "@/components/home/tilt-scope";
import { HomeReveal } from "@/components/home/home-reveal";

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const locale = await getLocale();
  return {
    // English keeps the layout's default title; Arabic gets its own (audit SEO-F04).
    ...(locale === "ar" ? { title: { absolute: `${site.home.hero.title} | ${site.brand.name}` } } : {}),
    alternates: await localeAlternates("/"),
    openGraph: openGraphFor(site, locale, "/"),
  };
}

export default async function HomePage() {
  const { home } = await getSite();

  return (
    <TiltScope className="reference-home">
      <SkylineHero hero={home.hero} />
      <ServiceCardsGrid data={home.serviceCards} />
      <TrustStrip data={home.trustStrip} />
      <RecordJourney />
      <GlobalDelivery data={home.globalDelivery} />
      <Discovery home from="/" />
      {/* Below-the-hero scroll reveal (renders nothing; the hero is excluded). */}
      <HomeReveal />
    </TiltScope>
  );
}
