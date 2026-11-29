"use client";

import Link from "@/components/localized-link";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n";
import type { NavItem } from "@/content/site";

/**
 * Desktop navigation (Signature Blue header): plain links with the active blue underline glow.
 * Expertise and Industries are single pages with in-page tabs, so they have no dropdowns;
 * their /services/<slug> and /industries/<slug> tab URLs keep the parent item active.
 */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = stripLocale(usePathname());
  return (
    <ul className="flex items-center gap-1 lg:gap-2 max-[1439px]:gap-0.5">
      {items.map((item) => {
        const current = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 max-[1439px]:px-2.5 text-[0.9375rem] font-medium transition-colors duration-200 hover:text-white ${
                current ? "nav-active-glow font-semibold text-white" : "text-[rgb(234_242_255/0.86)]"
              }`}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export default NavLinks;
