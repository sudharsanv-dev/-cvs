import { headers } from "next/headers";
import { cache } from "react";
import { siteFor } from "@/content";
import { DEFAULT_LOCALE, LOCALE_HEADER, localePath, type Locale } from "./i18n";

/**
 * Page language from the URL: proxy.ts rewrites /ar/... to the shared routes and sets the
 * x-locale request header. Unprefixed URLs are always English (one language per URL, for SEO).
 */
export const getLocale = cache(async (): Promise<Locale> => {
  return (await headers()).get(LOCALE_HEADER) === "ar" ? "ar" : DEFAULT_LOCALE;
});

/** All site content in the visitor's language. Use in Server Components and metadata. */
export const getSite = cache(async () => siteFor(await getLocale()));

/**
 * Canonical + hreflang alternates for a page path (English form, e.g. "/about").
 * Canonical points at the current language's URL; both languages and x-default are listed.
 */
export async function localeAlternates(path: string) {
  const locale = await getLocale();
  return {
    canonical: localePath(path, locale),
    languages: { en: localePath(path, "en"), ar: localePath(path, "ar"), "x-default": localePath(path, "en") },
  };
}
