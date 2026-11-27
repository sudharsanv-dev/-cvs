/** Locale settings shared by server and client (no server-only imports here). */
export const LOCALES = ["en", "ar"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE = "cvs-locale";
/** `lang` attribute per locale: English (India, the company's base), Arabic (Qatar). */
export const HTML_LANG: Record<Locale, string> = { en: "en-IN", ar: "ar-QA" };
export const DIR: Record<Locale, "ltr" | "rtl"> = { en: "ltr", ar: "rtl" };
export const isLocale = (v: unknown): v is Locale => v === "en" || v === "ar";
