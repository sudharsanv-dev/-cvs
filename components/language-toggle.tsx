"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { DIR, HTML_LANG, LOCALE_COOKIE, localePath, type Locale } from "@/lib/i18n";

/**
 * English ⇄ العربية (Qatar). Each language has its own URL (/about ⇄ /ar/about, for SEO).
 * Stores the choice in a cookie (1 year) and loads the same page in the other language.
 * A full document load is required: both URLs share one route, so a client-side navigation
 * would reuse the current language's rendered segments.
 * `lang`/`dir` flip immediately so the layout mirrors without waiting for the response.
 */
export function LanguageToggle({ locale, text, label }: { locale: Locale; text: string; label: string }) {
  const pathname = usePathname();
  const [pending, setPending] = useState(false);
  const next: Locale = locale === "ar" ? "en" : "ar";

  const toggle = () => {
    // The only writer of the language cookie (proxy.ts no longer sets it on /ar visits). Secure over https.
    const secure = window.location.protocol === "https:" ? "; secure" : "";
    document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=31536000; samesite=lax${secure}`;
    document.documentElement.lang = HTML_LANG[next];
    document.documentElement.dir = DIR[next];
    const target = localePath(pathname, next) + window.location.search + window.location.hash;
    setPending(true);
    window.location.replace(target); // replace: Back returns to the page before the switch, never into a redirect
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-busy={pending}
      className="lang-toggle inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-hairline bg-white/5 px-3.5 max-[340px]:gap-1 max-[340px]:px-2.5 text-sm font-semibold text-ink transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus disabled:opacity-60"
      disabled={pending}
    >
      <svg aria-hidden="true" viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6">
        <circle cx="12" cy="12" r="9" />
        <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3Z" />
      </svg>
      {/* Accessible name = visible language name + explanation (label in name, WCAG 2.5.3) */}
      <span lang={next}>{text}</span>
      <span className="sr-only">: {label}</span>
    </button>
  );
}
