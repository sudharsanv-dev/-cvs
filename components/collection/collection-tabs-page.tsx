import { headers } from "next/headers";
import { getLocale, getSite } from "@/lib/i18n-server";
import { PracticeHeading } from "@/components/practice-heading";
import { TiltScope } from "@/components/home/tilt-scope";
import { contactHref } from "@/lib/contact-link";
import { industryTabs } from "@/lib/industries";
import { entryJsonLd, jsonLdString } from "@/lib/seo";
import type { IndustryArtId } from "./industry-art";
import { TabbedCollection, type TabItem } from "./tabbed-collection";

const SERVICE_BANNERS: Record<string, { avif?: string; webp: string }> = {
  "core-hr": { avif: "/images/explore/core-hr.avif", webp: "/images/explore/core-hr.webp" },
  payroll: { avif: "/images/explore/payroll.avif", webp: "/images/explore/payroll.webp" },
  "time-and-absence": { avif: "/images/home-lifecycle/time.avif", webp: "/images/home-lifecycle/time.webp" },
  talent: { avif: "/images/explore/talent.avif", webp: "/images/explore/talent.webp" },
  redwood: { avif: "/images/explore/core-hr.avif", webp: "/images/explore/core-hr.webp" },
  integrations: { avif: "/images/explore/reporting.avif", webp: "/images/explore/reporting.webp" },
};

const INDUSTRY_BANNERS_BY_SLUG: Record<string, { avif?: string; webp: string }> = {
  manufacturing: { avif: "/images/industries/manufacturing.avif", webp: "/images/industries/manufacturing.webp" },
  "financial-services": { avif: "/images/home-cards/payroll.avif", webp: "/images/home-cards/payroll.webp" },
  "retail-and-distribution": { avif: "/images/industries/retail-and-distribution.avif", webp: "/images/industries/retail-and-distribution.webp" },
  pharmacy: { avif: "/images/industries/pharmacy.avif", webp: "/images/industries/pharmacy.webp" },
  "oil-and-gas": { webp: "/images/case-studies/energy.webp" },
  logistics: { webp: "/images/case-studies/logistics.webp" },
  health: { avif: "/images/industries/health.avif", webp: "/images/industries/health.webp" },
};

const INDUSTRY_ART_BY_SLUG: Record<string, IndustryArtId> = {
  "real-estate": "real-estate",
  automotive: "automotive",
  drilling: "drilling",
  construction: "construction",
  science: "science",
};

const INDUSTRY_DETAIL_ART_BY_SLUG: Record<string, IndustryArtId> = {
  manufacturing: "manufacturing-detail",
  "real-estate": "real-estate",
  automotive: "automotive",
  drilling: "drilling",
  construction: "construction",
  science: "science",
};

const INDUSTRY_BANNER_POOL: readonly { avif?: string; webp: string }[] = [
  { avif: "/images/industries/manufacturing.avif", webp: "/images/industries/manufacturing.webp" },
  { avif: "/images/home-cards/payroll.avif", webp: "/images/home-cards/payroll.webp" },
  { avif: "/images/industries/retail-and-distribution.avif", webp: "/images/industries/retail-and-distribution.webp" },
  { webp: "/images/case-studies/skyline.webp" },
  { avif: "/images/industries/pharmacy.avif", webp: "/images/industries/pharmacy.webp" },
  { webp: "/images/case-studies/energy.webp" },
];

/** Expertise (/services) and Industries (/industries) as one page each with in-page tabs. */
export async function CollectionTabsPage({ base, slug }: { base: "services" | "industries"; slug?: string }) {
  const locale = await getLocale();
  const site = await getSite();
  const { collections, collectionLabels, home, primaryNav, brand } = site;
  const services = collections.services.entries;
  const navLabel = (href: string) => primaryNav.find((n) => n.href === href)?.label ?? href;

  const items: TabItem[] = base === "services"
    ? services.map((e) => ({
        slug: e.slug, title: e.title, tabLabel: e.shortTitle, label: e.label, description: e.description, sections: e.sections,
        capabilities: e.capabilities, highlight: e.highlight,
        banner: SERVICE_BANNERS[e.slug],
        cta: { href: contactHref({ service: e.slug, from: `/services/${e.slug}` }), label: collectionLabels.consultCta },
      }))
      : industryTabs(site).map((e, i) => ({
        ...e,
        artId: INDUSTRY_ART_BY_SLUG[e.slug],
        detailArtId: INDUSTRY_DETAIL_ART_BY_SLUG[e.slug],
        banner: INDUSTRY_ART_BY_SLUG[e.slug]
          ? undefined
          : (INDUSTRY_BANNERS_BY_SLUG[e.slug] ?? INDUSTRY_BANNER_POOL[i % INDUSTRY_BANNER_POOL.length]),
        // Project enquiry: same label as the Expertise panels (navigation audit, fix B).
        cta: { href: contactHref({ from: `/industries/${e.slug}` }), label: collectionLabels.consultCta },
        links: services.map((s) => ({ href: `/services/${s.slug}`, label: s.shortTitle ?? s.title })),
      }));

  const initial = Math.max(0, slug ? items.findIndex((i) => i.slug === slug) : 0);
  // Structured data for a deep-linked service or detailed industry (sector tabs have no Entry).
  const entry = slug ? (collections[base].entries as readonly (typeof collections.services.entries[number] | typeof collections.industries.entries[number])[]).find((e) => e.slug === slug) : undefined;
  const nonce = entry ? (await headers()).get("x-nonce") ?? undefined : undefined;

  return (
    <TiltScope className="sig-page tab-page">
      {entry && (
        <script
          type="application/ld+json"
          nonce={nonce}
          // Built from static content only; jsonLdString escapes "<".
          dangerouslySetInnerHTML={{ __html: jsonLdString(entryJsonLd(base, navLabel(`/${base}`), entry, brand.name, locale)) }}
        />
      )}
      <div className="site-container practice-top">
        <PracticeHeading page={base} display={Boolean(slug)} lead={base === "services" ? home.expertise.intro : home.industries.intro} />
        <TabbedCollection
          base={base}
          items={items}
          initial={initial}
          listLabel={navLabel(`/${base}`)}
          linksLabel={base === "industries" ? navLabel("/services") : undefined}
          titleAsH1={Boolean(slug)}
          arabic={locale === "ar"}
        />
      </div>
    </TiltScope>
  );
}
