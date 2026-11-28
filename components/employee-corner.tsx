"use client";

import Link from "@/components/localized-link";
import { useEffect, useId, useRef, useState } from "react";
import { usePathname } from "next/navigation";

/** `portal` is null when EMPLOYEE_PORTAL_URL is not configured: the "Internal Login" item is then not rendered. */
export type EmployeeLinks = { title: string; internal: string; admin: string; portal: string | null };

export function EmployeeCorner({ links, mobile = false, onNavigate }: {
  links: EmployeeLinks; mobile?: boolean; onNavigate?: () => void;
}) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const id = useId();
  const path = usePathname();
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const dismiss = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open]);
  const close = () => { setOpen(false); onNavigate?.(); };
  const item = "flex min-h-11 items-center whitespace-nowrap rounded-control px-3 text-sm text-ink hover:bg-white/10";
  return <div ref={root} className="relative" onBlur={e => {
    if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
  }} onKeyDown={e => {
    if (e.key === "Escape" && open) {
      e.stopPropagation();
      setOpen(false);
      trigger.current?.focus();
    }
  }}>
    <button ref={trigger} type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}
      className={mobile
        ? "flex min-h-12 w-full items-center justify-between gap-1 border-t border-hairline text-lg text-ink-2 hover:text-ink"
        : "inline-flex min-h-11 items-center gap-1 whitespace-nowrap rounded-full px-3 text-sm font-semibold text-ink hover:bg-white/10"}>
      {links.title}
      <svg aria-hidden="true" viewBox="0 0 16 16" className={`size-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}>
        <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </button>
    <div id={id} hidden={!open} className={mobile ? "ps-3" : "absolute end-0 top-full z-50 mt-2 min-w-44 rounded-control border border-hairline bg-chrome p-1 shadow-panel"}>
      {links.portal && <a href={links.portal} className={item} onClick={close}>{links.internal}</a>}
      <Link href="/admin/login" className={item} onClick={close}>{links.admin}</Link>
    </div>
  </div>;
}
