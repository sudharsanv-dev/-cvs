"use client";
import { useRef, useState } from "react";
import type { SiteContent } from "@/content";
import { ApplyDialog } from "@/components/careers/apply-dialog";

type Job = { slug: string; title: string; location: string; type: string; category: string };

/**
 * Open positions with search, category filter and on-site application intake.
 */
export function CareerOpenings({ jobs, search, all, empty, apply, applyStrings, privacyNoticeVersion }: {
  jobs: Job[];
  search: string; all: string; empty: string; apply: string;
  applyStrings: SiteContent["careers"]["apply"];
  privacyNoticeVersion: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [applying, setApplying] = useState<Job | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);
  const term = query.trim().toLocaleLowerCase();
  const visible = jobs.filter(job => (!category || category === job.category) && [job.title, job.type, job.location, job.category].join(" ").toLocaleLowerCase().includes(term));
  return <>
    <div className="job-tools">
      <label><span className="sr-only">{search}</span><input type="search" placeholder={search} value={query} onChange={e => setQuery(e.target.value)} /></label>
      <div className="topic-choices" role="group" aria-label={all}>
        {["", ...new Set(jobs.map(job => job.category))].map(cat => <button type="button" key={cat} aria-pressed={category === cat} onClick={() => setCategory(cat)}>{cat || all}</button>)}
      </div>
    </div>
    <ul className="job-list">{visible.map(job => <li key={job.slug}>
      <div><h3>{job.title}</h3><p>{job.location} · {job.type}</p></div>
      <button type="button" className="practice-action" aria-haspopup="dialog" aria-label={apply + " · " + job.title}
        onClick={e => { opener.current = e.currentTarget; setApplying(job); }}>{apply} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">›</span></button>
    </li>)}</ul>
    {!visible.length && <p role="status" className="py-6 text-ink-2">{empty}</p>}
    {applying && <ApplyDialog job={applying} strings={applyStrings} privacyNoticeVersion={privacyNoticeVersion}
      onClose={() => { setApplying(null); requestAnimationFrame(() => opener.current?.focus()); }} />}
  </>;
}
