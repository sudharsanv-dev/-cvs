"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "@/components/localized-link";

export interface SearchEntryItem {
  title: string;
  description: string;
  href: string;
  category: "pages" | "services" | "industries" | "insights";
}

export interface SearchStrings {
  openLabel: string;
  title: string;
  placeholder: string;
  closeLabel: string;
  noResults: string;
  clearLabel: string;
  resultsCount: string;
  categories: {
    pages: string;
    services: string;
    industries: string;
    insights: string;
  };
}

/**
 * Accessible client-side site search dialog (no backend API, no new dependencies).
 * Searches across preloaded nav pages, 6 Oracle Fusion HCM services, industries, and insights.
 * Supports Esc to close, full focus trap while open, and arrow-key navigation across results.
 */
export function SearchDialog({
  items,
  strings,
}: {
  items: SearchEntryItem[];
  strings: SearchStrings;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);

  const dialogId = useId();
  const titleId = useId();
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const resultRefs = useRef<(HTMLAnchorElement | null)[]>([]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 8);
    const terms = q.split(/\s+/).filter(Boolean);
    return items.filter((item) => {
      const hay = `${item.title} ${item.description} ${strings.categories[item.category]}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [items, query, strings.categories]);

  const grouped = useMemo(() => {
    const order: SearchEntryItem["category"][] = ["services", "pages", "industries", "insights"];
    return order
      .map((cat) => ({
        category: cat,
        label: strings.categories[cat],
        entries: filtered.filter((item) => item.category === cat),
      }))
      .filter((g) => g.entries.length > 0);
  }, [filtered, strings.categories]);

  const closeDialog = () => {
    setOpen(false);
    setActiveIndex(-1);
    requestAnimationFrame(() => triggerRef.current?.focus());
  };

  // Viewport-level modal: the dialog is portalled to <body> (the header's transform would otherwise
  // trap position:fixed inside the header) and everything else is inert until it closes.
  useEffect(() => {
    if (!open) return;
    const dialog = document.getElementById(dialogId);
    const others = Array.from(document.body.children).filter((el) => el !== dialog && !el.contains(dialog)) as HTMLElement[];
    const changed = others.filter((el) => !el.inert);
    changed.forEach((el) => { el.inert = true; });
    return () => changed.forEach((el) => { el.inert = false; });
  }, [open, dialogId]);

  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => inputRef.current?.focus());

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeDialog();
        return;
      }

      if (e.key === "Tab" && panelRef.current) {
        const focusables = [...panelRef.current.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])',
        )];
        if (focusables.length === 0) return;
        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open]);

  const flatResults = useMemo(() => grouped.flatMap((g) => g.entries), [grouped]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (flatResults.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = (activeIndex + 1) % flatResults.length;
      setActiveIndex(next);
      resultRefs.current[next]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      const prev = activeIndex <= 0 ? flatResults.length - 1 : activeIndex - 1;
      setActiveIndex(prev);
      resultRefs.current[prev]?.focus();
    }
  };

  const handleResultKeyDown = (index: number, e: React.KeyboardEvent<HTMLAnchorElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      const next = (index + 1) % flatResults.length;
      setActiveIndex(next);
      resultRefs.current[next]?.focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (index === 0) {
        setActiveIndex(-1);
        inputRef.current?.focus();
      } else {
        const prev = index - 1;
        setActiveIndex(prev);
        resultRefs.current[prev]?.focus();
      }
    }
  };

  let runningIndex = 0;

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? dialogId : undefined}
        aria-label={strings.openLabel}
        className="inline-flex size-11 items-center justify-center rounded-full border border-transparent text-[#EAF2FF] transition-colors hover:border-[rgb(86_170_255/0.35)] hover:bg-white/[0.06] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#56B8FF]"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5"
        >
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
      </button>

      {open && createPortal(
        <div
          id={dialogId}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-50 flex items-start justify-center bg-[#040B14]/75 px-4 pt-20 backdrop-blur-md sm:pt-24"
          onClick={(e) => {
            if (e.target === e.currentTarget) closeDialog();
          }}
        >
          <div
            ref={panelRef}
            className="w-full max-w-2xl overflow-hidden rounded-[20px] border border-[rgb(86_170_255/0.35)] bg-[#0F1C2E]/95 shadow-[0_24px_64px_-12px_rgba(0,0,0,0.85),0_0_32px_-8px_rgba(0,139,255,0.28)] backdrop-blur-2xl"
          >
            <div className="flex items-center gap-3 border-b border-[rgb(86_170_255/0.2)] px-4 py-3.5">
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="size-5 shrink-0 text-[#56B8FF]"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
              <h2 id={titleId} className="sr-only">
                {strings.title}
              </h2>
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActiveIndex(-1);
                }}
                onKeyDown={handleInputKeyDown}
                placeholder={strings.placeholder}
                aria-label={strings.title}
                className="min-w-0 flex-1 bg-transparent text-base text-[#EAF2FF] placeholder:text-[#A9C2E3]/70 rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#56B8FF]"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery("");
                    inputRef.current?.focus();
                  }}
                  aria-label={strings.clearLabel}
                  className="inline-flex min-h-9 items-center rounded-full border border-[rgb(86_170_255/0.3)] px-2.5 text-xs font-medium text-[#A9C2E3] hover:text-white"
                >
                  {strings.clearLabel}
                </button>
              )}
              <button
                type="button"
                onClick={closeDialog}
                aria-label={strings.closeLabel}
                className="inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-[rgb(86_170_255/0.25)] text-[#EAF2FF] hover:bg-white/10"
              >
                <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="size-5">
                  <path d="M6 6l12 12M18 6L6 18" />
                </svg>
              </button>
            </div>

            <div className="max-h-[60dvh] overflow-y-auto px-4 py-3" aria-live="polite">
              <p className="sr-only">
                {strings.resultsCount.replace("{count}", String(flatResults.length))}
              </p>

              {flatResults.length === 0 ? (
                <p className="py-8 text-center text-sm text-[#A9C2E3]">{strings.noResults}</p>
              ) : (
                <div className="space-y-4 py-1">
                  {grouped.map((group) => (
                    <div key={group.category}>
                      <h3 className="px-2 pb-1.5 text-xs font-semibold tracking-wider text-[#56B8FF] uppercase">
                        {group.label}
                      </h3>
                      <ul className="space-y-1">
                        {group.entries.map((item) => {
                          const idx = runningIndex++;
                          return (
                            <li key={`${item.category}:${item.href}:${item.title}`}>
                              <Link
                                ref={(el) => {
                                  resultRefs.current[idx] = el;
                                }}
                                href={item.href}
                                onClick={closeDialog}
                                onKeyDown={(e) => handleResultKeyDown(idx, e)}
                                className="flex items-start justify-between gap-3 rounded-[14px] border border-transparent px-3 py-2.5 transition-colors hover:border-[rgb(86_170_255/0.35)] hover:bg-white/[0.06] focus-visible:border-[#56B8FF] focus-visible:bg-white/[0.08] focus-visible:outline-none"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-semibold text-[#EAF2FF]">{item.title}</div>
                                  <div className="mt-0.5 line-clamp-1 text-xs text-[rgb(234_242_255/0.78)]">
                                    {item.description}
                                  </div>
                                </div>
                                <span aria-hidden="true" className="shrink-0 text-sm text-[#56B8FF] rtl:rotate-180">
                                  →
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

export default SearchDialog;
