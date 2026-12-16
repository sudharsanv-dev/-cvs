import type { Locale } from "@/lib/i18n";

export type Opening = { slug: string; title: string; location: string; type: string; category: string };

/**
 * What the careers page may show, decided by the openings API (never by content/site.ts):
 * - "live": the API answered with at least one active opening; these accept online applications.
 * - "empty": the API answered with an empty list; there are no open roles right now.
 * - "unavailable": the API could not be reached, answered with an error, or sent something that is
 *   not a list of openings. Nothing can be verified as open, so no role is offered for online
 *   application (applying to a stale role would only fail with "Unknown position").
 */
export type OpeningsState =
  | { status: "live"; openings: Opening[] }
  | { status: "empty" }
  | { status: "unavailable" };

const DEFAULT_API_ORIGIN = "http://localhost:8080";

function resolveApiOrigin(): { origin: string; configured: boolean } {
  const raw = process.env.INQUIRY_API_URL?.trim();
  const origin = (raw || DEFAULT_API_ORIGIN).replace(/\/api\/v1\/?$/, "").replace(/\/$/, "");
  return { origin, configured: Boolean(raw) };
}

function sanitizeErrorReason(err: unknown): string {
  if (!(err instanceof Error)) return "fetch_failed";
  const cause = err.cause as { code?: unknown; errors?: Array<{ code?: unknown }> } | undefined;
  const code = typeof cause?.code === "string"
    ? cause.code
    : typeof cause?.errors?.[0]?.code === "string"
      ? cause.errors[0].code
      : undefined;
  return code ? `${err.name}:${code}` : err.name;
}

const isOpening = (o: unknown): o is Opening =>
  !!o && typeof o === "object" && ["slug", "title", "location", "type", "category"].every((k) => typeof (o as Record<string, unknown>)[k] === "string");

/** Classifies a response body from GET /api/v1/careers/openings (exported for tests). */
export function classifyOpenings(data: unknown): OpeningsState {
  if (!Array.isArray(data) || !data.every(isOpening)) return { status: "unavailable" };
  return data.length ? { status: "live", openings: data } : { status: "empty" };
}

/**
 * Openings managed in the admin panel (public GET /api/v1/careers/openings), read per request so an
 * edit shows on the careers page right away.
 */
export async function loadOpenings(locale: Locale, timeoutMs = 2500): Promise<OpeningsState> {
  const { origin, configured } = resolveApiOrigin();
  try {
    const res = await fetch(`${origin}/api/v1/careers/openings?locale=${locale}`, { cache: "no-store", signal: AbortSignal.timeout(timeoutMs) });
    if (!res.ok) {
      console.warn(JSON.stringify({ event: "careers_openings_read", locale, configured, result: "unavailable", httpStatus: res.status }));
      return { status: "unavailable" };
    }
    const state = classifyOpenings(await res.json());
    console.info(JSON.stringify({ event: "careers_openings_read", locale, configured, result: state.status, count: state.status === "live" ? state.openings.length : 0 }));
    return state;
  } catch (err) {
    console.warn(JSON.stringify({ event: "careers_openings_read", locale, configured, result: "unavailable", reason: sanitizeErrorReason(err) }));
    return { status: "unavailable" };
  }
}
