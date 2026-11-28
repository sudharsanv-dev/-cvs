"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "@/components/localized-link";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n";
import type { NavItem } from "@/content/site";

export interface DropdownEntry {
  label: string;
  href: string;
  description?: string;
}

export interface NavDropdowns {
  expertise: DropdownEntry[];
  industries: DropdownEntry[];
}

/**
 * Desktop navigation matching the Signature Blue 3D header:
 * - Active blue underline glow on the current route (including Expertise on /services pages)
 * - Accessible frosted glass dropdown panels for Expertise and Industries
 * - Direct <Link href="/services"> and <Link href="/industries"> preserved for navigation & tests
 */
export function NavLinks({
  items,
  dropdowns,
  allLabelTemplate,
  openSubmenuTemplate,
  closeSubmenuTemplate,
}: {
  items: NavItem[];
  dropdowns?: NavDropdowns;
  allLabelTemplate?: string;
  openSubmenuTemplate?: string;
  closeSubmenuTemplate?: string;
}) {
  const pathname = stripLocale(usePathname());
  const [openMenu, setOpenMenu] = useState<string | null>(null);
  const navRef = useRef<HTMLUListElement>(null);
  const baseId = useId();

  useEffect(() => {
    setOpenMenu(null);
  }, [pathname]);

  useEffect(() => {
    if (!openMenu) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!navRef.current?.contains(e.target as Node)) setOpenMenu(null);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpenMenu(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [openMenu]);

  return (
    <ul ref={navRef} className="flex items-center gap-1 lg:gap-2">
      {items.map((item) => {
        const current = pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/"));
        const submenu = item.dropdown && dropdowns ? dropdowns[item.dropdown] : undefined;
        const isOpen = openMenu === item.href;
        const panelId = `${baseId}-${item.dropdown ?? item.href}`;

        if (!submenu) {
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`inline-flex min-h-11 items-center whitespace-nowrap rounded-full px-3 text-[0.9375rem] font-medium transition-colors duration-200 hover:text-white ${
                  current ? "nav-active-glow font-semibold text-white" : "text-[rgb(234_242_255/0.86)]"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        }

        const toggleLabel = isOpen
          ? (closeSubmenuTemplate ?? "Close {label} menu").replace("{label}", item.label)
          : (openSubmenuTemplate ?? "Open {label} menu").replace("{label}", item.label);

        return (
          <li
            key={item.href}
            className="relative flex items-center"
            onMouseEnter={() => setOpenMenu(item.href)}
            onMouseLeave={() => setOpenMenu(null)}
            onBlur={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget)) setOpenMenu(null);
            }}
          >
            <div className={`inline-flex min-h-11 items-center rounded-full ${current ? "nav-active-glow" : ""}`}>
              <Link
                href={item.href}
                aria-current={current ? "page" : undefined}
                className={`inline-flex min-h-11 items-center whitespace-nowrap ps-3 pe-1 text-[0.9375rem] font-medium transition-colors duration-200 hover:text-white ${
                  current ? "font-semibold text-white" : "text-[rgb(234_242_255/0.86)]"
                }`}
              >
                {item.label}
              </Link>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={panelId}
                aria-label={toggleLabel}
                onClick={() => setOpenMenu(isOpen ? null : item.href)}
                className="inline-flex min-h-11 items-center pe-2 ps-0.5 text-[rgb(234_242_255/0.78)] transition-colors hover:text-white"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className={`size-3.5 transition-transform duration-200 ${isOpen ? "rotate-180 text-[#56B8FF]" : ""}`}
                >
                  <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </button>
            </div>

            <div
              id={panelId}
              hidden={!isOpen}
              className="absolute start-0 top-full z-50 w-80 pt-2"
            >
              <div className="rounded-[18px] border border-[rgb(86_170_255/0.35)] bg-[#0F1C2E]/95 p-2 shadow-[0_20px_50px_-16px_rgba(0,0,0,0.9),0_0_24px_-8px_rgba(0,139,255,0.28)] backdrop-blur-2xl">
                <ul className="max-h-[70dvh] space-y-0.5 overflow-y-auto">
                  {submenu.map((sub) => (
                    <li key={sub.href}>
                      <Link
                        href={sub.href}
                        onClick={() => setOpenMenu(null)}
                        className="flex flex-col rounded-[12px] px-3 py-2 text-sm transition-colors hover:bg-white/[0.08] focus-visible:bg-white/[0.08]"
                      >
                        <span className="font-medium text-[#EAF2FF]">{sub.label}</span>
                        {sub.description && (
                          <span className="line-clamp-1 text-xs text-[rgb(234_242_255/0.72)]">
                            {sub.description}
                          </span>
                        )}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

export default NavLinks;
