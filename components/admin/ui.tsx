/** Small shared building blocks for the admin settings views (Signature Blue: glass cards, blue pill buttons). */
import type { ReactNode } from "react";

export const FIELD =
  "min-h-11 w-full rounded-control border border-line/50 bg-chrome px-3 text-ink placeholder:text-ink-3 focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus disabled:opacity-60 aria-invalid:border-invalid";
export const PRIMARY =
  "inline-flex min-h-11 items-center justify-center rounded-full bg-action px-5 font-semibold text-white shadow-action hover:bg-action-hover disabled:opacity-60";
export const SECONDARY =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-hairline px-4 text-sm font-semibold text-ink hover:bg-white/5 disabled:opacity-50";

export function Card({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="glass glass-static squircle rounded-card p-6 md:p-8">
      <h2 id={id} className="text-xl font-semibold text-ink">{title}</h2>
      <div className="mt-5">{children}</div>
    </section>
  );
}

/** Result line under a form: errors are announced assertively, confirmations politely. */
export function Feedback({ error, ok, id }: { error?: string | null; ok?: string | null; id?: string }) {
  if (error) return <p id={id} role="alert" className="mt-4 rounded-control border border-invalid bg-invalid/10 p-3 text-sm text-ink">{error}</p>;
  if (ok) return <p id={id} role="status" className="mt-4 text-sm text-ink-2">{ok}</p>;
  return null;
}

export function Field({ id, label, hint, children }: { id: string; label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="block text-sm font-semibold text-ink">{label}</label>
      {children}
      {hint && <p id={`${id}-hint`} className="text-sm text-ink-3">{hint}</p>}
    </div>
  );
}
