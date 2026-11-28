import { home as englishHome } from "@/content/site";
import { metaDescription } from "@/lib/seo";
import type { Metadata } from "next";
import { CollectionIndex } from "@/components/collection/collection-index";
import { PracticeHeading } from "@/components/practice-heading";
import { Industries3D } from "@/components/home/industries-3d";
import { getSite, localeAlternates } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { collections } = await getSite();
  return { title: collections.industries.title, description: metaDescription(collections.industries.description, (await getSite()).brand.positioning), alternates: await localeAlternates("/industries") };
}

export default async function IndustriesPage() {
  const { collections, home, contactCta } = await getSite();
  const { industries } = home;

  return (
    <>
      <div className="site-container practice-top"><PracticeHeading page="industries" lead={industries.intro} /></div>
      <Industries3D
        title={collections.industries.title}
        names={industries.names}
        sectorKeys={englishHome.industries.names}
        descriptions={industries.descriptions}
        serviceLinks={collections.services.entries.map(s => ({slug:s.slug, label:s.shortTitle ?? s.title}))}
        contactLabel={contactCta.label}
      />
      <CollectionIndex
        basePath="industries"
        collection={collections.industries}
        hideIntro={true}
      />
    </>
  );
}
