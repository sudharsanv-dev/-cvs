"use client";

import Link from "@/components/localized-link";
import { usePathname } from "next/navigation";
import { stripLocale } from "@/lib/i18n";
import { useEffect, useId, useRef, useState } from "react";
import type { NavItem } from "@/content/site";
import { EmployeeCorner, type EmployeeLinks } from "./employee-corner";

export function MobileMenu({
  items,
  cta,
  labels,
  employee,
}: {
  items: NavItem[];
  cta: NavItem;
  employee: EmployeeLinks;
  labels: {
    openMenu: string;
    closeMenu: string;
    mobileLabel: string;
  };
}) {
  const [open, setOpen] = useState(false);
  const pathname = stripLocale(usePathname());
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setOpen(false);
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
    <div
      className="xl:hidden"
      onBlur={(e) => {
        // Focus moved to a control outside the menu (e.g. Tab past the last link): close it.
        if (open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget as Node)) setOpen(false);
      }}
    >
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
        className="menu-panel absolute inset-x-4 top-full mt-2 rounded-[20px] border border-[rgb(135_206_255/0.3)] bg-[#06182e]/88 backdrop-blur-2xl shadow-panel"
      >
        <nav aria-label={labels.mobileLabel} className="max-h-[calc(100dvh-6rem)] overflow-y-auto px-5 py-4">
          <ul>
            {items.map((item, index) => {
              const current = pathname === item.href || pathname.startsWith(item.href + "/");

              return (
                <li
                  key={item.href}
                  className="menu-item border-b border-[rgb(86_170_255/0.16)] last:border-b-0"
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
                  </div>
                </li>
              );
            })}
          </ul>
          {open && (
            <div className="menu-item menu-item-tail">
              <EmployeeCorner links={employee} mobile onNavigate={() => setOpen(false)} />
            </div>
          )}
          <div className="menu-item menu-item-tail menu-item-last">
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
