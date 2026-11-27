"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavItem } from "@/content/site";

/** Desktop navigation: pill highlight on the current page and on hover/focus (CSS only). */
export function NavLinks({ items }: { items: NavItem[] }) {
  const pathname = usePathname();

  return (
    <ul className="flex items-center gap-1">
      {items.map((item) => {
        const current = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
        return (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={current ? "page" : undefined}
              className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-2 text-[0.95rem] font-medium transition-colors duration-200 hover:bg-white/10 hover:text-ink ${
                current ? "bg-white/10 font-semibold text-ink" : "text-ink-2"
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
