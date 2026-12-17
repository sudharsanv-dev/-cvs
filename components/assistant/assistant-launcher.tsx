"use client";

import "./assistant.css";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AssistantPanel, type AssistantStrings } from "@/components/assistant/assistant-panel";
import { RobotIcon } from "@/components/assistant/robot-icon";
import { stripLocale, type Locale } from "@/lib/i18n";

/**
 * Floating "Ask Cloud Vantage" button. The panel is created on first open and then kept
 * mounted (hidden when closed), so the conversation survives closing the panel, page
 * navigation and switching language. It closes itself when a link inside it changes page.
 */
export function AssistantLauncher(props: AssistantStrings & { locale: Locale; privacyNoticeVersion: string }) {
  const { ui } = props;
  const [isOpen, setIsOpen] = useState(false);
  const [created, setCreated] = useState(false);
  const [compact, setCompact] = useState(false);
  const [obscured, setObscured] = useState(false);
  const launcherBtnRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const hidden = stripLocale(pathname).startsWith("/admin"); // not on the private staff inbox (/admin or /ar/admin)
  const isCompactRoute = /^\/(?:ar\/)?(?:careers$|services(?:\/|$)|industries(?:\/|$))/.test(pathname);

  // A link in the chat navigated: show the new page (the conversation is kept).
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  // Collapse to an unobtrusive circular icon near bottom forms/footer, and hide while modals or mobile nav occupy the screen.
  useEffect(() => {
    if (hidden) return;
    const targets = Array.from(document.querySelectorAll(".discovery-form, .ins-subscribe, footer"));
    const intersecting = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) intersecting.add(entry.target);
          else intersecting.delete(entry.target);
        }
        setCompact(intersecting.size > 0);
      },
      { threshold: 0.05 },
    );
    targets.forEach((el) => io.observe(el));

    const checkOverlays = () => {
      const hasExternalDialog = Array.from(document.querySelectorAll('dialog[open], [role="dialog"]')).some(
        (el) => !el.classList.contains("assistant-panel") && !(el as HTMLElement).hasAttribute("hidden"),
      );
      const hasOpenNavDrawer = !!document.querySelector('header [aria-expanded="true"]');
      setObscured(hasExternalDialog || hasOpenNavDrawer);
    };
    checkOverlays();
    const mo = new MutationObserver(checkOverlays);
    mo.observe(document.body, { attributes: true, childList: true, subtree: true, attributeFilter: ["open", "aria-expanded", "hidden"] });

    return () => {
      io.disconnect();
      mo.disconnect();
    };
  }, [hidden, pathname]);

  const toggle = () => {
    setCreated(true);
    setIsOpen((v) => !v);
  };

  const handleClose = useCallback(() => {
    setIsOpen(false);
    requestAnimationFrame(() => launcherBtnRef.current?.focus());
  }, []);

  if (hidden) return null;

  const isCompact = isCompactRoute || compact;
  const isMinimized = !isOpen && obscured;

  return (
    <>
      <div
        className={`assistant-launch-wrap fixed z-40 transition-all duration-300 ${
          isCompact ? "is-compact bottom-3 end-3 sm:bottom-4 sm:end-4" : "bottom-5 end-4 sm:end-6"
        } ${isMinimized ? "pointer-events-none scale-90 opacity-0" : "opacity-100"}`}
      >
        <button
          ref={launcherBtnRef}
          type="button"
          onClick={toggle}
          tabIndex={isMinimized ? -1 : undefined}
          aria-hidden={isMinimized || undefined}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-label={isOpen ? ui.launcherCloseLabel : ui.launcherOpenLabel}
          className={`assistant-launch group relative flex min-h-11 cursor-pointer items-center justify-center rounded-full bg-action text-white shadow-action transition-[background-color,scale,padding] duration-300 hover:scale-105 hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus active:scale-95 ${
            isCompact && !isOpen ? "size-11 p-0" : "gap-2.5 px-4 py-2.5"
          }`}
        >
          <span className="flex size-6 items-center justify-center">
            <RobotIcon className="size-7 overflow-visible" />
          </span>
          <span className={`asst-launch-label text-sm font-semibold tracking-tight ${isCompact && !isOpen ? "sr-only" : "sr-only sm:not-sr-only"}`}>
            {ui.launcher}
          </span>
          <span aria-hidden="true" className="assistant-dot absolute -end-0.5 -top-0.5 size-2 rounded-full bg-accent-line" />
        </button>
      </div>

      {created && <AssistantPanel {...props} isOpen={isOpen} onClose={handleClose} />}
    </>
  );
}

export default AssistantLauncher;
