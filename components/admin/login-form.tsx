"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { localePath, type Locale } from "@/lib/i18n";
import { csrfToken } from "./client";
import { adminStrings } from "./strings";

type Options = { password: boolean; sso: boolean; setupRequired: boolean };
type Phase = "checking" | "ready" | "unavailable";

const FIELD =
  "min-h-11 w-full rounded-control border border-line/50 bg-chrome px-3 text-ink placeholder:text-ink-3 focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus aria-invalid:border-invalid";

/**
 * /admin/login: email + password sign-in (and the company SSO button when it is configured).
 * Every sign-in problem, including the ones the API redirects back with (?error=…), is shown here.
 * Already signed in → straight to /admin.
 */
export function AdminLoginForm({ locale, initialError }: { locale: Locale; initialError: string | null }) {
  const t = adminStrings[locale].login;
  const [phase, setPhase] = useState<Phase>("checking");
  const [options, setOptions] = useState<Options | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(initialError && t.errors[initialError] ? initialError : null);
  const [missing, setMissing] = useState(false);
  const alertRef = useRef<HTMLParagraphElement>(null);
  const adminHome = localePath("/admin", locale);

  async function loadOptions(): Promise<boolean> {
    try {
      // Also issues the XSRF-TOKEN cookie the sign-in POST echoes back.
      const res = await fetch("/api/v1/auth/options", { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" } });
      if (!res.ok) throw new Error(String(res.status));
      setOptions((await res.json()) as Options);
      setPhase("ready");
      return true;
    } catch {
      setPhase("unavailable");
      return false;
    }
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const me = await fetch("/api/v1/admin/me", { credentials: "same-origin", cache: "no-store", headers: { Accept: "application/json" } });
        if (me.ok) {
          window.location.replace(adminHome);
          return;
        }
      } catch {
        // Fall through: the options call below reports an unreachable API.
      }
      if (!cancelled) await loadOptions();
    })();
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (error && phase === "ready") alertRef.current?.focus();
  }, [error, phase]);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (!email.trim() || !password) {
      setMissing(true);
      setError(null);
      return;
    }
    setMissing(false);
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/auth/password-login", {
        method: "POST",
        credentials: "same-origin",
        cache: "no-store",
        headers: { "Content-Type": "application/json", Accept: "application/json", "X-XSRF-TOKEN": csrfToken() },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      if (res.ok) {
        window.location.replace(adminHome);
        return;
      }
      const problem = (await res.json().catch(() => null)) as { code?: string } | null;
      if (res.status === 403) {
        // CSRF cookie missing or stale: fetch a fresh one, then ask the user to submit again.
        await loadOptions();
        setError("expired");
      } else {
        setError(problem?.code && t.errors[problem.code] ? problem.code : res.status >= 500 ? "unavailable" : "signin");
      }
      setPassword("");
    } catch {
      setError("unavailable");
    } finally {
      setBusy(false);
    }
  }

  const message = missing ? t.required : error ? t.errors[error] : options?.setupRequired ? t.errors.setupRequired : null;
  const fieldError = missing || error === "invalid";

  return (
    <div className="glass squircle w-full max-w-md rounded-card p-8">
      <h1 className="type-section">{t.title}</h1>
      {phase === "checking" && <p role="status" className="mt-5 text-ink-2">{t.checking}</p>}
      {phase === "unavailable" && (
        <p role="alert" className="mt-5 rounded-control border border-invalid bg-invalid/10 p-3 text-sm text-ink">{t.errors.unavailable}</p>
      )}
      {phase === "ready" && (
        <>
          <p className="mt-4 text-ink-2">{t.intro}</p>
          {message && (
            <p ref={alertRef} tabIndex={-1} id="login-error" role="alert"
              className="mt-5 rounded-control border border-invalid bg-invalid/10 p-3 text-sm text-ink focus:outline-none">
              {message}
            </p>
          )}
          <form noValidate onSubmit={submit} className="mt-6 space-y-5">
            <div className="space-y-2">
              <label htmlFor="admin-email" className="block text-sm font-semibold text-ink">{t.email}</label>
              <input id="admin-email" name="email" type="email" inputMode="email" autoComplete="username" dir="ltr" required
                value={email} onChange={(e) => setEmail(e.target.value)} disabled={busy} spellCheck={false}
                aria-invalid={fieldError || undefined} aria-describedby={message ? "login-error" : undefined}
                className={FIELD} />
            </div>
            <div className="space-y-2">
              <label htmlFor="admin-password" className="block text-sm font-semibold text-ink">{t.password}</label>
              <div className="flex gap-2">
                <input id="admin-password" name="password" type={reveal ? "text" : "password"} autoComplete="current-password" dir="ltr" required
                  value={password} onChange={(e) => setPassword(e.target.value)} disabled={busy}
                  aria-invalid={fieldError || undefined} aria-describedby={message ? "login-error" : undefined}
                  className={FIELD} />
                <button type="button" onClick={() => setReveal((v) => !v)} aria-pressed={reveal} aria-controls="admin-password"
                  className="min-h-11 shrink-0 rounded-control border border-hairline px-3 text-sm text-ink-2 hover:text-ink">
                  {reveal ? t.hidePassword : t.showPassword}
                </button>
              </div>
            </div>
            <button type="submit" disabled={busy}
              className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-action px-6 font-semibold text-white shadow-action hover:bg-action-hover disabled:opacity-60">
              {busy ? t.submitting : t.submit}
            </button>
          </form>
          {options?.sso && (
            <>
              <p className="my-5 flex items-center gap-3 text-sm text-ink-3" aria-hidden="true">
                <span className="h-px flex-1 bg-hairline" />{t.or}<span className="h-px flex-1 bg-hairline" />
              </p>
              {/* Full navigation (not client routing): the API redirects to the company identity provider. */}
              <a href="/api/v1/auth/login"
                className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-hairline px-6 font-semibold text-ink hover:bg-white/5">
                {t.sso}
              </a>
            </>
          )}
        </>
      )}
    </div>
  );
}
