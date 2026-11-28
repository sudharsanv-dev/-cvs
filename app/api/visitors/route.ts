import { NextResponse, type NextRequest } from "next/server";

/**
 * Same-origin bridge for the footer visitor counter. Forwards to the API's
 * /api/v1/visitors/ping with the visitor's privacy signals, and answers 204 (widget hidden)
 * instead of an error when the API is unreachable, so pages never log failed requests.
 */
const API = (process.env.INQUIRY_API_URL || "http://localhost:8080").replace(/\/api\/v1\/?$/, "").replace(/\/$/, "");
const NO_STORE = { "Cache-Control": "no-store" };

export async function POST(req: NextRequest) {
  const headers = new Headers();
  for (const h of ["user-agent", "sec-gpc", "dnt", "x-forwarded-for", "x-real-ip"]) {
    const v = req.headers.get(h);
    if (v) headers.set(h, v);
  }
  // Only the staff-session signal is forwarded, never the cookie value.
  if (req.cookies.has("CVS_STAFF_SESSION")) headers.set("cookie", "CVS_STAFF_SESSION=1");
  try {
    const res = await fetch(`${API}/api/v1/visitors/ping`, { method: "POST", headers, cache: "no-store", signal: AbortSignal.timeout(2500) });
    if (!res.ok) return new NextResponse(null, { status: 204, headers: NO_STORE });
    const { live, today } = (await res.json()) as { live?: unknown; today?: unknown };
    if (typeof live !== "number" || typeof today !== "number") return new NextResponse(null, { status: 204, headers: NO_STORE });
    return NextResponse.json({ live, today }, { headers: NO_STORE });
  } catch {
    return new NextResponse(null, { status: 204, headers: NO_STORE });
  }
}
