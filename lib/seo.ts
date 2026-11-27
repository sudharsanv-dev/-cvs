import { brand, collections, hasDetailPage, offices } from "@/content/site";

/**
 * Canonical site origin. Set SITE_URL in the deployment environment
 * (e.g. https://www.cloudvantagesolutions.com). Defaults to local dev.
 */
export function siteUrl(): string {
  return (process.env.SITE_URL ?? "http://localhost:3050").replace(/\/+$/, "");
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
    ...collection.entries.filter(hasDetailPage).map((entry) => `/${key}/${entry.slug}`),
  ]);
  return [...fixed, ...dynamic];
}

/**
 * Organization JSON-LD (schema.org). Only verified facts: no social profiles
 * (plan §8.1: keep unverified profiles out of structured data), no ratings.
 */
export function organizationJsonLd() {
  const url = siteUrl();
  return {
    "@context": "https://schema.org",
    "@type": "Organization",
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

/** Serialize JSON-LD safely for a <script> tag (prevents `</script>` breakout). */
export function jsonLdString(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
