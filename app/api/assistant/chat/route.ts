import { NextResponse } from "next/server";
import { checkRate, clientKey } from "@/lib/assistant/rate-limit";
import { navigate, needsLiveOpenings } from "@/lib/assistant/site-navigator";
import { loadOpenings, type OpeningsState } from "@/lib/careers-openings";
import { isLocale, LOCALE_COOKIE, type Locale } from "@/lib/i18n";

export const dynamic = "force-dynamic";

/**
 * "Ask Cloud Vantage" site navigator. Answers come from the in-house matcher over the site's
 * own content (lib/assistant/site-navigator.ts): no external AI service, no API key, no quota,
 * nothing about the visitor leaves this server. Language follows the page the visitor is on (the
 * body's `locale`, "en" or "ar"); the saved language cookie is only a fallback when the body has
 * no valid locale (and for errors raised before the body is read), so an English page never gets
 * Arabic replies just because Arabic was chosen earlier, and vice versa.
 */
const ERRORS = {
  en: {
    invalid: "Invalid request.", empty: "Please type a question.", tooLong: "Please keep your question under 500 characters.",
    busy: "You are sending questions very quickly. Please wait a moment and try again.",
  },
  ar: {
    invalid: "طلب غير صالح.", empty: "يُرجى كتابة سؤالك.", tooLong: "يُرجى ألا يتجاوز سؤالك 500 حرف.",
    busy: "أنت ترسل الأسئلة بسرعة كبيرة. يُرجى الانتظار قليلًا ثم المحاولة مجددًا.",
  },
} as const;

/** 500 characters of any script, JSON-escaped, fit well inside 8 KB; anything larger is rejected unread. */
const MAX_BODY_BYTES = 8 * 1024;

async function readBoundedText(req: Request): Promise<string | null> {
  if (Number(req.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return null;
  const reader = req.body?.getReader();
  if (!reader) return "";
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new TextDecoder().decode(Buffer.concat(chunks));
}

export async function POST(req: Request) {
  const cookieLocale = (req.headers.get("cookie") ?? "")
    .split(";")
    .map((c) => c.trim().split("="))
    .find(([name]) => name === LOCALE_COOKIE)?.[1];
  let locale: Locale = isLocale(cookieLocale) ? cookieLocale : "en";

  // Abuse guard: per-client and site-wide request limits (lib/assistant/rate-limit.ts).
  const retryAfter = checkRate(clientKey(req.headers));
  if (retryAfter > 0) {
    return NextResponse.json({ error: "RATE_LIMITED", reply: ERRORS[locale].busy, actionCards: [] },
      { status: 429, headers: { "Retry-After": String(retryAfter), "Cache-Control": "no-store" } });
  }

  let body: { message?: unknown; locale?: unknown };
  try {
    const text = await readBoundedText(req);
    if (text === null) {
      return NextResponse.json({ error: "PAYLOAD_TOO_LARGE", reply: ERRORS[locale].tooLong, actionCards: [] }, { status: 413 });
    }
    body = JSON.parse(text);
    if (!body || typeof body !== "object") throw new Error("not an object");
  } catch {
    return NextResponse.json({ error: "INVALID_JSON", reply: ERRORS[locale].invalid, actionCards: [] }, { status: 400 });
  }
  if (isLocale(body.locale)) locale = body.locale;

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) return NextResponse.json({ error: "EMPTY_MESSAGE", reply: ERRORS[locale].empty, actionCards: [] }, { status: 400 });
  if (message.length > 500) {
    return NextResponse.json({ error: "MESSAGE_TOO_LONG", reply: ERRORS[locale].tooLong, actionCards: [] }, { status: 400 });
  }

  const openingsState: OpeningsState = needsLiveOpenings(message, locale)
    ? await loadOpenings(locale, 1200)
    : { status: "unavailable" };

  const { reply, actionCards } = navigate(message, locale, openingsState);
  return NextResponse.json({ reply, actionCards }, { headers: { "Cache-Control": "no-store" } });
}
