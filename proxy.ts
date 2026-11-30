import { NextResponse, type NextRequest } from "next/server";
import { hasArPrefix, LOCALE_COOKIE, LOCALE_HEADER, stripLocale } from "@/lib/i18n";
import { publicPaths } from "@/lib/seo";

const COLLECTION_SLUG = /^\/(services|industries|case-studies|insights)\/[^/]+$/;
const KNOWN_PATHS = new Set(publicPaths());

/**
 * Nonce-based Content-Security-Policy (Build Plan §4.4.3, decision D5 — the alternative to
 * 'unsafe-inline'). A fresh random nonce is created for EVERY page request; Next.js reads it
 * from the request's CSP header and stamps it on its own scripts. This requires pages to be
 * rendered per request (see app/layout.tsx), so they are no longer static.
 *
 * Note: this file must NOT derive client IPs or touch /api/v1 (see AI_HANDOFF.md Entry 14);
 * the matcher below excludes /api.
 */
export function proxy(request: NextRequest) {
  // Language routing: /ar/... is Arabic (rewritten onto the shared routes), unprefixed is English.
  const { pathname } = request.nextUrl;
  // Metadata files have no Arabic copy: /ar/robots.txt, /ar/sitemap.xml and /ar/llms.txt are not
  // rewritten onto the English files (they 404 instead of serving duplicates; SEO-F09).
  const isArabicUrl = hasArPrefix(pathname) && !/\.(txt|xml)$/i.test(pathname);
  const isPrefetch =
    request.headers.has("next-router-prefetch") || request.headers.get("purpose") === "prefetch";

  // English deep links always serve English (audit R-15 / UX-F01). Only the bare home "/" honours a
  // saved Arabic choice; the cookie is written solely by an explicit language-toggle click, which
  // replaces the history entry, so Back never lands on "/" just to be redirected again.
  if (pathname === "/" && !isPrefetch && request.method === "GET" && request.cookies.get(LOCALE_COOKIE)?.value === "ar") {
    const target = request.nextUrl.clone();
    target.pathname = "/ar";
    return NextResponse.redirect(target, 307);
  }
  // Unknown slugs under the 4 collection routes are sent to an unmatched path, so the root
  // not-found renders inside the layout (lang, header, localized title) with HTTP 404. A notFound()
  // thrown inside the [slug] page served an empty error shell instead (audit R-24 / SEO-F03).
  const sharedPath = isArabicUrl ? stripLocale(pathname) : pathname;
  const unknownSlug = COLLECTION_SLUG.test(sharedPath) && !KNOWN_PATHS.has(sharedPath);
  const rewriteTo = unknownSlug
    ? new URL("/__not-found", request.url)
    : isArabicUrl ? new URL(sharedPath + request.nextUrl.search, request.url) : null;

  if (isPrefetch) {
    // Prefetches only need the language rewrite (no CSP nonce).
    const h = new Headers(request.headers);
    h.set(LOCALE_HEADER, isArabicUrl ? "ar" : "en");
    return rewriteTo ? NextResponse.rewrite(rewriteTo, { request: { headers: h } }) : NextResponse.next({ request: { headers: h } });
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64");
  const isDev = process.env.NODE_ENV === "development";
  const isHttpPreview =
    process.env.SITE_INDEXABLE === "false" && process.env.SITE_URL?.startsWith("http://");

  const csp = [
    "default-src 'self'",
    // 'strict-dynamic': scripts loaded by a nonce'd script are trusted; host lists are ignored by modern browsers.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDev ? " 'unsafe-eval'" : ""}`,
    `style-src 'self' 'nonce-${nonce}'${isDev ? " 'unsafe-inline'" : ""}`,
    // Inline style ATTRIBUTES only (next/image sets style="color:transparent"); nonces cannot cover attributes.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // Same-origin only: the site navigator runs on this server (no external AI service).
    `connect-src 'self'${isDev ? " ws:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(isDev || isHttpPreview ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");

  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  requestHeaders.set(LOCALE_HEADER, isArabicUrl ? "ar" : "en");

  const response = rewriteTo
    ? NextResponse.rewrite(rewriteTo, { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: skip the API proxy, build assets, optimized images, public images and metadata files.
      // Uses directory boundaries (?:/|$) so paths like /apis are not accidentally excluded from CSP.
      source: "/((?!(?:api|images)(?:/|$)|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)",
      missing: [
        { type: "header", key: "next-router-prefetch" },
        { type: "header", key: "purpose", value: "prefetch" },
      ],
    },
    // Arabic prefetches still need the /ar rewrite (handled without CSP in proxy()).
    "/ar",
    "/ar/:path*",
  ],
};
