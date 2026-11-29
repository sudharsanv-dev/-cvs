"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import { api } from "./client";
import { Card, FIELD, Feedback, Field, PRIMARY, SECONDARY } from "./ui";

type Opening = {
  id: number; slug: string; title: string; titleAr: string | null; location: string; locationAr: string | null;
  type: string; typeAr: string | null; category: string; active: boolean; sortOrder: number;
};
type Draft = Omit<Opening, "id" | "titleAr" | "locationAr" | "typeAr"> & { titleAr: string; locationAr: string; typeAr: string };

const CATEGORIES = ["Functional", "Technical", "Redwood UI"];
const EMPTY: Draft = { slug: "", title: "", titleAr: "", location: "Chennai, India", locationAr: "تشيناي، الهند", type: "Full-Time", typeAr: "دوام كامل", category: "Functional", active: true, sortOrder: 50 };
const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 80);

const T = {
  en: {
    title: "Job openings", intro: "Openings shown on the careers page. Changes appear on the site within about 15 seconds.",
    add: "Add opening", edit: "Edit opening", save: "Save", cancel: "Cancel", delete: "Delete", hide: "Hide", show: "Show",
    hidden: "Hidden", live: "Live", none: "No openings yet.", confirmDelete: "Delete this opening? Past applications keep their copy.",
    f: { title: "Job title (English)", titleAr: "Job title (Arabic)", slug: "URL name (slug)", slugHint: "Lower-case letters, numbers and hyphens. Used in application records.",
      location: "Location (English)", locationAr: "Location (Arabic)", type: "Employment type (English)", typeAr: "Employment type (Arabic)",
      category: "Category", order: "Order (smaller shows first)", active: "Show on careers page" },
    saved: "Saved.", deleted: "Deleted.",
  },
  ar: {
    title: "الوظائف الشاغرة", intro: "الوظائف المعروضة في صفحة الوظائف. تظهر التغييرات على الموقع خلال نحو 15 ثانية.",
    add: "إضافة وظيفة", edit: "تعديل الوظيفة", save: "حفظ", cancel: "إلغاء", delete: "حذف", hide: "إخفاء", show: "إظهار",
    hidden: "مخفية", live: "منشورة", none: "لا توجد وظائف بعد.", confirmDelete: "حذف هذه الوظيفة؟ تحتفظ الطلبات السابقة بنسختها.",
    f: { title: "المسمى الوظيفي (بالإنجليزية)", titleAr: "المسمى الوظيفي (بالعربية)", slug: "اسم الرابط (slug)", slugHint: "أحرف إنجليزية صغيرة وأرقام وشرطات. يُستخدم في سجلات الطلبات.",
      location: "الموقع (بالإنجليزية)", locationAr: "الموقع (بالعربية)", type: "نوع التوظيف (بالإنجليزية)", typeAr: "نوع التوظيف (بالعربية)",
      category: "الفئة", order: "الترتيب (الأصغر يظهر أولًا)", active: "إظهار في صفحة الوظائف" },
    saved: "تم الحفظ.", deleted: "تم الحذف.",
  },
};

