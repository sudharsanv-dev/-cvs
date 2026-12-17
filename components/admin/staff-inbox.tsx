"use client";

import { api, ApiError, csrfToken, loginPath } from "./client";
import { ApplicationInbox } from "./application-inbox";
import { EMAIL_LABEL, formatTime, type EmailDelivery } from "./format";
import { ProfileSettings, type Profile } from "./profile-settings";
import { adminStrings } from "./strings";
import { MailSettings } from "./mail-settings";
import { OpeningsAdmin } from "./openings-admin";
import { UserAdmin } from "./user-admin";
import type { Locale } from "@/lib/i18n";
import { useEffect, useState, type FormEvent } from "react";

/**
 * Private staff inbox (/admin). All authorisation lives in the Spring Boot API: this component
 * only shows what the API returns and sends the CSRF token (XSRF-TOKEN cookie → X-XSRF-TOKEN
 * header) with every change. Follow-up status and email delivery are shown separately.
 */

type Status = "NEW" | "CONTACTED" | "CLOSED";
type Owner = { subject: string; name: string } | null;
type Row = {
  reference: string;
  fullName: string;
  company: string | null;
  serviceInterest: string | null;
  inquiryType: string;
  receivedAt: string;
  owner: Owner;
  status: Status;
  emailDelivery: EmailDelivery;
  version: number;
};
type Activity = { actor: string; action: string; from: string | null; to: string | null; at: string };
type Detail = {
  summary: Row;
  email: string;
  phone: string | null;
  message: string;
  originPath: string | null;
  sourcePath: string | null;
  activity: Activity[];
};
type Me = {
  subject: string; name: string; email: string | null; manager: boolean; admin: boolean;
  role: "STAFF" | "MANAGER" | "ADMIN"; authSource: "PASSWORD" | "SSO";
};
type StaffMember = { subject: string; name: string; email: string | null; manager: boolean };
type View = "unassigned" | "mine" | "all";


const VIEWS: { id: View; label: string }[] = [
  { id: "unassigned", label: "Unassigned" },
  { id: "mine", label: "Assigned to me" },
  { id: "all", label: "All" },
];
const STATUS_LABEL: Record<Status, string> = { NEW: "New", CONTACTED: "Contacted", CLOSED: "Closed" };
const NEXT_STATUS: Partial<Record<Status, { to: Status; label: string }>> = {
  NEW: { to: "CONTACTED", label: "Mark as contacted" },
  CONTACTED: { to: "CLOSED", label: "Close inquiry" },
};
const ACTION_LABEL: Record<string, string> = { CLAIMED: "claimed it", REASSIGNED: "reassigned it", UNASSIGNED: "unassigned it", STATUS_CHANGED: "changed status" };

type Section = "inquiries" | "applications" | "profile" | "users" | "mail" | "openings";

