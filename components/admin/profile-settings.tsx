"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import { api } from "./client";
import { formatTime } from "./format";
import { adminStrings } from "./strings";
import { Card, FIELD, Feedback, Field, PRIMARY } from "./ui";

export type Profile = {
  displayName: string; email: string | null; role: string; authSource: "PASSWORD" | "SSO";
  nameEditable: boolean; emailEditable: boolean; passwordChangeable: boolean;
  notifyInquiries: boolean; notifyApplications: boolean; canNotifyApplications: boolean;
  mustChangePassword: boolean; lastLoginAt: string | null;
};

/** Mirrors the API's PasswordPolicy so the form can explain before submitting (the API decides). */
function strongEnough(password: string, email: string | null) {
  if (password.length < 12 || new TextEncoder().encode(password).length > 72) return false;
  const classes = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((r) => r.test(password)).length;
  const local = email?.split("@")[0]?.toLowerCase() ?? "";
  return classes >= 3 && !(local.length >= 4 && password.toLowerCase().includes(local));
}

/** Profile & settings: own details, password and notification preferences (every role). */
export function ProfileSettings({ locale, onChange }: { locale: Locale; onChange: (p: Profile) => void }) {
  const t = adminStrings[locale];
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    api<Profile>("/profile", { signal: controller.signal })
      .then((p) => { if (!controller.signal.aborted) setProfile(p); })
      .catch((e) => { if (!controller.signal.aborted) setLoadError(e instanceof Error ? e.message : t.panel.tryAgain); });
    return () => controller.abort();
  }, [t.panel.tryAgain]);

  const update = (p: Profile) => {
    setProfile(p);
    onChange(p);
  };

  if (loadError) return <Feedback error={loadError} />;
  if (!profile) return <p role="status" className="text-ink-2">{t.panel.loading}</p>;

  return (
    <div lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="grid gap-6 lg:grid-cols-2">
      <Details locale={locale} profile={profile} onSaved={update} />
      <div className="grid gap-6">
        {profile.passwordChangeable && <PasswordForm locale={locale} profile={profile} onSaved={update} />}
        <NotificationsForm locale={locale} profile={profile} onSaved={update} />
      </div>
    </div>
  );
}

function Details({ locale, profile, onSaved }: { locale: Locale; profile: Profile; onSaved: (p: Profile) => void }) {
  const t = adminStrings[locale];
  const [name, setName] = useState(profile.displayName);
  const [email, setEmail] = useState(profile.email ?? "");
  const [current, setCurrent] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);
  const emailChanged = email.trim().toLowerCase() !== (profile.email ?? "");

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      const body: Record<string, string> = { displayName: name.trim(), email: email.trim() };
      if (emailChanged) body.currentPassword = current;
      onSaved(await api<Profile>("/profile", { method: "PUT", body }));
      setCurrent("");
      setOk(t.panel.saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.panel.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  const facts: [string, string][] = [
    [t.profile.role, t.panel.roles[profile.role] ?? profile.role],
    [t.profile.method, t.panel.methods[profile.authSource] ?? profile.authSource],
    [t.profile.lastLogin, profile.lastLoginAt ? formatTime(profile.lastLoginAt) : t.profile.never],
  ];

  return (
    <Card title={t.profile.title} id="profile-title">
      <dl className="grid gap-y-2 text-sm">
        {facts.map(([k, v]) => (
          <div key={k} className="flex gap-3"><dt className="w-36 shrink-0 text-ink-3">{k}</dt><dd className="text-ink">{v}</dd></div>
        ))}
      </dl>
      {profile.nameEditable ? (
        <form onSubmit={save} className="mt-6 space-y-5" noValidate>
          <Field id="profile-name" label={t.profile.displayName}>
            <input id="profile-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={150} required
              autoComplete="name" disabled={busy} className={FIELD} />
          </Field>
          <Field id="profile-email" label={t.profile.email}>
            <input id="profile-email" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254}
              required autoComplete="email" disabled={busy || !profile.emailEditable} className={FIELD} />
          </Field>
          {emailChanged && (
            <Field id="profile-email-password" label={t.profile.currentForEmail}>
              <input id="profile-email-password" type="password" dir="ltr" value={current} onChange={(e) => setCurrent(e.target.value)}
                autoComplete="current-password" disabled={busy} className={FIELD} />
            </Field>
          )}
          <button type="submit" disabled={busy || !name.trim()} className={PRIMARY}>{busy ? t.panel.saving : t.profile.saveDetails}</button>
          <Feedback error={error} ok={ok} />
        </form>
      ) : (
        <>
          <dl className="mt-4 grid gap-y-2 text-sm">
            <div className="flex gap-3"><dt className="w-36 shrink-0 text-ink-3">{t.profile.displayName}</dt><dd className="text-ink">{profile.displayName}</dd></div>
            <div className="flex gap-3"><dt className="w-36 shrink-0 text-ink-3">{t.profile.email}</dt><dd className="break-all text-ink" dir="ltr">{profile.email ?? "—"}</dd></div>
          </dl>
          <p className="mt-4 text-sm text-ink-2">{t.profile.idpManaged}</p>
        </>
      )}
    </Card>
  );
}

