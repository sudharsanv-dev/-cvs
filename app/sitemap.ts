import type { MetadataRoute } from "next";
import { CONTENT_UPDATED, publicPaths, siteUrl } from "@/lib/seo";
import { LOCALES, localePath } from "@/lib/i18n";

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteUrl();
  const abs = (path: string) => `${origin}${path === "/" ? "" : path}`;
  // Every page in both languages; each entry lists its hreflang alternates (en, ar, x-default = English).
  // lastmod: CONTENT_UPDATED in lib/seo.ts, bumped whenever content/ changes.
  return publicPaths().flatMap((path) =>
    LOCALES.map((locale) => ({
      url: abs(localePath(path, locale)),
      lastModified: CONTENT_UPDATED,
      alternates: {
        languages: { en: abs(localePath(path, "en")), ar: abs(localePath(path, "ar")), "x-default": abs(localePath(path, "en")) },
      },
      changeFrequency: path === "/" ? ("monthly" as const) : ("yearly" as const),
      priority: path === "/" ? 1 : path.split("/").length > 2 ? 0.6 : 0.8,
    })),
  );
}
