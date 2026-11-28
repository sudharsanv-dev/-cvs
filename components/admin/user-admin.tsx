"use client";

import { useEffect, useState, type FormEvent } from "react";
import type { Locale } from "@/lib/i18n";
import { api } from "./client";
import { formatTime } from "./format";
import { adminStrings } from "./strings";
import { Card, FIELD, Feedback, Field, PRIMARY, SECONDARY } from "./ui";

type Role = "STAFF" | "MANAGER" | "ADMIN";
type User = {
  id: number; email: string | null; displayName: string; role: Role; authSource: "PASSWORD" | "SSO";
  active: boolean; locked: boolean; mustChangePassword: boolean; lastLoginAt: string | null; createdAt: string; self: boolean;
};
const ROLES: Role[] = ["STAFF", "MANAGER", "ADMIN"];

/** A random temporary password that satisfies the policy (16 chars, all four character classes). */
function generatePassword(): string {
  const sets = ["abcdefghijkmnopqrstuvwxyz", "ABCDEFGHJKLMNPQRSTUVWXYZ", "23456789", "!@#$%*-_=+?"];
  const all = sets.join("");
  const random = (n: number) => crypto.getRandomValues(new Uint32Array(1))[0] % n;
  const chars = sets.map((s) => s[random(s.length)]);
  while (chars.length < 16) chars.push(all[random(all.length)]);
  for (let i = chars.length - 1; i > 0; i--) {
    const j = random(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join("");
}

/** Users (ADMIN only; the API enforces it): list, add with a temporary password, change role, (de)activate. */
export function UserAdmin({ locale }: { locale: Locale }) {
  const t = adminStrings[locale];
  const [users, setUsers] = useState<User[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<number | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    api<User[]>("/users", { signal: controller.signal })
      .then((u) => { if (!controller.signal.aborted) setUsers(u); })
      .catch((e) => { if (!controller.signal.aborted) setError(e instanceof Error ? e.message : t.panel.tryAgain); });
    return () => controller.abort();
  }, [t.panel.tryAgain]);

  const replace = (u: User) => setUsers((list) => list?.map((x) => (x.id === u.id ? u : x)) ?? null);

  async function act(user: User, path: string, body?: unknown) {
    setBusy(user.id);
    setError(null);
    try {
      replace(await api<User>(`/users/${user.id}/${path}`, { method: path === "role" ? "PUT" : "POST", body }));
    } catch (e) {
      setError(e instanceof Error ? e.message : t.panel.tryAgain);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div lang={locale} dir={locale === "ar" ? "rtl" : "ltr"} className="grid gap-6">
      <Card title={t.users.title} id="users-title">
        <p className="text-sm text-ink-2">{t.users.intro}</p>
        <Feedback error={error} />
        {!users && !error && <p role="status" className="mt-4 text-ink-2">{t.panel.loading}</p>}
        {users && (
          <div className="mt-5 overflow-x-auto rounded-card border border-hairline">
            <table className="w-full min-w-[52rem] text-start text-sm">
              <caption className="sr-only">{t.users.title}</caption>
              <thead className="bg-chrome/70 text-ink-3">
                <tr>
                  {[t.users.name, t.users.email, t.users.role, t.users.method, t.users.status, t.users.lastLogin, t.users.actions].map((h) => (
                    <th key={h} scope="col" className="px-4 py-3 text-start font-semibold">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-t border-hairline">
                    <td className="px-4 py-3 text-ink">{u.displayName} {u.self && <span className="text-ink-3">{t.users.you}</span>}</td>
                    <td className="px-4 py-3 break-all" dir="ltr">{u.email ?? "—"}</td>
                    <td className="px-4 py-3">
                      {u.authSource === "PASSWORD" && !u.self ? (
                        <select aria-label={`${t.users.roleFor} ${u.displayName}`} value={u.role} disabled={busy === u.id}
                          onChange={(e) => act(u, "role", { role: e.target.value })}
                          className="min-h-11 rounded-control border border-line/50 bg-chrome px-3 text-ink">
                          {ROLES.map((r) => <option key={r} value={r}>{t.panel.roles[r]}</option>)}
                        </select>
                      ) : (
                        <span title={u.authSource === "SSO" ? t.users.idpRole : undefined}>{t.panel.roles[u.role]}</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-ink-2">{t.panel.methods[u.authSource]}</td>
                    <td className="px-4 py-3">
                      {!u.active ? t.users.inactive : u.locked ? t.users.locked : t.users.active}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-ink-2">{u.lastLoginAt ? formatTime(u.lastLoginAt) : "—"}</td>
                    <td className="px-4 py-3">
                      {!u.self && (u.active && !u.locked
                        ? <button type="button" className={SECONDARY} disabled={busy === u.id} onClick={() => act(u, "deactivate")}
                            aria-label={`${t.users.deactivate} ${u.displayName}`}>{t.users.deactivate}</button>
                        : <button type="button" className={SECONDARY} disabled={busy === u.id} onClick={() => act(u, "activate")}
                            aria-label={`${t.users.activate} ${u.displayName}`}>{t.users.activate}</button>)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <AddUser locale={locale} onAdded={(u) => setUsers((list) => [...(list ?? []), u])} />
    </div>
  );
}

function AddUser({ locale, onAdded }: { locale: Locale; onAdded: (u: User) => void }) {
  const t = adminStrings[locale];
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<Role>("STAFF");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState<string | null>(null);

  async function add(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setOk(null);
    try {
      onAdded(await api<User>("/users", {
        method: "POST", body: { email: email.trim(), displayName: name.trim(), role, temporaryPassword: password },
      }));
      setEmail(""); setName(""); setRole("STAFF"); setPassword("");
      setOk(t.users.added);
    } catch (err) {
      setError(err instanceof Error ? err.message : t.panel.tryAgain);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card title={t.users.addTitle} id="add-user-title">
      <form onSubmit={add} className="grid gap-5 md:grid-cols-2" noValidate>
        <Field id="new-user-name" label={t.users.displayName}>
          <input id="new-user-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={150} required disabled={busy} className={FIELD} />
        </Field>
        <Field id="new-user-email" label={t.users.email}>
          <input id="new-user-email" type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} maxLength={254}
            required autoComplete="off" disabled={busy} className={FIELD} />
        </Field>
        <Field id="new-user-role" label={t.users.role}>
          <select id="new-user-role" value={role} onChange={(e) => setRole(e.target.value as Role)} disabled={busy} className={FIELD}>
            {ROLES.map((r) => <option key={r} value={r}>{t.panel.roles[r]}</option>)}
          </select>
        </Field>
        <Field id="new-user-password" label={t.users.temporaryPassword} hint={t.users.temporaryHint}>
          <div className="flex gap-2">
            <input id="new-user-password" type="text" dir="ltr" value={password} onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password" spellCheck={false} required aria-describedby="new-user-password-hint" disabled={busy}
              className={`${FIELD} font-mono`} />
            <button type="button" className={SECONDARY} onClick={() => setPassword(generatePassword())} disabled={busy}>{t.users.generate}</button>
          </div>
        </Field>
        <div className="md:col-span-2">
          <button type="submit" disabled={busy || !email.trim() || !name.trim() || !password} className={PRIMARY}>
            {busy ? t.panel.saving : t.users.add}
          </button>
          <Feedback error={error} ok={ok} />
        </div>
      </form>
    </Card>
  );
}
