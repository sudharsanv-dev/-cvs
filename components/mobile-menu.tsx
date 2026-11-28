"use client";

import Link from "@/components/localized-link";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
import type { NavItem } from "@/content/site";
import type { NavDropdowns } from "./nav-links";
import { EmployeeCorner, type EmployeeLinks } from "./employee-corner";

export function MobileMenu({
  items,
  cta,
  labels,
  employee,
  dropdowns,
}: {
  items: NavItem[];
  cta: NavItem;
  employee: EmployeeLinks;
  dropdowns?: NavDropdowns;
  labels: {
    openMenu: string;
    closeMenu: string;
    mobileLabel: string;
    openSubmenu?: string;
    closeSubmenu?: string;
  };
}) {
  const [open, setOpen] = useState(false);
  const [expandedSub, setExpandedSub] = useState<string | null>(null);
  const pathname = stripLocale(usePathname());
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setOpen(false);
    setExpandedSub(null);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div className="xl:hidden">
      <button
        ref={buttonRef}
        type="button"
        className="inline-flex size-11 items-center justify-center rounded-full border border-[rgb(86_170_255/0.35)] bg-white/[0.04] text-[#EAF2FF] hover:bg-white/10"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sr-only">{open ? labels.closeMenu : labels.openMenu}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      <div
        id={panelId}
        hidden={!open}
        className="menu-panel absolute inset-x-4 top-full mt-2 rounded-[20px] border border-[rgb(86_170_255/0.35)] bg-[#0F1C2E] shadow-panel"
      >
        <nav aria-label={labels.mobileLabel} className="max-h-[calc(100dvh-6rem)] overflow-y-auto px-5 py-4">
          <ul>
            {items.map((item, index) => {
              const current = pathname === item.href || pathname.startsWith(item.href + "/");
              const submenu = item.dropdown && dropdowns ? dropdowns[item.dropdown] : undefined;
              const isExpanded = expandedSub === item.href;

              return (
                <li
                  key={item.href}
                  className="menu-item border-b border-[rgb(86_170_255/0.16)] last:border-b-0"
                  style={{ "--i": index } as CSSProperties}
                >
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={item.href}
                      aria-current={current ? "page" : undefined}
                      onClick={() => setOpen(false)}
                      className={`flex min-h-12 flex-1 items-center text-lg ${current ? "font-semibold text-white" : "text-[rgb(234_242_255/0.82)]"} hover:text-white`}
                    >
                      {item.label}
                    </Link>
                    {submenu && (
                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        aria-label={(isExpanded ? labels.closeSubmenu : labels.openSubmenu)?.replace("{label}", item.label) ?? item.label}
                        onClick={() => setExpandedSub(isExpanded ? null : item.href)}
                        className="inline-flex size-11 items-center justify-center rounded-full text-[#A9C2E3] hover:bg-white/10 hover:text-white"
                      >
                        <svg aria-hidden="true" viewBox="0 0 16 16" className={`size-4 transition-transform ${isExpanded ? "rotate-180 text-[#56B8FF]" : ""}`}>
                          <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      </button>
                    )}
                  </div>
                  {submenu && isExpanded && (
                    <ul className="mb-3 space-y-1 ps-4">
                      {submenu.map((sub) => (
                        <li key={sub.href}>
                          <Link
                            href={sub.href}
                            onClick={() => setOpen(false)}
                            className="flex min-h-10 items-center text-sm text-[#A9C2E3] hover:text-white"
                          >
                            {sub.label}
                          </Link>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
          {open && (
            <div className="menu-item" style={{ "--i": items.length } as CSSProperties}>
              <EmployeeCorner links={employee} mobile onNavigate={() => setOpen(false)} />
            </div>
          )}
          <div className="menu-item" style={{ "--i": items.length + 1 } as CSSProperties}>
            <Link
              href={cta.href}
              onClick={() => setOpen(false)}
              className="sig-cta-pill mt-4 flex min-h-12 items-center justify-center gap-2 rounded-full font-semibold"
            >
              <span>{cta.label}</span>
              <span aria-hidden="true" className="rtl:-scale-x-100">↗</span>
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}

export default MobileMenu;