export function StaffInbox({ serviceNames, locale = "en" }: { serviceNames: Record<string, string>; locale?: Locale }) {
  const t = adminStrings[locale];
  const [me, setMe] = useState<Me | null>(null);
  const [auth, setAuth] = useState<"loading" | "signed-out" | "forbidden" | "unavailable" | "ok">("loading");
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [view, setView] = useState<View>("unassigned");
  const [section, setSection] = useState<Section>("inquiries");
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [revision, setRevision] = useState(0);
  const [loadingRows, setLoadingRows] = useState(true);
  const [detailRevision, setDetailRevision] = useState(0);
  const [reference, setReference] = useState<string | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [listError, setListError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Detail | null>(null);

  const service = (slug: string | null) => (slug ? (serviceNames[slug] ?? slug) : "—");

  useEffect(() => {
    // Sign-in (and every sign-in error) is handled on /admin/login; old ?error= links are forwarded there.
    const error = new URLSearchParams(window.location.search).get("error");
    if (error) {
      window.location.replace(loginPath(error));
      return;
    }
    api<Me>("/me")
      .then((m) => {
        setMe(m);
        setAuth("ok");
        // Temporary passwords (new users, bootstrap admin): remind until changed.
        // The API refuses everything else until a temporary password is changed, so open the profile.
        api<Profile>("/profile").then((p) => {
          setMustChangePassword(p.mustChangePassword);
          if (p.mustChangePassword) setSection("profile");
        }).catch(() => null);
      })
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) {
          setAuth("signed-out");
          window.location.replace(loginPath(e.code === "signed_out" ? "signed_out" : undefined));
        } else setAuth(e instanceof ApiError && e.status === 403 ? "forbidden" : "unavailable");
      });
  }, []);

  useEffect(() => {
    if (auth !== "ok" || section !== "inquiries") return;
    const controller = new AbortController();
    const params = new URLSearchParams(search ? { q: search } : { view });
    params.set("page", String(page));
    setListError(null);
    setLoadingRows(true);
    setRows([]);
    api<Row[]>(`/inquiries?${params}`, { signal: controller.signal })
      .then((nextRows) => { if (!controller.signal.aborted) setRows(nextRows); })
      .catch((error) => { if (!controller.signal.aborted) setListError(error.message); })
      .finally(() => { if (!controller.signal.aborted) setLoadingRows(false); });
    return () => controller.abort();
  }, [auth, section, view, search, page, revision]);

  useEffect(() => {
    setSelected(null);
    if (!reference) return;
    const controller = new AbortController();
    api<Detail>(`/inquiries/${reference}`, { signal: controller.signal })
      .then((detail) => { if (!controller.signal.aborted) setSelected(detail); })
      .catch((error) => { if (!controller.signal.aborted) setListError(error.message); });
    return () => controller.abort();
  }, [reference, detailRevision]);

  if (auth === "unavailable") return (
    <Shell>
      <p role="alert">The inquiry service is unavailable.</p>
      <button className="link-inline mt-3 min-h-11" onClick={() => window.location.reload()}>Try again</button>
    </Shell>
  );

  if (auth === "loading" || auth === "signed-out") return <Shell><p role="status" className="text-ink-2">Loading…</p></Shell>;

  if (auth === "forbidden") {
    return (
      <Shell>
        <div className="glass squircle mx-auto max-w-lg rounded-card p-8 text-center">
          <h2 className="text-xl font-semibold text-ink">No access</h2>
          <p className="mt-3 text-ink-2">You are signed in, but your account doesn’t have staff access.</p>
          <a href={loginPath()} className="mt-6 inline-flex min-h-11 items-center rounded-full bg-action px-6 font-semibold text-white shadow-action hover:bg-action-hover">
            Back to sign-in
          </a>
        </div>
      </Shell>
    );
  }

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setReference(null);
    setPage(0);
    setRevision((n) => n + 1);
    setSearch(query.trim());
  };

  const sections: Section[] = [
    "inquiries",
    ...(me?.manager ? (["applications"] as const) : []),
    "profile",
    ...(me?.admin ? (["openings", "users", "mail"] as const) : []),
  ];

  const signOut = async () => {
    await fetch("/api/v1/auth/logout", { method: "POST", credentials: "same-origin", headers: { "X-XSRF-TOKEN": csrfToken() } }).catch(() => null);
    window.location.assign(loginPath());
  };

  return (
    <Shell
      aside={
        <div className="flex flex-wrap items-center gap-3 text-sm text-ink-2">
          <span>
            Signed in as <strong className="text-ink">{me?.name}</strong>
            {me?.manager && <span className="ms-2 rounded-full border border-hairline px-2 py-0.5 text-xs">{me.admin ? "Administrator" : "Manager"}</span>}
          </span>
          <button type="button" onClick={signOut} className="min-h-11 rounded-full border border-hairline px-4 hover:bg-white/5">
            Sign out
          </button>
        </div>
      }
    >
      {mustChangePassword && section !== "profile" && (
        <p role="status" lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}
          className="mb-6 flex flex-wrap items-center gap-3 rounded-control border border-hairline bg-action/15 p-3 text-sm text-ink">
          {t.panel.temporaryPassword}
          <button type="button" className="link-inline min-h-11" onClick={() => { setReference(null); setSection("profile"); }}>{t.panel.changeNow}</button>
        </p>
      )}
      <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label={t.panel.sections} lang={locale} dir={locale === "ar" ? "rtl" : "ltr"}>
        {sections.map(key => <button key={key} type="button"
          aria-pressed={section === key} onClick={() => { setReference(null); setSection(key); }}
          className="min-h-11 rounded-full border border-hairline px-4 font-semibold aria-pressed:bg-action aria-pressed:text-white">
          {t.panel[key]}
        </button>)}
      </div>
      {section === "applications" && me?.manager ? <ApplicationInbox />
        : section === "profile" ? <ProfileSettings locale={locale} onChange={(p) => setMustChangePassword(p.mustChangePassword)} />
        : section === "users" && me?.admin ? <UserAdmin locale={locale} />
        : section === "mail" && me?.admin ? <MailSettings locale={locale} />
        : section === "openings" && me?.admin ? <OpeningsAdmin locale={locale} />
        : <>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div role="tablist" aria-label="Inbox views" className="inline-flex rounded-full border border-hairline bg-chrome/60 p-1">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={!search && view === v.id}
              onClick={() => {
                setSearch("");
                setQuery("");
                setReference(null);
                setPage(0);
                setView(v.id);
              }}
              className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-colors ${
                !search && view === v.id ? "bg-action text-white" : "text-ink-2 hover:text-ink"
              }`}
            >
              {v.label}
            </button>
          ))}
        </div>
        <form role="search" onSubmit={onSearch} className="flex w-full gap-2 sm:w-auto">
          <label htmlFor="reference-search" className="sr-only">
            Search by receipt reference
          </label>
          <input
            id="reference-search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Receipt reference"
            spellCheck={false}
            className="min-h-11 min-w-0 flex-1 sm:w-64 rounded-control border border-line/50 bg-chrome px-3 font-mono text-sm text-ink focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus"
          />
          <button type="submit" className="min-h-11 rounded-control bg-action px-4 text-sm font-semibold text-white hover:bg-action-hover">
            Search
          </button>
        </form>
      </div>

      {listError && (
        <p role="alert" className="mt-4 rounded-control border border-invalid bg-invalid/10 p-3 text-sm text-ink">
          {listError}
        </p>
      )}

      <div className="mt-6 overflow-x-auto rounded-card border border-hairline">
        <table className="w-full min-w-[56rem] text-start text-sm">
          <caption className="sr-only">{search ? `Search results for ${search}` : VIEWS.find((v) => v.id === view)?.label}</caption>
          <thead className="bg-chrome/70 text-ink-3">
            <tr>
              {["Reference", "Company", "Service interest", "Received", "Owner", "Status", "Email notification"].map((h) => (
                <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.length === 0 && !listError && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-ink-3">
                  {loadingRows ? "Loading inquiries…" : "No inquiries here."}
                </td>
              </tr>
            )}
            {rows.map((r) => (
              <tr key={r.reference} className={`border-t border-hairline ${selected?.summary.reference === r.reference ? "bg-white/5" : ""}`}>
                <td className="px-4 py-3">
                  <button type="button" onClick={() => { setListError(null); setReference(r.reference); setDetailRevision((n) => n + 1); }} className="font-mono text-link underline-offset-2 hover:underline" aria-label={`Open inquiry ${r.reference}`}>
                    {r.reference.slice(0, 8)}
                  </button>
                </td>
                <td className="px-4 py-3 text-ink">{r.company || <span className="text-ink-3">{r.fullName}</span>}</td>
                <td className="px-4 py-3">{service(r.serviceInterest)}</td>
                <td className="px-4 py-3 whitespace-nowrap">{formatTime(r.receivedAt)}</td>
                <td className="px-4 py-3">{r.owner?.name ?? <span className="text-ink-3">Unassigned</span>}</td>
                <td className="px-4 py-3"><StatusBadge status={r.status} /></td>
                <td className="px-4 py-3 text-ink-2">{EMAIL_LABEL[r.emailDelivery]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {(page > 0 || rows.length === 50) && (
        <nav aria-label="Inbox pages" className="mt-4 flex items-center gap-4">
          <button type="button" disabled={page === 0 || loadingRows} className="link-inline min-h-11 disabled:opacity-50"
            onClick={() => { setReference(null); setPage(page - 1); }}>Previous</button>
          <span>Page {page + 1}</span>
          <button type="button" disabled={rows.length < 50 || loadingRows} className="link-inline min-h-11 disabled:opacity-50"
            onClick={() => { setReference(null); setPage(page + 1); }}>Next</button>
        </nav>
      )}

      {selected && selected.summary.reference === reference && me && (
        <InquiryPanel
          key={`${selected.summary.reference}-${selected.summary.version}`}
          detail={selected}
          me={me}
          service={service(selected.summary.serviceInterest)}
          onChange={(d) => {
            setSelected((current) => current?.summary.reference === d.summary.reference ? d : current);
            setRevision((n) => n + 1);
          }}
          onClose={() => setReference(null)}
        />
      )}
      </>}
    </Shell>
  );
}

function Shell({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section lang="en" dir="ltr" aria-labelledby="inbox-title" className="site-container py-12 md:py-16">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
        <h1 id="inbox-title" className="type-section">Staff inbox</h1>
        {aside}
      </div>
      {children}
    </section>
  );
}

function StatusBadge({ status }: { status: Status }) {
  const tone = status === "NEW" ? "bg-action/25 text-ink" : status === "CONTACTED" ? "bg-white/10 text-ink" : "bg-transparent text-ink-3";
  return <span className={`inline-flex rounded-full border border-hairline px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{STATUS_LABEL[status]}</span>;
}

