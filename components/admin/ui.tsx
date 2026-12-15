/** Small shared building blocks for the admin settings views (Signature Blue: glass cards, blue pill buttons). */
import type { ReactNode } from "react";

export const FIELD =
  "min-h-11 w-full rounded-xl border border-blue-200/20 bg-[#061834]/85 px-3.5 text-ink placeholder:text-ink-3 transition-colors focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-60 aria-invalid:border-invalid";
export const PRIMARY =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-[var(--sig-pill-active-border)] bg-[linear-gradient(180deg,#217BF4_0%,#1158C2_100%)] px-5 font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.36),0_8px_22px_-8px_rgb(30_116_232/0.65)] transition-all hover:brightness-110 disabled:opacity-60";
export const SECONDARY =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-white/15 bg-[var(--sig-pill-bg)] px-4 text-sm font-semibold text-ink backdrop-blur-md transition-all hover:border-blue-300/35 hover:bg-white/10 disabled:opacity-50";

export function Card({ title, id, children }: { title: string; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="glass glass-static squircle rounded-card p-5 sm:p-7">
      <h2 id={id} className="text-xl font-semibold text-ink">{title}</h2>
      <div className="mt-4">{children}</div>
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
