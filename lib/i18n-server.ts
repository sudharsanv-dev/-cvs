import { cookies } from "next/headers";
import { cache } from "react";
import { siteFor } from "@/content";
import { DEFAULT_LOCALE, isLocale, LOCALE_COOKIE, type Locale } from "./i18n";

/** Visitor's language from the cookie set by the header toggle (English by default). */
export const getLocale = cache(async (): Promise<Locale> => {
  const value = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(value) ? value : DEFAULT_LOCALE;
});

/** All site content in the visitor's language. Use in Server Components and metadata. */
export const getSite = cache(async () => siteFor(await getLocale()));
