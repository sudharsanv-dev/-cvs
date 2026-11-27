import type { NextConfig } from "next";

export function normalizeApiOrigin(urlStr: string): string {
  const trimmed = urlStr.trim().replace(/\/+$/, "");
  // Strip trailing /api/v1 if accidentally included by operator
  const clean = trimmed.replace(/\/api\/v1$/, "");
  const url = new URL(clean);

  // Reject non-HTTP(S) protocols
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error(
      `FATAL: INQUIRY_API_URL must use http:// or https:// protocol. Got: ${urlStr}`
    );
  }

  // Reject embedded credentials (http://user:pass@host)
  if (url.username || url.password) {
    throw new Error(
      `FATAL: INQUIRY_API_URL must not contain credentials. Got: ${urlStr}`
    );
  }

  // Reject query strings (http://host?foo=bar)
  if (url.search) {
    throw new Error(
      `FATAL: INQUIRY_API_URL must not contain query parameters. Got: ${urlStr}`
    );
  }

  // After stripping /api/v1, path should be / (no unexpected paths)
  if (url.pathname !== "/") {
    throw new Error(
      `FATAL: INQUIRY_API_URL must not contain unexpected paths (only optional /api/v1 suffix is stripped). Got: ${urlStr}`
    );
  }

  return url.origin;
}

export function validateReleaseOrigin(
  inquiryApiOrigin: string,
  isRelease: boolean = process.env.RELEASE_IMAGE === "true" || process.env.CHECK_RELEASE === "true",
  expectedOrigin: string | undefined = process.env.EXPECTED_API_ORIGIN
): void {
  // Prevent release builds from silently baking an unintended localhost destination
  if (isRelease) {
    const parsed = new URL(inquiryApiOrigin);
    const blockedHosts = ["localhost", "127.0.0.1", "[::1]", "0.0.0.0"];
    if (blockedHosts.includes(parsed.hostname)) {
      throw new Error(
        `FATAL: Release image cannot bake ${parsed.hostname} as INQUIRY_API_URL (${inquiryApiOrigin}). ` +
        `Supply the internal production API origin via --build-arg INQUIRY_API_URL=http://api.internal:8080`
      );
    }

    // If an expected deployment origin is specified, verify it matches
    if (expectedOrigin && inquiryApiOrigin !== expectedOrigin) {
      throw new Error(
        `FATAL: Parsed INQUIRY_API_URL origin (${inquiryApiOrigin}) does not match expected origin (${expectedOrigin}).`
      );
    }
  }
}

const rawInquiryApiUrl = process.env.INQUIRY_API_URL || "http://localhost:8080";
const inquiryApiOrigin = normalizeApiOrigin(rawInquiryApiUrl);
validateReleaseOrigin(inquiryApiOrigin);

/**
 * Security headers for every response (Build Plan §13.3).
 * Content-Security-Policy is NOT set here: it is generated per request with a fresh nonce in proxy.ts
 * (decision D5, nonce-based CSP). Add analytics hosts there only when decision D7 is made.
 */
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // No voice assistant any more: microphone is disabled everywhere, like camera and geolocation.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
];

const nextConfig: NextConfig = {
  devIndicators: false,
  output: "standalone",
  // QA builds use a separate folder so they never clobber a running dev server (.next).
  distDir: process.env.NEXT_DIST_DIR || ".next",
  poweredByHeader: false,
  reactStrictMode: true,
  experimental: {
    // Integrity hashes on script files; complements the per-request nonce CSP in proxy.ts.
    sri: { algorithm: "sha256" },
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
  async rewrites() {
    return [
      {
        source: "/api/v1/:path*",
        destination: `${inquiryApiOrigin}/api/v1/:path*`,
      },
    ];
  },
};

export default nextConfig;
