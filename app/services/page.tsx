import { PracticeHeading } from "@/components/practice-heading";
import Link from "next/link";
import type { Metadata } from "next";
import { ExpertiseShowcase } from "@/components/home/expertise-showcase";
import { getSite } from "@/lib/i18n-server";

export async function generateMetadata(): Promise<Metadata> {
  const { collections } = await getSite();
  return { title: collections.services.title, description: collections.services.description, alternates: { canonical: "/services" } };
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
