import { NextResponse, type NextRequest } from "next/server";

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

  const response = NextResponse.next({ request: { headers: requestHeaders } });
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
  ],
};
