import type { SiteContent } from "@/content";
import { collections as enCollections, home as enHome } from "@/content/site";

/**
 * One Industries list (owner decision 2026-11-28): the detailed collections.industries entries
 * plus the home.industries sectors, merged. A sector that duplicates a detailed entry is folded
 * into it. Slugs come from the English names so /industries/<slug> is identical in both locales.
 */
const FOLDED_INTO: Record<string, string> = { Investment: "financial-services" };

const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export type IndustryTab = { slug: string; title: string; description: string; sections: readonly { title?: string; text: string }[] };

export function industryTabs(site: SiteContent): IndustryTab[] {
  const detailed = site.collections.industries.entries.map((e) => ({ slug: e.slug, title: e.title, description: e.description, sections: e.sections }));
  const sectors = enHome.industries.names.flatMap((en, i) =>
    FOLDED_INTO[en] ? [] : [{ slug: slugify(en), title: site.home.industries.names[i] ?? en, description: site.home.industries.descriptions[i] ?? "", sections: [] }],
  );
  return [...detailed, ...sectors];
}

/** English slugs of every industry tab (static params, sitemap). */
export const industrySlugs: readonly string[] = [
  ...enCollections.industries.entries.map((e) => e.slug),
  ...enHome.industries.names.filter((n) => !FOLDED_INTO[n]).map(slugify),
];
