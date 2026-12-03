import { headers } from "next/headers";
import { getLocale, getSite } from "@/lib/i18n-server";
import { PracticeHeading } from "@/components/practice-heading";
import { TiltScope } from "@/components/home/tilt-scope";
import { contactHref } from "@/lib/contact-link";
import { industryTabs } from "@/lib/industries";
import { entryJsonLd, jsonLdString } from "@/lib/seo";
import { TabbedCollection, type TabItem } from "./tabbed-collection";

/** Expertise (/services) and Industries (/industries) as one page each with in-page tabs. */
export async function CollectionTabsPage({ base, slug }: { base: "services" | "industries"; slug?: string }) {
  const site = await getSite();
  const { collections, collectionLabels, home, primaryNav, brand } = site;
  const services = collections.services.entries;
  const navLabel = (href: string) => primaryNav.find((n) => n.href === href)?.label ?? href;

  const items: TabItem[] = base === "services"
    ? services.map((e) => ({
        slug: e.slug, title: e.title, tabLabel: e.shortTitle, label: e.label, description: e.description, sections: e.sections,
        capabilities: e.capabilities, highlight: e.highlight,
        cta: { href: contactHref({ service: e.slug, from: `/services/${e.slug}` }), label: collectionLabels.consultCta },
      }))
    : industryTabs(site).map((e) => ({
        ...e,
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
          dangerouslySetInnerHTML={{ __html: jsonLdString(entryJsonLd(base, navLabel(`/${base}`), entry, brand.name, await getLocale())) }}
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
        />
      </div>
    </TiltScope>
  );
}
