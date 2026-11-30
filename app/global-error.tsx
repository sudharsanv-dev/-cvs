"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { DIR, HTML_LANG, hasArPrefix } from "@/lib/i18n";
import "./globals.css";

/**
 * Last-resort error screen when the root layout itself fails. It replaces the layout, so it
 * renders its own <html>/<body> and imports the global stylesheet (tokens and utilities).
 * Strings are inline for the same reason as app/error.tsx (no site content in the client bundle).
 */
const TEXT = {
  en: {
    title: "Something went wrong",
    text: "The website couldn’t be loaded. Please try again in a moment.",
    retry: "Try again",
    home: "Back to home",
  },
  ar: {
    title: "حدث خطأ ما",
    text: "تعذّر تحميل الموقع. يُرجى المحاولة مرة أخرى بعد قليل.",
    retry: "حاول مرة أخرى",
    home: "العودة إلى الصفحة الرئيسية",
  },
} as const;

export default function GlobalError({ error, retry }: { error: unknown; retry: () => void }) {
  const locale = hasArPrefix(usePathname() ?? "") ? "ar" : "en";
  const t = TEXT[locale];

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang={HTML_LANG[locale]} dir={DIR[locale]}>
      <body className="flex min-h-dvh flex-col">
        <title>{t.title}</title>
        <main id="main" className="site-container flex-1 py-[clamp(4rem,9vw,8rem)]">
          <h1 className="text-3xl font-bold text-ink sm:text-4xl">{t.title}</h1>
          <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-ink-2">{t.text}</p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => retry()}
              className="inline-flex min-h-12 items-center justify-center rounded-full bg-action px-6 font-semibold text-white transition-colors hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {t.retry}
            </button>
            <a
              href={locale === "ar" ? "/ar" : "/"}
              className="inline-flex min-h-11 items-center font-semibold text-link hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
            >
              {t.home}
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}
