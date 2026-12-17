"use client";

import Link from "@/components/localized-link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { SiteContent } from "@/content";
import { generateIdempotencyKey } from "@/lib/inquiry";

type Strings = SiteContent["careers"]["apply"];

const MAX_CV = 5 * 1024 * 1024;
// Idempotency keys of uploads still in flight, per role. If the dialog is closed and reopened while an
// upload is running, the next attempt reuses the key, so the API replays or refuses instead of storing
// a second application.
const inFlightKeys = new Map<string, string>();
const LINKEDIN = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/\S*$/i;

/**
 * On-site job application (native <dialog>: focus stays inside, Escape closes, focus returns
 * to the Apply button). Sends multipart form data + CV to POST /api/v1/careers/apply, which
 * stores it and emails recruiting with the CV attached. Retries reuse the idempotency key,
 * so a double submit never creates two applications.
 */
const FIELDS = ["name", "email", "linkedin", "cv", "privacy"] as const;
type Field = (typeof FIELDS)[number];

export function ApplyDialog({
  job,
  strings: t,
  privacyNoticeVersion,
  onClose,
}: {
  job: { slug: string; title: string };
  strings: Strings;
  privacyNoticeVersion: string;
  onClose: () => void;
}) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const keyRef = useRef<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Field-level problems, in form order; shown as a linked summary (same pattern as the Contact form).
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<Field, string>>>({});
  const summaryRef = useRef<HTMLDivElement>(null);
  const fid = (f: Field) => `${id}-${f}`;
  const invalid = (f: Field) => (fieldErrors[f] ? { "aria-invalid": true, "aria-describedby": `${fid(f)}-error` } : {});
  const fieldError = (f: Field) => fieldErrors[f] && <p id={`${fid(f)}-error`} className="mt-1 text-sm text-invalid">{fieldErrors[f]}</p>;
  const showFieldErrors = (errs: Partial<Record<Field, string>>) => {
    setError(null);
    setFieldErrors(errs);
    setTimeout(() => summaryRef.current?.focus(), 50);
  };
  const [sending, setSending] = useState(false);
  const [reference, setReference] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const data = new FormData(form);
    const cv = data.get("resume");
    const name = String(data.get("candidateName") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const linkedin = String(data.get("linkedinUrl") ?? "").trim();
    const errs: Partial<Record<Field, string>> = {};
    if (!name) errs.name = t.errors.name;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errs.email = t.errors.email;
    if (linkedin && !LINKEDIN.test(linkedin)) errs.linkedin = t.errors.linkedin;
    if (!(cv instanceof File) || cv.size === 0) errs.cv = t.errors.resume;
    else if (!/\.(pdf|docx)$/i.test(cv.name)) errs.cv = t.errors.resumeType;
    else if (cv.size > MAX_CV) errs.cv = t.errors.resumeSize;
    if (data.get("privacy") !== "on") errs.privacy = t.errors.privacy;
    if (Object.keys(errs).length) return showFieldErrors(errs);
    setFieldErrors({});

    data.delete("privacy");
    data.set("privacyAccepted", "true");
    data.set("privacyNoticeVersion", privacyNoticeVersion);
    data.set("jobSlug", job.slug);
    data.set("sourcePath", location.pathname);
    setError(null);
    setSending(true);
    keyRef.current ??= inFlightKeys.get(job.slug) ?? generateIdempotencyKey();
    inFlightKeys.set(job.slug, keyRef.current);
    try {
      const res = await fetch("/api/v1/careers/apply", { method: "POST", headers: { "Idempotency-Key": keyRef.current }, body: data });
      if (res.status === 201) {
        setReference((await res.json()).applicationReference);
        return;
      }
      // API errors are problem+json; anything else (e.g. the site's proxy answering because the API
      // is down) means the application service could not be reached.
      const problem = /application\/problem\+json/i.test(res.headers.get("content-type") ?? "");
      if (res.status === 429) setError(t.errors.rateLimited);
      else if (res.status === 413) showFieldErrors({ cv: t.errors.resumeSize });
      else if (res.status === 422) {
        // The API answers 422 for three different reasons (problem+json detail): wrong CV type,
        // a closed/unknown position, or an idempotency key reused for a changed form (audit R-07).
        const detail = String(((await res.json().catch(() => null)) as { detail?: unknown } | null)?.detail ?? "");
        if (/\bCV\b/.test(detail)) showFieldErrors({ cv: t.errors.resumeType });
        else if (/unknown position/i.test(detail)) setError(t.errors.positionClosed);
        else {
          keyRef.current = null; // next attempt is a new submission
          setError(/different application/i.test(detail) ? t.errors.keyConflict : t.errors.server);
        }
      } else if (res.status >= 502 || (res.status >= 500 && !problem)) setError(t.errors.network);
      else setError(t.errors.server);
    } catch {
      // No response at all (offline, DNS, connection reset): the form and the key are kept for a retry.
      setError(t.errors.network);
    } finally {
      inFlightKeys.delete(job.slug);
      setSending(false);
    }
  };

  const input = "w-full rounded-control border border-ink-3/60 bg-chrome px-3 py-2.5 text-base text-ink focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus";
  const label = "mb-1.5 block text-sm font-semibold text-ink";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      // Escape must not close the dialog while the CV is uploading (the receipt would be lost).
      onCancel={(e) => { if (sending) e.preventDefault(); }}
      className="glass glass-static apply-dialog m-auto w-[min(36rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-card p-0 text-ink backdrop:bg-[#061834]/70 backdrop:backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-4 border-b border-hairline p-5">
        <div>
          <h2 id={`${id}-title`} className="text-lg font-semibold">{t.title}</h2>
          <p className="mt-1 text-sm text-ink-2">{job.title}</p>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          disabled={sending}
          aria-label={t.close}
          className="flex size-11 shrink-0 items-center justify-center rounded-full text-ink-3 hover:bg-chrome hover:text-ink"
        >
          <svg className="size-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>
      </div>

      {reference ? (
        <div role="status" className="space-y-3 p-5">
          <p>{t.success}</p>
          <p className="text-sm text-ink-2">
            {t.referenceLabel}: <span dir="ltr" className="select-all break-all font-mono text-ink">{reference}</span>
          </p>
          <button type="button" onClick={() => dialogRef.current?.close()} className="min-h-11 rounded-full bg-action px-5 font-semibold text-white hover:bg-action-hover">
            {t.close}
          </button>
        </div>
      ) : (
        <form onSubmit={submit} noValidate className="space-y-4 p-5" onChange={() => (keyRef.current = null)}>
          <p className="text-sm text-ink-2">{t.intro}</p>
          <div>
            <label htmlFor={`${id}-name`} className={label}>{t.name}</label>
            <input id={`${id}-name`} {...invalid("name")} name="candidateName" required maxLength={150} autoComplete="name" className={input} />
            {fieldError("name")}
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-email`} className={label}>{t.email}</label>
              <input id={`${id}-email`} {...invalid("email")} name="email" type="email" required maxLength={254} autoComplete="email" dir="ltr" className={input} />
              {fieldError("email")}
            </div>
            <div>
              <label htmlFor={`${id}-phone`} className={label}>{t.phone}</label>
              <input id={`${id}-phone`} name="phone" type="tel" maxLength={32} autoComplete="tel" dir="ltr" className={input} />
            </div>
          </div>
          <div>
            <label htmlFor={`${id}-linkedin`} className={label}>{t.linkedin}</label>
            <input id={`${id}-linkedin`} {...invalid("linkedin")} name="linkedinUrl" type="url" maxLength={255} autoComplete="url" dir="ltr" placeholder="https://www.linkedin.com/in/" className={input} />
            {fieldError("linkedin")}
          </div>
          <div>
            <label htmlFor={`${id}-cv`} className={label}>{t.resume}</label>
            <input
              id={`${id}-cv`}
              name="resume"
              type="file"
              required
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              aria-invalid={fieldErrors.cv ? true : undefined}
              aria-describedby={fieldErrors.cv ? `${id}-cv-error ${id}-cv-hint` : `${id}-cv-hint`}
              className="block w-full text-sm text-ink-2 file:me-3 file:min-h-11 file:rounded-full file:border-0 file:bg-chrome file:px-4 file:font-semibold file:text-ink hover:file:bg-white/10"
            />
            {fieldError("cv")}
            <p id={`${id}-cv-hint`} className="mt-1 text-xs text-ink-3">{t.resumeHint}</p>
          </div>
          <div>
            <label htmlFor={`${id}-notes`} className={label}>{t.notes}</label>
            <textarea id={`${id}-notes`} name="coverNotes" rows={3} maxLength={3000} dir="auto" className={input} />
          </div>
          {/* Honeypot: hidden from people, filled by bots */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <div>
          <label className="flex items-start gap-2 text-sm text-ink-2">
            <input id={fid("privacy")} {...invalid("privacy")} type="checkbox" name="privacy" required className="mt-1 size-4 shrink-0 accent-[var(--color-action)]" />
            <span>
              {t.consentBefore}{" "}
              {/* New tab: the dialog, its fields and the chosen CV stay open while the notice is read. */}
              <Link href="/privacy" target="_blank" rel="noopener" className="text-link underline hover:text-ink">
                {t.consentLink}<span aria-hidden="true" className="ms-0.5 inline-block text-xs rtl:-scale-x-100">↗</span><span className="sr-only"> {t.newTabHint}</span>
              </Link>{" "}
              {t.consentAfter}
            </span>
          </label>
          {fieldError("privacy")}
          </div>
          {Object.keys(fieldErrors).length > 0 && (
            <div ref={summaryRef} tabIndex={-1} role="alert" aria-labelledby={`${id}-summary-title`}
              className="rounded-control border border-invalid bg-invalid/10 p-4 focus:outline-none focus:ring-2 focus:ring-invalid">
              <h3 id={`${id}-summary-title`} className="text-base font-semibold text-invalid">{t.errors.summaryTitle}</h3>
              <p className="mt-1 text-xs text-ink-2">{t.errors.summaryDescription}</p>
              <ul className="mt-2 list-disc space-y-1 ps-5 text-sm text-invalid">
                {FIELDS.filter((f) => fieldErrors[f]).map((f) => (
                  <li key={f}>
                    <a href={`#${fid(f)}`} className="underline hover:text-ink" onClick={(e) => { e.preventDefault(); document.getElementById(fid(f))?.focus(); }}>
                      {fieldErrors[f]}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {error && (
            <p role="alert" className="rounded-control border border-invalid bg-invalid/10 p-3 text-sm text-ink">{error}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={sending} className="min-h-11 rounded-full bg-action px-6 font-semibold text-white shadow-action hover:bg-action-hover disabled:opacity-60">
              {sending ? t.sending : t.submit}
            </button>
            <button type="button" onClick={() => dialogRef.current?.close()} disabled={sending} className="min-h-11 rounded-full border border-hairline px-5 hover:bg-white/5 disabled:opacity-60">
              {t.cancel}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}

export default ApplyDialog;
