import * as en from "./site";
import { ar } from "./site.ar";
import type { Locale } from "@/lib/i18n";

/**
 * Localised content. English (site.ts) is the source of truth for structure, slugs, links,
 * ids and numbers. A translation (site.ar.ts) only supplies display strings; it is merged
 * over English, so anything it omits falls back to English instead of breaking.
 */

/** Everything a page can render (functions and types stay in site.ts). */
const english = {
  brand: en.brand,
  offices: en.offices,
  primaryNav: en.primaryNav,
  caseStudiesNav: en.caseStudiesNav,
  contactCta: en.contactCta,
  legalNav: en.legalNav,
  leaders: en.leaders,
  home: en.home,
  about: en.about,
  careers: en.careers,
  collections: en.collections,
  collectionLabels: en.collectionLabels,
  caseStudiesPage: en.caseStudiesPage,
  insightsPage: en.insightsPage,
  careersPage: en.careersPage,
  aboutPage: en.aboutPage,
  contactPage: en.contactPage,
  legalLabels: en.legalLabels,
  legalPages: en.legalPages,
  motion: en.motion,
  ui: en.ui,
};
export type SiteContent = typeof english;

/** Shape of a translation: same keys, any string values, every part optional. */
export type Translation<T> = T extends string
  ? string
  : T extends number | boolean | null | undefined
    ? T
    : T extends readonly (infer U)[]
      ? readonly (Translation<U> | undefined)[]
      : T extends object
        ? { readonly [K in keyof T]?: Translation<T[K]> }
        : T;

function merge<T>(base: T, over: unknown): T {
  if (over === undefined || over === null) return base;
  if (Array.isArray(base)) {
    const list = Array.isArray(over) ? over : [];
    return base.map((item, i) => merge(item, list[i])) as T;
  }
  if (base && typeof base === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(base)) out[k] = merge(v, (over as Record<string, unknown>)[k]);
    return out as T;
  }
  return typeof over === typeof base ? (over as T) : base;
}

const byLocale: Record<Locale, SiteContent> = {
  en: english,
  ar: merge(english, ar),
};

export const siteFor = (locale: Locale): SiteContent => byLocale[locale];
