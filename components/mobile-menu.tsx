"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState, type CSSProperties } from "react";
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
  labels: { openMenu: string; closeMenu: string; mobileLabel: string };
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);

  // Close when the route changes
  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  // Close on Escape and return focus to the toggle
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
        className="inline-flex size-11 items-center justify-center rounded-full border border-hairline text-ink hover:bg-white/5"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="sr-only">{open ? labels.closeMenu : labels.openMenu}</span>
        <svg aria-hidden="true" viewBox="0 0 24 24" className="size-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 7h16M4 12h16M4 17h16" />}
        </svg>
      </button>

      {/* Solid panel (not glass: a nested backdrop blur can't reach the page). CSS settle-in on open. */}
      <div
        id={panelId}
        hidden={!open}
        className="menu-panel absolute inset-x-0 top-full mt-2 rounded-card border border-hairline bg-chrome shadow-panel"
      >
        <nav aria-label={labels.mobileLabel} className="max-h-[calc(100dvh-6rem)] overflow-y-auto px-5 py-4">
          <ul>
            {items.map((item, index) => {
              const current = pathname === item.href || pathname.startsWith(item.href + "/");
              return (
                <li
                  key={item.href}
                  className="menu-item border-b border-hairline last:border-b-0"
                  style={{ "--i": index } as CSSProperties}
                >
                  <Link
                    href={item.href}
                    aria-current={current ? "page" : undefined}
                    onClick={() => setOpen(false)}
                    className={`flex min-h-12 items-center text-lg ${current ? "text-ink font-semibold" : "text-ink-2"} hover:text-ink`}
                  >
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          {open && <EmployeeCorner links={employee} mobile onNavigate={() => setOpen(false)} />}
          <div className="menu-item" style={{ "--i": items.length } as CSSProperties}>
            <Link
              href={cta.href}
              onClick={() => setOpen(false)}
              className="mt-4 flex min-h-12 items-center justify-center rounded-full bg-action font-semibold text-white shadow-action hover:bg-action-hover"
            >
              {cta.label}
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}

export default MobileMenu;
