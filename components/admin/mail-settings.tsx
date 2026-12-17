"use client";

import { useCallback, useEffect, useState } from "react";
import type { Locale } from "@/lib/i18n";
import { api } from "./client";
import { formatTime } from "./format";
import { adminStrings } from "./strings";
import { Card, Feedback, PRIMARY } from "./ui";

type MailStatus = {
  enabled: boolean; configured: boolean; host: string | null; port: number | null; authentication: boolean;
  starttls: boolean; starttlsRequired: boolean; from: string | null; companyInboxes: string[];
  pending: number; failed: number; skipped: number;
  lastSuccessAt: string | null; lastFailureAt: string | null; lastFailureCategory: string | null;
};
type TestOutcome = { sent: boolean; category: string | null; recipient: string | null };
type ReplayOutcome = { replayed: number };

/** Email delivery (ADMIN only; the API enforces it): SMTP readout without credentials, and a test email. */
export function MailSettings({ locale }: { locale: Locale }) {
  const t = adminStrings[locale];
  const m = t.mail;
  const [status, setStatus] = useState<MailStatus | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<{ ok?: string; error?: string } | null>(null);
  const [includeSkipped, setIncludeSkipped] = useState(false);
  const [replayResult, setReplayResult] = useState<{ ok?: string; error?: string } | null>(null);

  const load = useCallback(async (signal?: AbortSignal) => {
    try {
      const s = await api<MailStatus>("/mail/status", { signal });
      if (!signal?.aborted) setStatus(s);
    } catch (e) {
      if (!signal?.aborted) setError(e instanceof Error ? e.message : t.panel.tryAgain);
    }
  }, [t.panel.tryAgain]);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal);
    return () => controller.abort();
  }, [load]);

  async function sendTest() {
    setBusy(true);
    setResult(null);
    try {
      const outcome = await api<TestOutcome>("/mail/test", { method: "POST" });
      if (outcome.sent) setResult({ ok: m.sent });
      else if (outcome.category === "MAIL_DISABLED") setResult({ error: m.disabled });
      else setResult({ error: `${m.failedResult} ${m.categories[outcome.category ?? ""] ?? m.categories.DELIVERY_ERROR}` });
      await load();
    } catch (e) {
      setResult({ error: e instanceof Error ? e.message : t.panel.tryAgain });
    } finally {
      setBusy(false);
    }
  }

  async function replay() {
    setBusy(true);
    setReplayResult(null);
    try {
      const outcome = await api<ReplayOutcome>(`/mail/replay?includeSkipped=${includeSkipped}`, { method: "POST" });
      setReplayResult({ ok: `${m.replayDone} ${outcome.replayed}` });
      await load();
    } catch (e) {
      setReplayResult({ error: e instanceof Error ? e.message : t.panel.tryAgain });
    } finally {
      setBusy(false);
    }
  }

  const yesNo = (v: boolean) => (v ? m.yes : m.no);
  const rows: [string, string][] = status ? [
    [m.enabled, yesNo(status.enabled)],
    [m.configured, yesNo(status.configured)],
    [m.host, status.host ? `${status.host}${status.port ? `:${status.port}` : ""}` : m.none],
    [m.starttls, yesNo(status.starttls)],
    [m.starttlsRequired, yesNo(status.starttlsRequired)],
    [m.authentication, yesNo(status.authentication)],
    [m.from, status.from ?? m.none],
    [m.recipients, status.companyInboxes.length ? status.companyInboxes.join(", ") : m.none],
    [m.lastSuccess, status.lastSuccessAt ? formatTime(status.lastSuccessAt) : m.none],
    [m.lastFailure, status.lastFailureAt
      ? `${formatTime(status.lastFailureAt)} · ${m.categories[status.lastFailureCategory ?? ""] ?? status.lastFailureCategory ?? ""}`
      : m.none],
    [m.queue, `${m.pending} ${status.pending} · ${m.failed} ${status.failed} · ${m.skipped} ${status.skipped}`],
  ] : [];

  return (
    <div lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="grid gap-6 lg:grid-cols-2">
      <Card title={m.title} id="mail-title">
        <p className="text-sm text-ink-2">{m.intro}</p>
        <Feedback error={error} />
        {!status && !error && <p role="status" className="mt-4 text-ink-2">{t.panel.loading}</p>}
        {status && (
          <dl className="mt-5 grid gap-y-2 text-sm">
            {rows.map(([k, v]) => (
              <div key={k} className="flex flex-wrap gap-x-3">
                <dt className="w-44 shrink-0 text-ink-3">{k}</dt>
                <dd className="min-w-0 break-words text-ink">{v}</dd>
              </div>
            ))}
          </dl>
        )}
      </Card>
      <Card title={m.testTitle} id="mail-test-title">
        <p className="text-sm text-ink-2">{m.testIntro}</p>
        <button type="button" className={`${PRIMARY} mt-5`} disabled={busy} onClick={sendTest}>{busy ? m.sending : m.send}</button>
        <Feedback error={result?.error} ok={result?.ok} />
      </Card>
      {status && (status.failed > 0 || status.skipped > 0 || replayResult) && (
        <Card title={m.replayTitle} id="mail-replay-title">
          <p className="text-sm text-ink-2">{m.replayIntro}</p>
          {status.skipped > 0 && (
            <label className="mt-4 flex min-h-11 items-center gap-3 text-sm text-ink">
              <input type="checkbox" checked={includeSkipped} onChange={(e) => setIncludeSkipped(e.target.checked)} />
              {m.replaySkipped}
            </label>
          )}
          <button type="button" className={`${PRIMARY} mt-5`} disabled={busy} onClick={replay}>{m.replay}</button>
          <Feedback error={replayResult?.error} ok={replayResult?.ok} />
        </Card>
      )}
    </div>
  );
}
