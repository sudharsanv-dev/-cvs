import type { Locale } from "@/lib/i18n";

export type Opening = { slug: string; title: string; location: string; type: string; category: string };

const API = (process.env.INQUIRY_API_URL || "http://localhost:8080").replace(/\/api\/v1\/?$/, "").replace(/\/$/, "");

const isOpening = (o: unknown): o is Opening =>
  !!o && typeof o === "object" && ["slug", "title", "location", "type", "category"].every((k) => typeof (o as Record<string, unknown>)[k] === "string");

/**
 * Openings managed in the admin panel (public GET /api/v1/careers/openings), read per request so an
 * edit shows on the careers page right away. If the API is unreachable or answers badly, the
 * openings published in content/site.ts are used, so the page never breaks.
 */
export async function liveOpenings(locale: Locale, fallback: readonly Opening[]): Promise<Opening[]> {
  try {
    const res = await fetch(`${API}/api/v1/careers/openings?locale=${locale}`, { cache: "no-store", signal: AbortSignal.timeout(2500) });
    if (!res.ok) return [...fallback];
    const data: unknown = await res.json();
    return Array.isArray(data) && data.every(isOpening) ? data : [...fallback];
  } catch {
    return [...fallback];
  }
}
