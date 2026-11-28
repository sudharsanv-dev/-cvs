"use client";

import { useEffect, useState } from "react";
import { api } from "./client";
import { EMAIL_LABEL, formatTime, type EmailDelivery } from "./format";

const stages = { NEW: "New", REVIEWING: "Reviewing", INTERVIEW: "Interview", OFFER: "Offer", REJECTED: "Rejected" };
type Stage = keyof typeof stages;
type Application = {
  reference: string; name: string; position: string; email: string; phone?: string;
  linkedin?: string; notes?: string; filename: string; status: Stage; receivedAt: string; emailDelivery: EmailDelivery;
};
type Activity = { actor: string; action: string; from: string | null; to: string | null; at: string };

/** Career applications (managers and admins only; the API enforces it). Status changes are audited. */
export function ApplicationInbox() {
  const [page, setPage] = useState(0);
  const [revision, refresh] = useState(0);
  const [rows, setRows] = useState<Application[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [history, setHistory] = useState<Record<string, Activity[]>>({});
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setRows(null);
    api<Application[]>(`/applications?page=${page}`, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setRows(data); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [page, revision]);

  async function loadHistory(reference: string) {
    try {
      const activity = await api<Activity[]>(`/applications/${reference}/activity`);
      setHistory(current => ({ ...current, [reference]: activity }));
    } catch {
      setHistory(current => ({ ...current, [reference]: [] }));
    }
  }

  async function update(row: Application, status: Stage) {
    setSaving(true);
    setError("");
    try {
      await api<void>(`/applications/${row.reference}/status`, { method: "POST", body: { expected: row.status, status } });
      setRows(current => current?.map(item => item.reference === row.reference ? { ...item, status } : item) ?? null);
      await loadHistory(row.reference);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the status.");
    } finally {
      setSaving(false);
    }
  }

  return <section aria-label="Career applications" className="space-y-3">
    {error && <p role="alert" className="text-ink">{error} <button className="link-inline min-h-11" onClick={() => refresh(n => n + 1)}>Refresh</button></p>}
    {!error && !rows && <p role="status">Loading applications…</p>}
    {rows?.length === 0 && <p>No applications on this page.</p>}
    {rows?.map(row => <details key={row.reference} className="rounded-card border border-hairline bg-chrome p-4"
      onToggle={e => { if (e.currentTarget.open && !history[row.reference]) loadHistory(row.reference); }}>
      <summary className="cursor-pointer font-semibold">{row.name} · {row.position} · {stages[row.status]}</summary>
      <div className="mt-4 space-y-2 break-words">
        <p>Received <time dateTime={row.receivedAt}>{formatTime(row.receivedAt)}</time> · {row.email}{row.phone && ` · ${row.phone}`}</p>
        <p className="text-ink-2">Email notification: {EMAIL_LABEL[row.emailDelivery] ?? row.emailDelivery}</p>
        {row.linkedin && <p>LinkedIn: {row.linkedin}</p>}
        {row.notes && <p dir="auto" className="whitespace-pre-wrap">{row.notes}</p>}
        <a className="link-inline" href={`/api/v1/admin/applications/${row.reference}/resume`}>Download CV · {row.filename}</a>
        <label className="flex items-center gap-3">Application status
          <select className="min-h-11 rounded-control border border-hairline bg-chrome px-3"
            value={row.status} disabled={saving} onChange={e => update(row, e.target.value as Stage)}>
            {Object.entries(stages).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
        <h3 className="pt-2 text-sm font-semibold text-ink-3">History</h3>
        {!history[row.reference] ? <p className="text-sm text-ink-3">Loading history…</p>
          : history[row.reference].length === 0 ? <p className="text-sm text-ink-3">No changes yet.</p>
          : <ol className="space-y-1.5 text-sm text-ink-2">
            {history[row.reference].map((a, i) => <li key={i}>
              <time dateTime={a.at} className="text-ink-3">{formatTime(a.at)}</time> · <strong className="text-ink">{a.actor}</strong>{" "}
              changed status from {stages[a.from as Stage] ?? a.from} to {stages[a.to as Stage] ?? a.to}
            </li>)}
          </ol>}
      </div>
    </details>)}
    {(page > 0 || rows?.length === 50) && <nav aria-label="Application pages" className="flex items-center gap-4">
      <button type="button" className="link-inline min-h-11 disabled:opacity-50" disabled={!page || saving} onClick={() => setPage(n => n - 1)}>Previous</button>
      <span>Page {page + 1}</span>
      <button type="button" className="link-inline min-h-11 disabled:opacity-50" disabled={rows?.length !== 50 || saving} onClick={() => setPage(n => n + 1)}>Next</button>
    </nav>}
  </section>;
}
