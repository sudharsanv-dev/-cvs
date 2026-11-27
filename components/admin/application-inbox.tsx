"use client";

import { useEffect, useState } from "react";
import { api } from "./client";

const stages = { NEW: "New", REVIEWING: "Reviewing", INTERVIEW: "Interview", OFFER: "Offer", REJECTED: "Rejected" };
type Stage = keyof typeof stages;
type Application = {
  reference: string; name: string; position: string; email: string; phone?: string;
  linkedin?: string; notes?: string; filename: string; status: Stage; receivedAt: string;
};

export function ApplicationInbox() {
  const [page, setPage] = useState(0);
  const [revision, refresh] = useState(0);
  const [rows, setRows] = useState<Application[] | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    setError("");
    setRows(null);
    api<Application[]>(`/applications?page=${page}`, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setRows(data); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [page, revision]);

  async function update(row: Application, status: Stage) {
    setSaving(true);
    setError("");
    try {
      await api<void>(`/applications/${row.reference}/status`, { method: "POST", body: { expected: row.status, status } });
      setRows(current => current?.map(item => item.reference === row.reference ? { ...item, status } : item) ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save the status.");
    } finally {
      setSaving(false);
    }
  }

  return <section aria-label="Career applications" className="space-y-3">
    {error && <p role="alert" className="text-ink">{error} <button className="link-inline" onClick={() => refresh(n => n + 1)}>Refresh</button></p>}
    {!error && !rows && <p role="status">Loading applications…</p>}
    {rows?.length === 0 && <p>No applications on this page.</p>}
    {rows?.map(row => <details key={row.reference} className="rounded-card border border-hairline bg-chrome p-4">
      <summary className="cursor-pointer font-semibold">{row.name} · {row.position} · {stages[row.status]}</summary>
      <div className="mt-4 space-y-2 break-words">
        <p>Received {new Date(row.receivedAt).toLocaleString()} · {row.email}{row.phone && ` · ${row.phone}`}</p>
        {row.linkedin && <p>LinkedIn: {row.linkedin}</p>}
        {row.notes && <p dir="auto" className="whitespace-pre-wrap">{row.notes}</p>}
        <a className="link-inline" href={`/api/v1/admin/applications/${row.reference}/resume`}>Download CV · {row.filename}</a>
        <label className="flex items-center gap-3">Application status
          <select className="min-h-11 rounded-control border border-hairline bg-chrome px-3"
            value={row.status} disabled={saving} onChange={e => update(row, e.target.value as Stage)}>
            {Object.entries(stages).map(([value, label]) => <option value={value} key={value}>{label}</option>)}
          </select>
        </label>
      </div>
    </details>)}
    {(page > 0 || rows?.length === 50) && <nav aria-label="Application pages" className="flex items-center gap-4">
      <button disabled={!page || saving} onClick={() => setPage(n => n - 1)}>Previous</button>
      <span>Page {page + 1}</span>
      <button disabled={rows?.length !== 50 || saving} onClick={() => setPage(n => n + 1)}>Next</button>
    </nav>}
  </section>;
}
