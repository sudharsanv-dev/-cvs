"use client";

import NextLink from "next/link";
import type { ComponentProps } from "react";
import { localizeHref } from "@/lib/i18n";
import { useLocale } from "./locale-context";

/**
 * Drop-in replacement for next/link: internal hrefs get the /ar prefix on Arabic pages, so
 * visitors and crawlers stay on the Arabic URLs. Use it for every internal link.
 */
export default function Link({ href, ...props }: ComponentProps<typeof NextLink>) {
  const locale = useLocale();
  const localized =
    typeof href === "string"
      ? localizeHref(href, locale)
      : href.pathname
        ? { ...href, pathname: localizeHref(href.pathname, locale) }
        : href;
  return <NextLink href={localized} {...props} />;
}
