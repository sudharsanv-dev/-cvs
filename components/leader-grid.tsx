"use client";

// Plain <img>: next/image adds inline style attributes, which the strict CSP blocks.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Leader } from "@/content/site";

/**
 * Leadership cards (About page): round portrait, name, role and a profile button (styles: app/about/about.css).
 * Clicking "Read more" opens a focused profile dialog styled to match the site's dark royal aesthetic.
 */
export function LeaderGrid({
  className = "",
  leaders,
  labels,
  companyLinkedin,
}: {
  className?: string;
  leaders: readonly Leader[];
  labels: { readMore: string; readMoreAbout: string; closeProfile: string; linkedin: string; linkedinCompany: string };
  /** Company LinkedIn page: linked (and labelled as the company page) when a leader has no personal profile URL. */
  companyLinkedin?: string;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const lastActiveElement = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const selectedLeader: Leader | undefined = leaders.find((l) => l.id === selectedId);
  const linkedinHref = selectedLeader?.linkedin ?? companyLinkedin;
  const linkedinLabel = selectedLeader?.linkedin
    ? labels.linkedin.replace("{name}", selectedLeader.name)
    : labels.linkedinCompany;

  const openModal = (id: string) => {
    lastActiveElement.current = triggerRefs.current[id] || (document.activeElement as HTMLElement);
    setSelectedId(id);
  };

  const closeModal = useCallback(() => {
    setSelectedId(null);
    // Restore focus to the exact "Read more" button that opened the dialog
    setTimeout(() => {
      lastActiveElement.current?.focus();
    }, 0);
  }, []);

  // Keyboard navigation (Escape to close), focus trapping, and scroll lock
  useEffect(() => {
    if (!selectedId) return;

    // Move initial focus to the close button inside the modal
    const focusTimer = setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 30);

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeModal();
      }
    };

    // Preserve scroll position while preventing background scroll
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    window.addEventListener("keydown", handleGlobalKeyDown);

    return () => {
      clearTimeout(focusTimer);
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleGlobalKeyDown);
    };
  }, [selectedId, closeModal]);

  // Trap focus within the dialog when open
  const handleDialogKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Tab") {
      if (!dialogRef.current) return;
      const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey) {
        if (document.activeElement === first) {
          e.preventDefault();
          last.focus();
        }
      } else {
        if (document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }
  };

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      closeModal();
    }
  };

  return (
    <>
      <ul className={`leader-cards ${className}`}>
        {leaders.map((leader) => (
          <li key={leader.id} className="leader-card" data-tilt="card">
            <span className="leader-card-shine" aria-hidden="true" />
            <div className="leader-card-photo">
              <img src={leader.image} alt="" width="160" height="160" loading="lazy" decoding="async" className="absolute inset-0 size-full object-cover object-top" />
            </div>
            <div className="leader-card-body">
              <h3 dir="auto">{leader.name}</h3>
              <p>{leader.role}</p>
              <button
                type="button"
                ref={(el) => { triggerRefs.current[leader.id] = el; }}
                onClick={() => openModal(leader.id)}
                aria-haspopup="dialog"
                aria-expanded={selectedId === leader.id}
                aria-label={labels.readMoreAbout.replace("{name}", leader.name)}
                className="leader-card-link"
              >
                {labels.readMore} <span aria-hidden="true" className="leader-card-arrow">↗</span>
              </button>
            </div>
          </li>
        ))}
      </ul>

      {/* Modal Dialog: portalled to <body> so no page stacking context (isolation, transforms) can put the header above its backdrop. */}
      {selectedLeader && createPortal(
        <div
          role="presentation"
          onClick={handleBackdropClick}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-canvas/75 backdrop-blur-md"
        >
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="leader-dialog-title"
            aria-describedby="leader-dialog-role"
            onKeyDown={handleDialogKeyDown}
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-[92vw] sm:max-w-[540px] md:max-w-[760px] h-[82vh] max-h-[600px] md:h-[490px] md:max-h-[88vh] bg-raised/95 text-ink rounded-card shadow-panel border border-hairline flex flex-col md:flex-row overflow-hidden backdrop-blur-xl"
          >
            {/* Close Button in top-right corner */}
            <button
              ref={closeButtonRef}
              type="button"
              onClick={closeModal}
              aria-label={labels.closeProfile}
              className="absolute top-3 end-3 sm:top-4 sm:end-4 z-20 size-9 sm:size-10 rounded-full flex items-center justify-center text-ink-3 hover:text-ink bg-chrome/60 hover:bg-chrome border border-hairline transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus cursor-pointer"
            >
              <svg
                className="size-4 sm:size-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>

            {/* Portrait Panel (left on desktop, top on mobile) */}
            <div className="w-full md:w-[260px] bg-chrome/40 border-b md:border-b-0 md:border-e border-hairline flex items-center justify-center p-4 sm:p-6 md:p-8 shrink-0">
              <div className="relative size-24 sm:size-28 md:size-36 rounded-full overflow-hidden ring-1 ring-hairline ring-offset-4 sm:ring-offset-[6px] ring-offset-chrome/60 bg-chrome shadow-panel">
                <img
                  src={selectedLeader.image}
                  alt={selectedLeader.name}
                  width="160"
                  height="160"
                  className="absolute inset-0 size-full object-cover"
                  loading="eager"
                />
              </div>
            </div>

            {/* Details Panel (right on desktop, bottom on mobile) */}
            <div className="flex-1 min-w-0 p-5 sm:p-7 md:p-8 flex flex-col justify-between text-start overflow-hidden">
              {/* Header section: Name & Role */}
              <div className="shrink-0 pe-8">
                <h2
                  id="leader-dialog-title"
                  dir="auto"
                  className="text-xl sm:text-2xl md:text-[1.65rem] font-bold text-ink tracking-tight leading-tight"
                >
                  {selectedLeader.name}
                </h2>
                <p
                  id="leader-dialog-role"
                  className="mt-1 text-xs sm:text-sm font-semibold tracking-wider text-link uppercase break-words"
                >
                  {selectedLeader.role}
                </p>
                <div className="my-2.5 sm:my-3 h-0.5 w-10 rounded-full bg-accent-line" aria-hidden="true" />
              </div>

              {/* Middle section: Biography (scrollable) */}
              <div className="flex-1 min-h-0 overflow-y-auto pe-2 my-2 text-ink-2 text-sm sm:text-[0.95rem] leading-relaxed space-y-3">
                <p>{selectedLeader.bio}</p>
              </div>

              {/* Footer section: LinkedIn */}
              {linkedinHref && (
                <div className="mt-2 pt-2.5 sm:mt-3 sm:pt-3 border-t border-hairline flex items-center shrink-0">
                  <a
                    href={linkedinHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={linkedinLabel}
                    className="inline-flex size-8 sm:size-9 items-center justify-center rounded-full bg-chrome text-ink-2 hover:bg-action hover:text-white border border-hairline transition-all duration-200 text-xs sm:text-sm font-bold shadow-xs focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                  >
                    {/* Visible "in" is the LinkedIn logo text; the full name is the sr-only label (WCAG 2.5.3). */}
                    <span aria-hidden="true">in</span>
                    <span className="sr-only">{linkedinLabel}</span>
                  </a>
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

export default LeaderGrid;
