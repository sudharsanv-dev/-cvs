import { PracticeHeading } from "@/components/practice-heading";
import Link from "@/components/localized-link";
import type { Metadata } from "next";
import { metaDescription } from "@/lib/seo";
import { ExpertiseShowcase } from "@/components/home/expertise-showcase";
import { getSite, localeAlternates } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { collections, primaryNav, brand } = await getSite();
  const navLabel = primaryNav.find((n) => n.href === "/services")?.label ?? collections.services.title;
  return { title: `${navLabel}: Oracle Fusion HCM`, description: metaDescription(collections.services.description, brand.positioning), alternates: await localeAlternates("/services") };
}

export default async function ServicesPage() {
  const { collections, home } = await getSite();
  const services = collections.services.entries;
  return (
    <div className="site-container practice-page">
      <PracticeHeading page="services" lead={home.expertise.intro} />
      <ExpertiseShowcase
        title={home.expertise.title}
        cta={home.expertise.cta}
        areas={services.map((service) => ({
          id: service.slug,
          title: service.shortTitle ?? service.title,
          text: service.description,
          items: service.capabilities.slice(0, 4),
        }))}
      />
      <noscript>
        <nav aria-label={collections.services.title} className="site-container pb-12">
          <ul className="grid gap-3 sm:grid-cols-2">
            {services.map((service) => (
              <li key={service.slug}><Link className="link-inline" href={`/services/${service.slug}`}>{service.title}</Link></li>
            ))}
          </ul>
        </nav>
      </noscript>
    </div>
  );
}
