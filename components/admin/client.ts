const API = "/api/v1/admin";
export class ApiError extends Error {
  constructor(public status: number, message: string, public code?: string) {
    super(message);
  }
}

export function csrfToken(): string {
  return decodeURIComponent(/(?:^|;\s*)XSRF-TOKEN=([^;]+)/.exec(document.cookie)?.[1] ?? "");
}

/** Sign-in page in the current page language (/admin/login or /ar/admin/login). */
export function loginPath(error?: string): string {
  const ar = typeof window !== "undefined" && /^\/ar(?:\/|$)/.test(window.location.pathname);
  return `${ar ? "/ar" : ""}/admin/login${error ? `?error=${encodeURIComponent(error)}` : ""}`;
}

type Method = "GET" | "POST" | "PUT" | "DELETE";

export async function api<T>(path: string, init: { method?: Method; body?: unknown; signal?: AbortSignal } = {}): Promise<T> {
  const method = init.method ?? "GET";
  const res = await fetch(`${API}${path}`, {
    method,
    signal: init.signal,
    credentials: "same-origin",
    cache: "no-store",
    headers: {
      Accept: "application/json",
      ...(method !== "GET" ? { "X-XSRF-TOKEN": csrfToken() } : {}),
      ...(init.body !== undefined ? { "Content-Type": "application/json" } : {}),
    },
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
  });
  if (!res.ok) {
    const problem = await res.json().catch(() => null);
    // The session ended (signed out elsewhere, or an administrator deactivated the account).
    if (problem?.code === "signed_out" && typeof window !== "undefined") window.location.assign(loginPath("signed_out"));
    throw new ApiError(res.status, problem?.detail ?? `Request failed (${res.status}).`, problem?.code);
  }
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}
