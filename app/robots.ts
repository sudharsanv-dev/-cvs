import type { MetadataRoute } from "next";
import { isIndexable, siteUrl } from "@/lib/seo";

/**
 * Non-production builds block all crawlers. Production (SITE_INDEXABLE=true)
 * allows crawling and points to the sitemap.
 * AI crawler policy (plan decision D8) is still open: add per-agent rules here
 * once the owner decides.
 */
export default function robots(): MetadataRoute.Robots {
  if (!isIndexable()) {
    return { rules: [{ userAgent: "*", disallow: "/" }] };
  }
  return {
    // The private staff inbox is never crawled (it is also noindex and outside the sitemap).
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/ar/admin", "/api/"] }],
    sitemap: `${siteUrl()}/sitemap.xml`,
  };
}
