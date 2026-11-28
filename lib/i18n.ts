/** Locale settings shared by server and client (no server-only imports here). */
export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "cvs-locale";
/** `lang` attribute per locale: English (India, the company's base), Arabic (Qatar). */
export const HTML_LANG: Record<Locale, string> = { en: "en-IN", ar: "ar-QA" };
export const DIR: Record<Locale, "ltr" | "rtl"> = { en: "ltr", ar: "rtl" };
export const isLocale = (v: unknown): v is Locale => v === "en" || v === "ar";

/** URL prefix for Arabic pages (/ar, /ar/about, ...). English pages are unprefixed. */
export const AR_PREFIX = "/ar";
export const LOCALE_HEADER = "x-locale";

/** True for /ar and /ar/... */
export const hasArPrefix = (path: string) => path === AR_PREFIX || path.startsWith(`${AR_PREFIX}/`);

/** Removes the /ar prefix: "/ar/about" -> "/about", "/ar" -> "/". */
export function stripLocale(path: string): string {
  return hasArPrefix(path) ? path.slice(AR_PREFIX.length) || "/" : path;
}

/** Page path in a locale: localePath("/about", "ar") -> "/ar/about"; localePath("/", "ar") -> "/ar". */
export function localePath(path: string, locale: Locale): string {
  const base = stripLocale(path);
  if (locale === "en") return base;
  return base === "/" ? AR_PREFIX : `${AR_PREFIX}${base}`;
}

/**
 * Localizes an internal href ("/services?x=1#y"). External, hash-only, API, asset and
 * already-localized hrefs are returned unchanged.
 */
export function localizeHref(href: string, locale: Locale): string {
  if (locale === "en" || !href.startsWith("/") || href.startsWith("//")) return href;
  if (/^\/(?:api|images|_next)(?:\/|$)/.test(href) || /^\/[^/?#]+\.[a-z0-9]+(?:[?#]|$)/i.test(href)) return href;
  const cut = href.search(/[?#]/);
  const path = cut < 0 ? href : href.slice(0, cut);
  if (hasArPrefix(path)) return href;
  return localePath(path, locale) + (cut < 0 ? "" : href.slice(cut));
}
