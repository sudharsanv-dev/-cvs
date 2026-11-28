"use client";

import { useState, ViewTransition } from "react";
import Link from "@/components/localized-link";
import { entryMorphName } from "@/components/collection/morph-name";
import { ExpertiseIcon } from "./expertise-icon";

export function ExpertiseShowcase({ title, cta, areas }: {
  title: string; cta: string;
  areas: readonly { id: string; title: string; text: string; items: readonly string[] }[];
}) {
  const [index, setIndex] = useState(0);
  const current = areas[index];
  if (!current) return null;
  return <section id="expertise" aria-label={title} className="blueprint-layout">
    <div className="blueprint-menu" role="group" aria-label={title}>
      {areas.map((area, i) => <button key={area.id} type="button" aria-controls="active-service" aria-pressed={i === index} onClick={() => setIndex(i)}>
        <ExpertiseIcon id={area.id} className="size-5 shrink-0" />{area.title}
      </button>)}
    </div>
    <div className="blueprint-stage" id="active-service">
      <div className="blueprint-copy">
        <h2><ViewTransition name={entryMorphName("services", current.id)} share="morph" default="none"><span>{current.title}</span></ViewTransition></h2>
        <p>{current.text}</p>
      </div>
      <div className="node-field" key={current.id}>
        <svg aria-hidden="true" viewBox="0 0 700 100" preserveAspectRatio="none">
          <path d="M0 65H60C90 65 94 30 130 30S215 84 265 65S343 18 393 42S470 82 515 59S576 31 625 32H700" />
        </svg>
        <ul>{current.items.map((item) => <li key={item}><i aria-hidden="true" />{item}</li>)}</ul>
      </div>
      <div className="blueprint-foot"><Link className="practice-action" href={`/services/${current.id}`}>{cta} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">→</span></Link></div>
    </div>
  </section>;
}
