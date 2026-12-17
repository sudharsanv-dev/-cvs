import { NextResponse, type NextRequest } from "next/server";
import { hasArPrefix, LOCALE_COOKIE, LOCALE_HEADER, stripLocale } from "@/lib/i18n";
import { publicPaths } from "@/lib/seo";

const COLLECTION_SLUG = /^\/(services|industries|case-studies|insights)\/[^/]+$/;
const KNOWN_PATHS = new Set(publicPaths());

/**
 * Loopback binds (`next dev -H 127.0.0.1`, `next start -H 127.0.0.1`, standalone
 * HOSTNAME=127.0.0.1) turn every rewrite below into an EXTERNAL rewrite in Next 16: NextURL
 * normalises 127.x / [::1] to "localhost" (so request.url, request.nextUrl and the rewrite target
 * all say http://localhost:<port>), while the router compares the target with an origin built from
 * the bind address (http://127.0.0.1:<port>). The origins differ, so Next proxies the rewrite with a
 * fetch to http://localhost:<port>/<shared path>, and that fetch runs this proxy a second time on an
 * unprefixed path: it rendered English, and "/" + Arabic cookie redirected /ar to itself.
 * The first pass therefore marks its rewritten request with a per-process secret; a request carrying
 * it is that internal second pass and keeps the locale, nonce and CSP chosen by the first pass.
 * Visitors cannot forge it (random per server process, never sent to the browser).
 */
const SELF_REWRITE_HEADER = "x-cvs-locale-rewrite";
const SELF_REWRITE_KEY = Symbol.for("cvs.localeRewriteToken");
const selfRewriteStore = globalThis as unknown as Record<symbol, string | undefined>;
// Created lazily on the first request: Cloudflare Workers (OpenNext) forbid random values at global scope.
const selfRewriteToken = (): string => (selfRewriteStore[SELF_REWRITE_KEY] ??= crypto.randomUUID());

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
  if (request.headers.get(SELF_REWRITE_HEADER) === selfRewriteToken()) {
    // Second pass of a rewrite that Next proxied to this same server (see SELF_REWRITE_HEADER):
    // locale (x-locale), nonce and CSP were already set by the first pass. No redirect, no rewrite.
    const h = new Headers(request.headers);
    h.delete(SELF_REWRITE_HEADER);
    const passThrough = NextResponse.next({ request: { headers: h } });
    const firstPassCsp = request.headers.get("Content-Security-Policy");
    if (firstPassCsp) passThrough.headers.set("Content-Security-Policy", firstPassCsp);
    return passThrough;
  }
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
    // Prefetches only need the language rewrite (no CSP nonce). A visitor-supplied nonce or CSP
    // request header is dropped, so the app never renders with values the proxy did not choose.
    const h = new Headers(request.headers);
    h.delete("x-nonce");
    h.delete("Content-Security-Policy");
    h.set(LOCALE_HEADER, isArabicUrl ? "ar" : "en");
    if (rewriteTo) h.set(SELF_REWRITE_HEADER, selfRewriteToken());
    else h.delete(SELF_REWRITE_HEADER);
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
    // Dev tools inject styles without a nonce. Browsers ignore unsafe-inline beside a nonce,
    // so use it only for development styles and require a nonce in the production policy.
    isDev ? "style-src 'self' 'unsafe-inline'" : `style-src 'self' 'nonce-${nonce}'`,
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
  if (rewriteTo) requestHeaders.set(SELF_REWRITE_HEADER, selfRewriteToken());
  else requestHeaders.delete(SELF_REWRITE_HEADER);

  const response = rewriteTo
    ? NextResponse.rewrite(rewriteTo, { request: { headers: requestHeaders } })
    : NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: [
    {
      // Pages only: skip the API proxy, build assets, optimized images, public images/videos and metadata files.
      // Uses directory boundaries (?:/|$) so paths like /apis are not accidentally excluded from CSP.
      source: "/((?!(?:api|images|videos)(?:/|$)|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml).*)",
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
