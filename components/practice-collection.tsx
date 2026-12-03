"use client";

import Image from "next/image";
import Link from "@/components/localized-link";
import { useState, ViewTransition } from "react";
import { entryMorphName } from "./collection/morph-name";

export type Brief = { slug: string; title: string; description: string; tag: string; date?: string; href?: string; image: string };
export function PracticeCollection({ entries, base, all, featured, action }: {
  entries: Brief[]; base: string; all: string; featured: string; action: string;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  const tags = [...new Set(entries.map(e => e.tag))];
  const [first, ...rest] = entries.filter(e => selected === null || e.tag === selected);
  if (!first) return null;
  return <>
    <div className="topic-choices" role="group" aria-label={all}>
      {[null, ...tags].map(tag => <button type="button" key={tag ?? "all"} aria-pressed={selected === tag} onClick={() => setSelected(tag)}>{tag ?? all}</button>)}
    </div>
    <article className="brief-feature" id={first.slug}>
      <div className="brief-copy">
        <p className="practice-label">{featured} · {first.tag}</p>
        <h2><ViewTransition name={entryMorphName(base, first.slug)} share="morph" default="none"><span>{first.title}</span></ViewTransition></h2>
        <p>{first.description}</p>
        {first.href ? <Link className="practice-action" href={first.href}>{action} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span></Link> : <p className="brief-date">{first.date}</p>}
      </div>
      <div className="brief-art" aria-hidden="true">
        {base === "case-studies" ? <svg className="brief-chart" viewBox="0 0 450 190" fill="none">
          <path className="chart-guide" d="M20 165H433M20 110H433M20 55H433M75 20V168M185 20V168M295 20V168M405 20V168" />
          <path className="chart-line" d="M20 153C78 153 78 140 95 130S137 79 180 84S234 123 271 85S328 42 405 29" />
          {[[95,130],[180,84],[271,85],[405,29]].map(([x,y]) => <circle key={x} cx={x} cy={y} r="5" />)}
        </svg> : <><Image fill src={first.image} alt="" sizes="(min-width: 768px) 43vw, 100vw" className="object-cover" /></>}
      </div>
    </article>
    <ul className="brief-list">{rest.map(e => <li key={e.slug} id={e.slug}>
      <span className="brief-meta">{e.date ?? e.tag}</span>
      <div><h2>{e.href ? <Link href={e.href}>{e.title}<span aria-hidden="true" className="inline-block rtl:-scale-x-100"> ↗</span></Link> : e.title}</h2><p>{e.description}</p></div>
    </li>)}</ul>
  </>;
}
