import type { Metadata } from "next";
import { brand, collections, hasDetailPage, offices, type Entry } from "@/content/site";
import { LOCALES, localePath, type Locale } from "@/lib/i18n";
import { industrySlugs } from "@/lib/industries";

/**
 * Canonical site origin. Set SITE_URL in the deployment environment
 * (e.g. https://www.cloudvantagesolutions.com). Defaults to local dev, except
 * on an indexable (production) build, where a missing SITE_URL is an error:
 * otherwise every canonical, hreflang, OG and sitemap URL would point at
 * localhost (audit R-03).
 */
export function siteUrl(): string {
  const configured = process.env.SITE_URL?.trim();
  if (!configured && isIndexable()) {
    throw new Error("SITE_URL must be set when SITE_INDEXABLE=true (canonical URLs would point at localhost).");
  }
  return (configured || "http://localhost:3050").replace(/\/+$/, "");
}

/**
 * Search engines may index the site ONLY when SITE_INDEXABLE === "true".
 * Local, staging and preview builds stay noindex by default (plan: staging
 * noindex behaviour). Flip this only for the approved production launch.
 */
export function isIndexable(): boolean {
  return process.env.SITE_INDEXABLE === "true";
}

/** Every public route, used by sitemap.ts. Keep in sync with app/ routes. */
export function publicPaths(): string[] {
  const fixed = ["/", "/about", "/careers", "/contact", "/privacy", "/terms", "/accessibility"];
  const dynamic = Object.entries(collections).flatMap(([key, collection]) => [
    `/${key}`,
    // Index-only entries (no body text) have no detail page.
    // Industries: every tab (detailed entries + merged sectors) has its own deep-link URL.
    ...(key === "industries" ? industrySlugs.map((slug) => `/industries/${slug}`) : collection.entries.filter(hasDetailPage).map((entry) => `/${key}/${entry.slug}`)),
  ]);
  return [...fixed, ...dynamic];
}

/**
 * Organization JSON-LD (schema.org). No ratings. `sameAs` lists the 5 social profiles in
 * brand.socials (content/site.ts). Plan §8.1 keeps unverified profiles out of structured data,
 * so the owner must confirm these profiles are official (audit SEO-F10, owner decision pending).
 */
export function organizationJsonLd() {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
    "@id": `${url}/#organization`,
    name: brand.name,
    url,
    logo: `${url}${brand.logo.src}`,
    email: brand.email,
    telephone: brand.phone,
    sameAs: brand.socials.map((s) => s.href),
    address: offices.map((office) => ({
      "@type": "PostalAddress",
      name: office.label,
      ...("streetAddress" in office ? { streetAddress: office.streetAddress } : {}),
      addressLocality: office.locality,
      addressRegion: office.region,
      postalCode: office.postalCode,
      addressCountry: "IN",
    })),
  };
}

/** Date the published content last changed (sitemap lastmod). Bump when content/ changes. */
export const CONTENT_UPDATED = "2026-11-29";

/** Open Graph locale per site language. */
export const OG_LOCALE: Record<Locale, string> = { en: "en_IN", ar: "ar_QA" };

/**
 * Open Graph block for a page. Next.js replaces (does not merge) a parent's `openGraph`, so a
 * page that sets one must carry the shared fields too. `path` (English form, e.g. "/about") sets
 * og:url to the page's canonical URL; `article` marks insight and case-study detail pages.
 */
export function openGraphFor(
  site: { brand: { name: string; ogImage: string } },
  locale: Locale,
  path?: string,
  article?: { publishedTime?: string },
): NonNullable<Metadata["openGraph"]> {
  const base = {
    siteName: site.brand.name,
    locale: OG_LOCALE[locale],
    alternateLocale: LOCALES.filter((l) => l !== locale).map((l) => OG_LOCALE[l]),
    images: [{ url: site.brand.ogImage, width: 1200, height: 630 }],
    ...(path ? { url: localePath(path, locale) } : {}),
  };
  if (!article) return { ...base, type: "website" };
  return { ...base, type: "article", ...(article.publishedTime ? { publishedTime: article.publishedTime } : {}) };
}

/** WebSite node, linked to the Organization by @id. */
export function websiteJsonLd() {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "WebSite",
    "@id": `${url}/#website`,
    name: brand.name,
    url,
    inLanguage: ["en", "ar"],
    publisher: { "@id": `${url}/#organization` },
  };
}

/**
 * Detail page graph: BreadcrumbList (Home > collection > entry) plus the entry itself as a
 * Service (services) or Article (case studies, insights). Industries get the breadcrumb only.
 */
export function entryJsonLd(basePath: string, collectionTitle: string, entry: Entry, homeLabel: string, locale: Locale) {
  const url = siteUrl();
  const at = (path: string) => `${url}${localePath(path, locale)}`;
  const pageUrl = at(`/${basePath}/${entry.slug}`);
  const org = { "@id": `${url}/#organization` };
  const graph: Record<string, unknown>[] = [
    {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: homeLabel, item: at("/") },
        { "@type": "ListItem", position: 2, name: collectionTitle, item: at(`/${basePath}`) },
        { "@type": "ListItem", position: 3, name: entry.title, item: pageUrl },
      ],
    },
  ];
  if (basePath === "services") {
    graph.push({
      "@type": "Service",
      "@id": `${pageUrl}#service`,
      name: entry.title,
      description: entry.description,
      url: pageUrl,
      serviceType: "Oracle Fusion HCM consulting",
      provider: org,
      ...(entry.capabilities?.length ? { hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: entry.title,
        itemListElement: entry.capabilities.map((c) => ({ "@type": "Offer", itemOffered: { "@type": "Service", name: c } })),
      } } : {}),
    });
  } else if (basePath === "case-studies" || basePath === "insights") {
    graph.push({
      "@type": "Article",
      headline: entry.title,
      description: entry.description,
      url: pageUrl,
      mainEntityOfPage: pageUrl,
      image: `${url}${brand.ogImage}`,
      author: org,
      publisher: org,
      inLanguage: locale,
      ...(entry.date ? { datePublished: entry.date } : {}),
    });
  }
  return { "@context": "https://schema.org", "@graph": graph };
}

/** Serialize JSON-LD safely for a <script> tag (prevents `</script>` breakout). */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

/**
 * Meta description for search/answer snippets: short page leads (< 110 chars) are extended with
 * the localized brand positioning, then capped near 160 chars on a word boundary.
 * Visible page copy is unchanged.
 */
export function metaDescription(text: string, positioning: string): string {
  const full = text.length < 110 ? `${text} ${positioning}` : text;
  if (full.length <= 160) return full;
  return full.slice(0, 157).replace(/\s+\S*$/, "") + "…";
}

/** FAQPage structured data for a list of visible questions and answers. */
export function faqJsonLd(items: readonly { q: string; a: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.q,
      acceptedAnswer: { "@type": "Answer", text: item.a },
    })),
  };
}
