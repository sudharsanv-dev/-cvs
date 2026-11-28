"use client";

import Link from "@/components/localized-link";
import { useEffect, useRef, type KeyboardEvent } from "react";
import { ChatView } from "@/components/assistant/chat-view";
import type { SiteContent } from "@/content";
import type { Locale } from "@/lib/i18n";

export type AssistantStrings = { ui: SiteContent["ui"]["assistant"] };

interface AssistantPanelProps extends AssistantStrings {
  locale: Locale;
  privacyNoticeVersion: string;
  isOpen: boolean;
  onClose: () => void;
}

/**
 * "Cloud Vantage Navigator": a single text chat that answers from the site's own content and
 * offers one-click navigation cards (lib/assistant/site-navigator.ts). No voice, no microphone,
 * no external AI service.
 */
export function AssistantPanel({ ui, locale, privacyNoticeVersion, isOpen, onClose }: AssistantPanelProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  // Escape closes; focus moves to the question field when the dialog opens.
  useEffect(() => {
    if (!isOpen) return;
    const input = panelRef.current?.querySelector<HTMLInputElement>("input[type=text]");
    (input ?? closeBtnRef.current)?.focus();
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, onClose]);

  // Keep Tab focus inside the open dialog.
  const trapFocus = (e: KeyboardEvent) => {
    if (e.key !== "Tab" || !panelRef.current) return;
    const focusable = Array.from(
      panelRef.current.querySelectorAll<HTMLElement>('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'),
    ).filter((el) => !el.closest("[hidden]") && !(el as HTMLButtonElement).disabled);
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey && document.activeElement === first) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && document.activeElement === last) {
      e.preventDefault();
      first.focus();
    }
  };

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-modal="true"
      aria-labelledby="assistant-panel-title"
      hidden={!isOpen}
      onKeyDown={trapFocus}
      className="assistant-panel fixed bottom-20 end-4 z-50 flex h-[580px] max-h-[84dvh] w-[calc(100vw-32px)] flex-col overflow-hidden rounded-card border border-hairline bg-raised/95 shadow-panel backdrop-blur-xl sm:end-6 sm:w-[410px]"
    >
      <div className="asst-head flex shrink-0 items-center justify-between border-b border-hairline bg-chrome/50 p-3.5">
        <div className="flex items-center gap-2">
          <span aria-hidden="true" className="size-2 rounded-full bg-accent-line" />
          <h2 id="assistant-panel-title" className="text-sm font-bold text-ink">
            {ui.title}
          </h2>
          <span className="rounded border border-action/30 bg-action/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-ink-2">
            {ui.badge}
          </span>
        </div>
        <button
          ref={closeBtnRef}
          type="button"
          onClick={onClose}
          aria-label={ui.close}
          className="flex size-9 cursor-pointer items-center justify-center rounded-full border border-transparent text-ink-3 transition-colors hover:border-hairline hover:bg-chrome hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      <p className="shrink-0 border-b border-hairline bg-chrome/30 px-3.5 py-1.5 text-[11px] leading-tight text-ink-3">
        {ui.privacyBefore}{" "}
        <Link href="/contact" className="text-link underline hover:text-ink">
          {ui.privacyLink}
        </Link>
        .
      </p>

      <div className="min-h-0 flex-1 overflow-hidden">
        <ChatView ui={ui} locale={locale} privacyNoticeVersion={privacyNoticeVersion} onNavigate={onClose} />
      </div>
    </div>
  );
}
