"use client"; // Error boundaries must be Client Components

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { hasArPrefix } from "@/lib/i18n";

/**
 * Localized runtime-error screen (inside the root layout, so header and footer stay).
 * Strings live here rather than in content/: an error boundary is a Client Component, and
 * importing content/site.ts would ship the whole site content to every visitor's browser.
 */
const TEXT = {
  en: {
    eyebrow: "Error",
    title: "Something went wrong",
    text: "This page couldn’t be loaded. Please try again, or go back to the home page.",
    retry: "Try again",
    home: "Back to home",
  },
  ar: {
    eyebrow: "خطأ",
    title: "حدث خطأ ما",
    text: "تعذّر تحميل هذه الصفحة. يُرجى المحاولة مرة أخرى، أو العودة إلى الصفحة الرئيسية.",
    retry: "حاول مرة أخرى",
    home: "العودة إلى الصفحة الرئيسية",
  },
} as const;

export default function Error({ error, retry }: { error: unknown; retry: () => void }) {
  const ar = hasArPrefix(usePathname() ?? "");
  const t = ar ? TEXT.ar : TEXT.en;

  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <section className="site-container py-[clamp(4rem,9vw,8rem)]" aria-labelledby="error-title">
      <p className="text-sm font-semibold uppercase tracking-wider text-link rtl:tracking-normal">{t.eyebrow}</p>
      <h1 id="error-title" className="mt-3 text-3xl font-bold text-ink sm:text-4xl">
        {t.title}
      </h1>
      <p className="mt-4 max-w-[60ch] text-base leading-relaxed text-ink-2">{t.text}</p>
      <div className="mt-8 flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={() => retry()}
          className="inline-flex min-h-12 items-center justify-center rounded-full bg-action px-6 font-semibold text-white shadow-action transition-colors hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {t.retry}
        </button>
        <a
          href={ar ? "/ar" : "/"}
          className="inline-flex min-h-11 items-center font-semibold text-link underline-offset-4 hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          {t.home}
        </a>
      </div>
    </section>
  );
}
