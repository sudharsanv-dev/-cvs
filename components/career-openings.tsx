"use client";
import { useEffect, useRef, useState } from "react";
import type { SiteContent } from "@/content";
import { ApplyDialog } from "@/components/careers/apply-dialog";
import { SigIcon } from "@/components/sig-icon";

type Job = { slug: string; title: string; location: string; type: string; category: string };

/** Fired by the delivery hub buttons (detail = city name) to filter the openings to that city. */
export const CITY_EVENT = "careers:city";

/** "Title (Detail)" → title, then the trailing bracketed detail on its own line, as in the mockup. */
function splitTitle(title: string) {
  const i = title.lastIndexOf(" (");
  return i > 0 && title.endsWith(")") ? [title.slice(0, i), title.slice(i + 1)] : [title];
}

/**
 * Open positions with search, category filter and on-site application intake.
 */
export function CareerOpenings({ jobs, search, all, empty, results, resultsFor, apply, categories, icons, locationLabel, typeLabel, filtersLabel, cityLabel, removeFilter, clearFilters, applyStrings, privacyNoticeVersion }: {
  jobs: Job[];
  search: string; all: string; empty: string; apply: string;
  /** Live-region text; "{n}" = count, "{q}" = active search/category (resultsFor), so Chennai → Madurai is announced even at equal counts. */
  results: string; resultsFor: string;
  /** Display label per category key (keys are the English categories in careers.openings). */
  categories: Record<string, string>;
  /** Icon name per job slug. */
  icons: Record<string, string>;
  locationLabel: string; typeLabel: string; filtersLabel: string;
  cityLabel: string; removeFilter: string; clearFilters: string;
  applyStrings: SiteContent["careers"]["apply"];
  privacyNoticeVersion: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  // A delivery-hub city is its own filter, shown as a removable chip (not hidden inside the search box).
  const [city, setCity] = useState("");
  const [applying, setApplying] = useState<Job | null>(null);
  const opener = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    const onCity = (e: Event) => {
      setCategory("");
      setQuery("");
      setCity(String((e as CustomEvent<string>).detail ?? ""));
    };
    window.addEventListener(CITY_EVENT, onCity);
    return () => window.removeEventListener(CITY_EVENT, onCity);
  }, []);

  const term = query.trim().toLocaleLowerCase();
  const cityTerm = city.toLocaleLowerCase();
  const visible = jobs.filter(job => (!category || category === job.category)
    && (!cityTerm || job.location.toLocaleLowerCase().includes(cityTerm))
    && [job.title, job.type, job.location, job.category, categories[job.category] ?? ""].join(" ").toLocaleLowerCase().includes(term));

  return <>
    <div className="car-tools">
      <label className="car-search">
        <SigIcon name="search" />
        <span className="sr-only">{search}</span>
        <input type="search" placeholder={search} value={query} onChange={e => setQuery(e.target.value)} />
      </label>
      <div className="car-cats" role="group" aria-label={filtersLabel}>
        {["", ...new Set(jobs.map(job => job.category))].map(cat => (
          <button type="button" key={cat} className="car-cat" aria-pressed={category === cat && (cat !== "" || !city)} aria-controls="car-role-list"
            onClick={() => { setCategory(cat); if (!cat) setCity(""); }}>
            {cat ? categories[cat] ?? cat : all}
          </button>
        ))}
      </div>
    </div>
    {(city || category || query.trim()) && (
      <div className="car-active">
        {city && (
          <button type="button" className="car-chip" aria-controls="car-role-list" onClick={() => setCity("")}>
            <span className="sr-only">{removeFilter}: {cityLabel} </span><SigIcon name="pin" />{city}<span aria-hidden="true" className="car-chip-x">×</span>
          </button>
        )}
        <button type="button" className="car-clear" aria-controls="car-role-list" onClick={() => { setCity(""); setCategory(""); setQuery(""); }}>
          {clearFilters}
        </button>
      </div>
    )}
    {/* Always mounted, so screen readers announce every search/filter result change. */}
    <p className="sr-only" role="status">{!visible.length ? empty
      : (query.trim() || category || city) ? resultsFor.replace("{q}", [city, category && (categories[category] ?? category), query.trim()].filter(Boolean).join(" · ")).replace("{n}", String(visible.length))
      : results.replace("{n}", String(visible.length))}</p>
    <ul id="car-role-list" className="car-roles">{visible.map(job => {
      const [main, detail] = splitTitle(job.title);
      return <li key={job.slug} className="car-role" data-tilt="card">
        <span className="car-role-shine sig-card-shine" aria-hidden="true" />
        <div className="car-role-head">
          <h3>{main}{detail && <> <span>{detail}</span></>}</h3>
          <SigIcon name={icons[job.slug] ?? "briefcase"} className="car-role-icon" />
        </div>
        <p className="car-role-meta">
          <span><SigIcon name="pin" /><span className="sr-only">{locationLabel}: </span>{job.location}</span>
          <span><span className="sr-only">{typeLabel}: </span>{job.type}</span>
        </p>
        <button type="button" className="car-apply" aria-haspopup="dialog" aria-label={apply + " · " + job.title}
          onClick={e => { opener.current = e.currentTarget; setApplying(job); }}>
          {apply} <span aria-hidden="true" className="car-apply-arrow">→</span>
        </button>
      </li>;
    })}</ul>
    {!visible.length && <p className="car-empty">{empty}</p>}
    {applying && <ApplyDialog job={applying} strings={applyStrings} privacyNoticeVersion={privacyNoticeVersion}
      onClose={() => { setApplying(null); requestAnimationFrame(() => opener.current?.focus()); }} />}
  </>;
}