/** Careers openings (ADMIN only; the API enforces it): list, add, edit, show/hide, delete. */
export function OpeningsAdmin({ locale }: { locale: Locale }) {
  const t = T[locale];
  const [list, setList] = useState<Opening[] | null>(null);
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  const load = () => api<Opening[]>("/openings").then(setList).catch((e) => setError(e instanceof Error ? e.message : String(e)));
  useEffect(() => { load(); }, []);

  const open = (o?: Opening) => {
    setOk(null); setError(null);
    setEditing(o ? o.id : "new");
    setDraft(o ? { ...o, titleAr: o.titleAr ?? "", locationAr: o.locationAr ?? "", typeAr: o.typeAr ?? "" } : EMPTY);
  };
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setDraft((d) => ({ ...d, [k]: v }));

  async function run(fn: () => Promise<unknown>, message: string) {
    setBusy(true); setError(null); setOk(null);
    try { await fn(); setOk(message); await load(); } catch (e) { setError(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const body = { ...draft, slug: draft.slug || slugify(draft.title) };
    run(() => (editing === "new" ? api("/openings", { method: "POST", body }) : api(`/openings/${editing}`, { method: "PUT", body })).then(() => setEditing(null)), t.saved);
  };
  const toggle = (o: Opening) => run(() => api(`/openings/${o.id}`, { method: "PUT", body: { ...o, titleAr: o.titleAr ?? "", locationAr: o.locationAr ?? "", typeAr: o.typeAr ?? "", active: !o.active } }), t.saved);
  const remove = (o: Opening) => { if (window.confirm(t.confirmDelete)) run(() => api(`/openings/${o.id}`, { method: "DELETE" }), t.deleted); };

  return (
    <Card title={t.title} id="openings-admin-title">
      <p className="text-sm text-ink-2">{t.intro}</p>
      {editing === null && <button type="button" className={`${PRIMARY} mt-4`} onClick={() => open()}>{t.add}</button>}

      {editing !== null && (
        <form onSubmit={submit} className="mt-5 grid gap-4 rounded-card border border-hairline p-4 md:grid-cols-2" aria-label={editing === "new" ? t.add : t.edit}>
          <Field id="op-title" label={t.f.title}><input id="op-title" className={FIELD} required maxLength={200} value={draft.title}
            onChange={(e) => { set("title", e.target.value); if (editing === "new") set("slug", slugify(e.target.value)); }} /></Field>
          <Field id="op-title-ar" label={t.f.titleAr}><input id="op-title-ar" dir="rtl" className={FIELD} maxLength={200} value={draft.titleAr} onChange={(e) => set("titleAr", e.target.value)} /></Field>
          <Field id="op-slug" label={t.f.slug} hint={t.f.slugHint}><input id="op-slug" dir="ltr" className={FIELD} required maxLength={80} pattern="[a-z0-9]+(-[a-z0-9]+)*" aria-describedby="op-slug-hint" value={draft.slug} onChange={(e) => set("slug", e.target.value)} /></Field>
          <Field id="op-category" label={t.f.category}><select id="op-category" className={FIELD} value={draft.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field id="op-location" label={t.f.location}><input id="op-location" className={FIELD} required maxLength={120} value={draft.location} onChange={(e) => set("location", e.target.value)} /></Field>
          <Field id="op-location-ar" label={t.f.locationAr}><input id="op-location-ar" dir="rtl" className={FIELD} maxLength={120} value={draft.locationAr} onChange={(e) => set("locationAr", e.target.value)} /></Field>
          <Field id="op-type" label={t.f.type}><input id="op-type" className={FIELD} required maxLength={60} value={draft.type} onChange={(e) => set("type", e.target.value)} /></Field>
          <Field id="op-type-ar" label={t.f.typeAr}><input id="op-type-ar" dir="rtl" className={FIELD} maxLength={60} value={draft.typeAr} onChange={(e) => set("typeAr", e.target.value)} /></Field>
          <Field id="op-order" label={t.f.order}><input id="op-order" type="number" min={0} max={100000} className={FIELD} value={draft.sortOrder} onChange={(e) => set("sortOrder", Number(e.target.value) || 0)} /></Field>
          <label className="flex min-h-11 items-center gap-3 self-end text-sm font-semibold text-ink">
            <input type="checkbox" className="size-5" checked={draft.active} onChange={(e) => set("active", e.target.checked)} />{t.f.active}
          </label>
          <div className="flex flex-wrap gap-3 md:col-span-2">
            <button type="submit" className={PRIMARY} disabled={busy}>{t.save}</button>
            <button type="button" className={SECONDARY} onClick={() => setEditing(null)} disabled={busy}>{t.cancel}</button>
          </div>
        </form>
      )}

      <Feedback error={error} ok={ok} />

      {list && (list.length === 0 ? <p className="mt-5 text-ink-2">{t.none}</p> : (
        <ul className="mt-5 divide-y divide-hairline rounded-card border border-hairline">
          {list.map((o) => (
            <li key={o.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="font-semibold text-ink">{o.title}</p>
                <p className="text-sm text-ink-3">{o.location} · {o.type} · {o.category} · <span className={o.active ? "text-ink-2" : "text-ink-3"}>{o.active ? t.live : t.hidden}</span></p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={SECONDARY} onClick={() => open(o)} disabled={busy}>{t.edit}</button>
                <button type="button" className={SECONDARY} onClick={() => toggle(o)} disabled={busy}>{o.active ? t.hide : t.show}</button>
                <button type="button" className={SECONDARY} onClick={() => remove(o)} disabled={busy}>{t.delete}</button>
              </div>
            </li>
          ))}
        </ul>
      ))}
    </Card>
  );
}
