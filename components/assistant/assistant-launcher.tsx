"use client";

import "./assistant.css";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { AssistantPanel, type AssistantStrings } from "@/components/assistant/assistant-panel";
import { RobotIcon } from "@/components/assistant/robot-icon";
import type { Locale } from "@/lib/i18n";

/**
 * Floating "Ask Cloud Vantage" button. The panel is created on first open and then kept
 * mounted (hidden when closed), so the conversation survives closing the panel, page
 * navigation and switching language. It closes itself when a link inside it changes page.
 */
export function AssistantLauncher(props: AssistantStrings & { locale: Locale; privacyNoticeVersion: string }) {
  const { ui } = props;
  const [isOpen, setIsOpen] = useState(false);
  const [created, setCreated] = useState(false);
  const launcherBtnRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const hidden = pathname.startsWith("/admin"); // not on the private staff inbox

  // A link in the chat navigated: show the new page (the conversation is kept).
  useEffect(() => {
    setIsOpen(false);
  }, [pathname]);

  const toggle = () => {
    setCreated(true);
    setIsOpen((v) => !v);
  };

  const handleClose = useCallback(() => {
    setIsOpen(false);
    requestAnimationFrame(() => launcherBtnRef.current?.focus());
  }, []);

  if (hidden) return null;

  return (
    <>
      <div className="fixed bottom-5 end-4 z-40 sm:end-6">
        <button
          ref={launcherBtnRef}
          type="button"
          onClick={toggle}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-label={isOpen ? ui.launcherCloseLabel : ui.launcherOpenLabel}
          className="assistant-launch group relative flex min-h-11 cursor-pointer items-center gap-2.5 rounded-full bg-action px-4 py-2.5 text-white shadow-action transition-[background-color,scale] duration-300 hover:scale-105 hover:bg-action-hover focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-focus active:scale-95"
        >
          <span className="flex size-6 items-center justify-center">
            <RobotIcon className="size-7 overflow-visible" />
          </span>
          <span className="sr-only text-sm font-semibold tracking-tight sm:not-sr-only">{ui.launcher}</span>
          <span aria-hidden="true" className="assistant-dot absolute -end-0.5 -top-0.5 size-2 rounded-full bg-accent-line" />
        </button>
      </div>

      {created && <AssistantPanel {...props} isOpen={isOpen} onClose={handleClose} />}
    </>
  );
}

export default AssistantLauncher;
