"use client";

// Plain <img>: next/image adds inline style attributes, which the strict CSP blocks.
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { Leader } from "@/content/site";

/**
 * Interactive Leadership Spotlight (About page):
 * Left 64% featured leader stage (fluted blue-glass portrait bay + role, name and "View Profile" modal CTA)
 * paired with a 36% four-row directory selector on desktop (stacked directory-first on <=900px mobile).
 * Row clicks update only the spotlight in place; only "View Profile" opens the existing profile dialog.
 */
function ArrowUpRightIcon({ className }: { className: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 11.5 11.5 4.5" />
      <path d="M5.5 4.5h6v6" />
    </svg>
  );
}

export function LeaderGrid({
  className = "",
  leaders,
  labels,
  companyLinkedin,
  directoryLabel,
}: {
  className?: string;
  leaders: readonly Leader[];
  labels: { readMore: string; readMoreAbout: string; closeProfile: string; linkedin: string; linkedinCompany: string };
  /** Company LinkedIn page: linked (and labelled as the company page) when a leader has no personal profile URL. */
  companyLinkedin?: string;
  directoryLabel?: string;
}) {
  const [featuredId, setFeaturedId] = useState<string>(() => leaders[0]?.id ?? "");
  const [modalLeaderId, setModalLeaderId] = useState<string | null>(null);
  const viewProfileRef = useRef<HTMLButtonElement | null>(null);
  const lastActiveElement = useRef<HTMLElement | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const activeLeader = leaders.find((l) => l.id === featuredId) ?? leaders[0];
  const modalLeader: Leader | undefined = leaders.find((l) => l.id === modalLeaderId);
  const linkedinHref = modalLeader?.linkedin ?? companyLinkedin;
  const linkedinLabel = modalLeader?.linkedin
    ? labels.linkedin.replace("{name}", modalLeader.name)
    : labels.linkedinCompany;

  const openModal = (id: string) => {
    lastActiveElement.current = viewProfileRef.current || (document.activeElement as HTMLElement);
    setModalLeaderId(id);
  };

  const closeModal = useCallback(() => {
    setModalLeaderId(null);
    // Restore focus to the exact "View Profile" button that opened the dialog
    setTimeout(() => {
      lastActiveElement.current?.focus();
    }, 0);
  }, []);

  // Keyboard navigation (Escape to close), focus trapping, and scroll lock
  useEffect(() => {
    if (!modalLeaderId) return;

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
  }, [modalLeaderId, closeModal]);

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
      <div className={`leader-spotlight-layout ${className}`}>
        {activeLeader && (
          <article id="leader-spotlight" className="leader-spotlight" data-leader={activeLeader.id}>
            <div className="leader-spotlight-stage" aria-hidden="true">
              <div className="leader-spotlight-flutes" />
              <div className="leader-spotlight-ring">
                <img
                  src={activeLeader.image}
                  alt=""
                  width={220}
                  height={220}
                  decoding="async"
                  className="leader-spotlight-img"
                />
              </div>
            </div>
            <div className="leader-spotlight-body">
              <p className="leader-spotlight-role" dir="auto">{activeLeader.role}</p>
              <h3 className="leader-spotlight-name" dir="auto">{activeLeader.name}</h3>
              <button
                type="button"
                ref={viewProfileRef}
                onClick={() => openModal(activeLeader.id)}
                aria-haspopup="dialog"
                aria-expanded={modalLeaderId === activeLeader.id}
                aria-label={labels.readMoreAbout.replace("{name}", activeLeader.name)}
                className="leader-profile-btn"
              >
                <span>{labels.readMore}</span>
                <ArrowUpRightIcon className="leader-card-arrow" />
              </button>
            </div>
          </article>
        )}

        <ul className="leader-directory" aria-label={directoryLabel}>
          {leaders.map((leader) => {
            const isSelected = leader.id === activeLeader?.id;
            return (
              <li key={leader.id} className="leader-dir-item">
                <button
                  type="button"
                  aria-pressed={isSelected}
                  aria-controls="leader-spotlight"
                  onClick={() => setFeaturedId(leader.id)}
                  className="leader-dir-btn"
                >
                  <span className="leader-dir-thumb" aria-hidden="true">
                    <img
                      src={leader.image}
                      alt=""
                      width={56}
                      height={56}
                      loading="lazy"
                      decoding="async"
                    />
                  </span>
                  <span className="leader-dir-copy">
                    <strong dir="auto">{leader.name}</strong>
                    <span dir="auto">{leader.role}</span>
                  </span>
                  <ArrowUpRightIcon className="leader-dir-arrow" />
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      {/* Modal Dialog: portalled to <body> so no page stacking context (isolation, transforms) can put the header above its backdrop. */}
      {modalLeader && createPortal(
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
            className="glass glass-static relative w-full max-w-[92vw] sm:max-w-[540px] md:max-w-[760px] h-[min(600px,82dvh)] md:h-[min(490px,88dvh)] text-ink rounded-card flex flex-col md:flex-row overflow-hidden"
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
                  src={modalLeader.image}
                  alt={modalLeader.name}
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
                  {modalLeader.name}
                </h2>
                <p
                  id="leader-dialog-role"
                  className="mt-1 text-xs sm:text-sm font-semibold tracking-wider text-link uppercase break-words"
                >
                  {modalLeader.role}
                </p>
                <div className="my-2.5 sm:my-3 h-0.5 w-10 rounded-full bg-accent-line" aria-hidden="true" />
              </div>

              {/* Middle section: Biography (scrollable) */}
              <div className="flex-1 min-h-0 overflow-y-auto pe-2 my-2 text-ink-2 text-sm sm:text-[0.95rem] leading-relaxed space-y-3">
                <p>{modalLeader.bio}</p>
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