function InquiryPanel({
  detail,
  me,
  service,
  onChange,
  onClose,
}: {
  detail: Detail;
  me: Me;
  service: string;
  onChange: (d: Detail) => void;
  onClose: () => void;
}) {
  const s = detail.summary;
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [staff, setStaff] = useState<StaffMember[]>([]);
  const [assignee, setAssignee] = useState(s.owner?.subject ?? "");
  const isOwner = s.owner?.subject === me.subject;
  const next = NEXT_STATUS[s.status];

  useEffect(() => {
    if (me.manager) api<StaffMember[]>("/staff").then(setStaff).catch(() => setStaff([]));
  }, [me.manager]);

  const act = async (path: string, body?: unknown) => {
    setBusy(true);
    setError(null);
    try {
      onChange(await api<Detail>(`/inquiries/${s.reference}/${path}`, { method: "POST", body }));
    } catch (e) {
      setError(e instanceof Error ? e.message : "That didn’t work. Refresh and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <article aria-labelledby="inquiry-title" className="glass glass-static squircle mt-8 rounded-card p-6 md:p-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="inquiry-title" className="text-xl font-semibold text-ink">
            {s.company || s.fullName}
          </h2>
          <p className="mt-1 font-mono text-xs text-ink-3">Reference {s.reference}</p>
        </div>
        <button type="button" onClick={onClose} className="min-h-11 rounded-full border border-hairline px-4 text-sm hover:bg-white/5">
          Close
        </button>
      </div>

      <dl className="mt-6 grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        {[
          ["Name", s.fullName],
          ["Email", detail.email],
          ["Phone", detail.phone || "—"],
          ["Service interest", service],
          ["Inquiry type", s.inquiryType],
          ["Came from", detail.originPath || "—"],
          ["Received", formatTime(s.receivedAt)],
          ["Owner", s.owner?.name ?? "Unassigned"],
          ["Follow-up status", STATUS_LABEL[s.status]],
          ["Email notification", EMAIL_LABEL[s.emailDelivery]],
        ].map(([k, v]) => (
          <div key={k} className="flex gap-3">
            <dt className="w-36 shrink-0 text-ink-3">{k}</dt>
            <dd className="min-w-0 break-words text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <h3 className="mt-8 text-sm font-semibold text-ink-3">Original message</h3>
      <p className="mt-2 whitespace-pre-wrap rounded-control border border-hairline bg-chrome/50 p-4 text-ink" dir="auto">
        {detail.message}
      </p>

      {error && (
        <p role="alert" className="mt-6 rounded-control border border-invalid bg-invalid/10 p-3 text-sm text-ink">
          {error}
        </p>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {!s.owner && (
          <button type="button" disabled={busy} onClick={() => act("claim")} className="min-h-11 rounded-full bg-action px-5 font-semibold text-white hover:bg-action-hover disabled:opacity-60">
            Claim
          </button>
        )}
        {next && s.owner && (isOwner || me.manager) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => act("status", { status: next.to, version: s.version })}
            className="min-h-11 rounded-full bg-action px-5 font-semibold text-white hover:bg-action-hover disabled:opacity-60"
          >
            {next.label}
          </button>
        )}
        {me.manager && (
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="assignee" className="text-sm text-ink-2">
              Owner
            </label>
            <select
              id="assignee"
              value={assignee}
              onChange={(e) => setAssignee(e.target.value)}
              className="min-h-11 rounded-control border border-line/50 bg-chrome px-3 text-sm text-ink"
            >
              <option value="">Unassigned</option>
              {staff.map((m) => (
                <option key={m.subject} value={m.subject}>
                  {m.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={busy || assignee === (s.owner?.subject ?? "")}
              onClick={() => act("assign", { ownerSubject: assignee || null, version: s.version })}
              className="min-h-11 rounded-full border border-hairline px-4 text-sm font-semibold text-ink hover:bg-white/5 disabled:opacity-50"
            >
              Reassign
            </button>
          </div>
        )}
      </div>

      <h3 className="mt-8 text-sm font-semibold text-ink-3">History</h3>
      {detail.activity.length === 0 ? (
        <p className="mt-2 text-sm text-ink-3">No changes yet.</p>
      ) : (
        <ol className="mt-2 space-y-1.5 text-sm text-ink-2">
          {detail.activity.map((a, i) => (
            <li key={i}>
              <time dateTime={a.at} className="text-ink-3">{formatTime(a.at)}</time> · <strong className="text-ink">{a.actor}</strong>{" "}
              {ACTION_LABEL[a.action] ?? a.action}
              {a.action === "STATUS_CHANGED" && a.from && a.to && ` from ${STATUS_LABEL[a.from as Status] ?? a.from} to ${STATUS_LABEL[a.to as Status] ?? a.to}`}
              {a.action === "REASSIGNED" && ` to ${a.to}`}
            </li>
          ))}
        </ol>
      )}
    </article>
  );
}

export default StaffInbox;
