/**
 * Origin of the Spring Boot API for server-side calls (route handlers and server components).
 * INQUIRY_API_URL may carry an optional /api/v1 suffix and a trailing slash; both are stripped, the
 * same way next.config.ts derives the /api/v1 rewrite target (which also validates the value at build).
 */
export const DEFAULT_API_ORIGIN = "http://localhost:8080";

export function apiOrigin(): { origin: string; configured: boolean } {
  const raw = process.env.INQUIRY_API_URL?.trim();
  const origin = (raw || DEFAULT_API_ORIGIN).replace(/\/api\/v1\/?$/, "").replace(/\/$/, "");
  return { origin, configured: Boolean(raw) };
}
