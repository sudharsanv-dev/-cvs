import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { headers } from "next/headers";
import { connection } from "next/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { AssistantLauncher } from "@/components/assistant/assistant-launcher";
import { MotionPreferencesProvider } from "@/components/motion/motion-preferences";
import { LocaleProvider } from "@/components/locale-context";
import { DIR, HTML_LANG } from "@/lib/i18n";
import { getLocale, getSite } from "@/lib/i18n-server";
import { isIndexable, jsonLdString, openGraphFor, organizationJsonLd, siteUrl, websiteJsonLd } from "@/lib/seo";
import "./globals.css";

const inter = localFont({
  src: "./fonts/inter-latin.woff2", weight: "100 900", display: "swap", variable: "--font-inter",
});
const arabic = localFont({
  src: [
    { path: "./fonts/ibm-plex-arabic-400.woff2", weight: "400" },
    { path: "./fonts/ibm-plex-arabic-500.woff2", weight: "500" },
    { path: "./fonts/ibm-plex-arabic-600.woff2", weight: "600" },
    { path: "./fonts/ibm-plex-arabic-700.woff2", weight: "700" },
  ],
  display: "swap", variable: "--font-arabic", preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const site = await getSite();
  const { brand } = site;
  return {
    metadataBase: new URL(siteUrl()),
    title: {
      default: `${brand.name} | Oracle Fusion HCM`,
      template: `%s | ${brand.name}`,
    },
    description: brand.positioning,
    icons: { icon: [{ url: "/images/brand/cvs-favicon.png", type: "image/png", sizes: "64x64" }] },
    // Shared fallback (no og:url here: the layout cannot know the path). Pages that set
    // `openGraph: openGraphFor(site, locale, path)` replace this block and get og:url = canonical.
    openGraph: openGraphFor(site, await getLocale()),
    // noindex everywhere except the approved production launch (SITE_INDEXABLE=true).
    robots: isIndexable() ? { index: true, follow: true } : { index: false, follow: false },
  };
}

export const viewport: Viewport = {
  themeColor: "#081321",
  colorScheme: "dark",
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Nonce-based CSP (proxy.ts) needs every page rendered per request, so each response gets a fresh nonce.
  await connection();
  const nonce = (await headers()).get("x-nonce") ?? undefined;
  const locale = await getLocale();
  const { ui, contactPage } = await getSite();

  return (
    <html lang={HTML_LANG[locale]} dir={DIR[locale]} className={`${inter.variable} ${arabic.variable}`}>
      <body className="flex min-h-dvh flex-col">
        <LocaleProvider locale={locale}>
        <MotionPreferencesProvider>
          <a
            href="#main"
            className="sr-only z-[100] rounded-control bg-action px-4 py-3 font-semibold text-white focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
          >
            {ui.skipToContent}
          </a>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
          <AssistantLauncher
            locale={locale}
            ui={ui.assistant}
            privacyNoticeVersion={contactPage.privacyNoticeVersion}
          />
        </MotionPreferencesProvider>
        </LocaleProvider>
        <script
          type="application/ld+json"
          nonce={nonce}
          // Built from static content only; jsonLdString escapes "<".
          dangerouslySetInnerHTML={{ __html: jsonLdString([organizationJsonLd(), websiteJsonLd()]) }}
        />
      </body>
    </html>
  );
}
