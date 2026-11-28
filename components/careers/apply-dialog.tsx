"use client";

import Link from "@/components/localized-link";
import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import type { SiteContent } from "@/content";
import { generateIdempotencyKey } from "@/lib/inquiry";

type Strings = SiteContent["careers"]["apply"];

const MAX_CV = 5 * 1024 * 1024;
const LINKEDIN = /^https:\/\/([a-z]{2,3}\.)?linkedin\.com\/\S*$/i;

/**
 * On-site job application (native <dialog>: focus stays inside, Escape closes, focus returns
 * to the Apply button). Sends multipart form data + CV to POST /api/v1/careers/apply, which
 * stores it and emails recruiting with the CV attached. Retries reuse the idempotency key,
 * so a double submit never creates two applications.
 */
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
    if (!name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !(cv instanceof File) || cv.size === 0 || data.get("privacy") !== "on") {
      return setError(t.errors.required);
    }
    if (!/\.(pdf|docx)$/i.test(cv.name)) return setError(t.errors.resumeType);
    if (cv.size > MAX_CV) return setError(t.errors.resumeSize);
    if (linkedin && !LINKEDIN.test(linkedin)) return setError(t.errors.linkedin);

    data.delete("privacy");
    data.set("privacyAccepted", "true");
    data.set("privacyNoticeVersion", privacyNoticeVersion);
    data.set("jobSlug", job.slug);
    data.set("sourcePath", location.pathname);
    setError(null);
    setSending(true);
    keyRef.current ??= generateIdempotencyKey();
    try {
      const res = await fetch("/api/v1/careers/apply", { method: "POST", headers: { "Idempotency-Key": keyRef.current }, body: data });
      if (res.status === 201) {
        setReference((await res.json()).applicationReference);
        return;
      }
      if (res.status === 429) setError(t.errors.rateLimited);
      else if (res.status === 413) setError(t.errors.resumeSize);
      else if (res.status === 422) setError(t.errors.resumeType);
      else setError(t.errors.server);
    } catch {
      setError(t.errors.server);
    } finally {
      setSending(false);
    }
  };

  const input = "w-full rounded-control border border-line/50 bg-chrome px-3 py-2.5 text-base text-ink focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus";
  const label = "mb-1.5 block text-sm font-semibold text-ink";

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${id}-title`}
      onClose={onClose}
      className="apply-dialog m-auto w-[min(36rem,calc(100vw-2rem))] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-card border border-hairline bg-raised p-0 text-ink shadow-panel backdrop:bg-black/60"
    >
      <div className="flex items-start justify-between gap-4 border-b border-hairline p-5">
        <div>
          <h2 id={`${id}-title`} className="text-lg font-semibold">{t.title}</h2>
          <p className="mt-1 text-sm text-ink-2">{job.title}</p>
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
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
            <input id={`${id}-name`} name="candidateName" required maxLength={150} autoComplete="name" className={input} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-email`} className={label}>{t.email}</label>
              <input id={`${id}-email`} name="email" type="email" required maxLength={254} autoComplete="email" dir="ltr" className={input} />
            </div>
            <div>
              <label htmlFor={`${id}-phone`} className={label}>{t.phone}</label>
              <input id={`${id}-phone`} name="phone" type="tel" maxLength={32} autoComplete="tel" dir="ltr" className={input} />
            </div>
          </div>
          <div>
            <label htmlFor={`${id}-linkedin`} className={label}>{t.linkedin}</label>
            <input id={`${id}-linkedin`} name="linkedinUrl" type="url" maxLength={255} dir="ltr" placeholder="https://www.linkedin.com/in/" className={input} />
          </div>
          <div>
            <label htmlFor={`${id}-cv`} className={label}>{t.resume}</label>
            <input
              id={`${id}-cv`}
              name="resume"
              type="file"
              required
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              aria-describedby={`${id}-cv-hint`}
              className="block w-full text-sm text-ink-2 file:me-3 file:min-h-11 file:rounded-full file:border-0 file:bg-chrome file:px-4 file:font-semibold file:text-ink hover:file:bg-white/10"
            />
            <p id={`${id}-cv-hint`} className="mt-1 text-xs text-ink-3">{t.resumeHint}</p>
          </div>
          <div>
            <label htmlFor={`${id}-notes`} className={label}>{t.notes}</label>
            <textarea id={`${id}-notes`} name="coverNotes" rows={3} maxLength={3000} dir="auto" className={input} />
          </div>
          {/* Honeypot: hidden from people, filled by bots */}
          <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
          <label className="flex items-start gap-2 text-sm text-ink-2">
            <input type="checkbox" name="privacy" required className="mt-1 size-4 shrink-0 accent-[var(--color-action)]" />
            <span>
              {t.consentBefore}{" "}
              <Link href="/privacy" className="text-link underline hover:text-ink">{t.consentLink}</Link>{" "}
              {t.consentAfter}
            </span>
          </label>
          {error && (
            <p role="alert" className="rounded-control border border-invalid bg-invalid/10 p-3 text-sm text-ink">{error}</p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="submit" disabled={sending} className="min-h-11 rounded-full bg-action px-6 font-semibold text-white shadow-action hover:bg-action-hover disabled:opacity-60">
              {sending ? t.sending : t.submit}
            </button>
            <button type="button" onClick={() => dialogRef.current?.close()} className="min-h-11 rounded-full border border-hairline px-5 hover:bg-white/5">
              {t.cancel}
            </button>
          </div>
        </form>
      )}
    </dialog>
  );
}

export default ApplyDialog;