function PasswordForm({ locale, profile, onSaved }: { locale: Locale; profile: Profile; onSaved: (p: Profile) => void }) {
  const t = adminStrings[locale];
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setOk(null);
    if (next !== confirm) return setError(t.profile.mismatch);
    if (!strongEnough(next, profile.email)) return setError(t.profile.tooWeak);
    setBusy(true);
    try {
      onSaved(await api<Profile>("/profile/password", { method: "POST", body: { currentPassword: current, newPassword: next } }));
      setCurrent(""); setNext(""); setConfirm("");
      setOk(t.profile.passwordChanged);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.panel.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title={t.profile.passwordTitle} id="password-title">
      <form onSubmit={save} className="space-y-5" noValidate>
        <Field id="password-current" label={t.profile.currentPassword}>
          <input id="password-current" type="password" dir="ltr" value={current} onChange={(e) => setCurrent(e.target.value)}
            autoComplete="current-password" required disabled={busy} className={FIELD} />
        </Field>
        <Field id="password-new" label={t.profile.newPassword} hint={t.profile.passwordHint}>
          <input id="password-new" type="password" dir="ltr" value={next} onChange={(e) => setNext(e.target.value)}
            autoComplete="new-password" required aria-describedby="password-new-hint" disabled={busy} className={FIELD} />
        </Field>
        <Field id="password-confirm" label={t.profile.confirmPassword}>
          <input id="password-confirm" type="password" dir="ltr" value={confirm} onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password" required disabled={busy} aria-invalid={(confirm.length > 0 && confirm !== next) || undefined} className={FIELD} />
        </Field>
        <button type="submit" disabled={busy || !current || !next} className={PRIMARY}>{busy ? t.panel.saving : t.profile.changePassword}</button>
        <Feedback error={error} ok={ok} />
      </form>
    </Card>
  );
}

function NotificationsForm({ locale, profile, onSaved }: { locale: Locale; profile: Profile; onSaved: (p: Profile) => void }) {
  const t = adminStrings[locale];
  const [inquiries, setInquiries] = useState(profile.notifyInquiries);
  const [applications, setApplications] = useState(profile.notifyApplications);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      onSaved(await api<Profile>("/profile/notifications", {
        method: "PUT", body: { notifyInquiries: inquiries, notifyApplications: profile.canNotifyApplications && applications },
      }));
      setOk(t.panel.saved);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.panel.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  const box = "size-5 shrink-0 accent-action";
  return (
    <Card title={t.profile.notificationsTitle} id="notifications-title">
      <form onSubmit={save} className="space-y-4">
        <p className="text-sm text-ink-2">{t.profile.notificationsIntro}</p>
        <label className="flex min-h-11 items-center gap-3 text-ink">
          <input type="checkbox" className={box} checked={inquiries} onChange={(e) => setInquiries(e.target.checked)} disabled={busy} />
          {t.profile.notifyInquiries}
        </label>
        <label className="flex min-h-11 items-center gap-3 text-ink">
          <input type="checkbox" className={box} checked={profile.canNotifyApplications && applications}
            onChange={(e) => setApplications(e.target.checked)} disabled={busy || !profile.canNotifyApplications}
            aria-describedby={profile.canNotifyApplications ? undefined : "notify-applications-hint"} />
          {t.profile.notifyApplications}
        </label>
        {!profile.canNotifyApplications && <p id="notify-applications-hint" className="text-sm text-ink-3">{t.profile.applicationsManagersOnly}</p>}
        <button type="submit" disabled={busy} className={PRIMARY}>{busy ? t.panel.saving : t.profile.saveNotifications}</button>
        <Feedback error={error} ok={ok} />
      </form>
    </Card>
  );
}
