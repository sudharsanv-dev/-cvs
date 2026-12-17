/**
 * Small in-memory sliding-window limiter for the public assistant endpoint (/api/assistant/chat).
 * Per client IP plus one site-wide cap, so a script cannot turn the chat into a load generator for
 * the careers API behind it. State lives in this server process (on Cloudflare Workers: per
 * isolate), which is enough to blunt abuse; it is not a billing-grade quota.
 */

type Window = { minute: number[]; hour: number[] };

const PER_IP_MINUTE = positive(process.env.ASSISTANT_RATE_PER_MINUTE, 30);
const PER_IP_HOUR = positive(process.env.ASSISTANT_RATE_PER_HOUR, 600);
const GLOBAL_MINUTE = positive(process.env.ASSISTANT_RATE_GLOBAL_PER_MINUTE, 600);
const MAX_TRACKED_CLIENTS = 10_000;

const clients = new Map<string, Window>();
let global: number[] = [];

function positive(raw: string | undefined, fallback: number): number {
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
}

function prune(times: number[], now: number, span: number): number[] {
  let i = 0;
  while (i < times.length && times[i] <= now - span) i++;
  return i ? times.slice(i) : times;
}

/**
 * The client address as seen by the edge: Cloudflare's CF-Connecting-IP, else the left-most
 * X-Forwarded-For entry, else X-Real-IP. Spoofable when the server is reached directly, which is why
 * the site-wide cap exists as well.
 */
export function clientKey(headers: Headers): string {
  const cf = headers.get("cf-connecting-ip")?.trim();
  if (cf) return cf;
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  if (forwarded) return forwarded;
  return headers.get("x-real-ip")?.trim() || "unknown";
}

/** Records one request; returns the seconds to wait when it is over a limit, otherwise 0. */
export function checkRate(key: string, now = Date.now()): number {
  global = prune(global, now, 60_000);
  if (global.length >= GLOBAL_MINUTE) return Math.max(1, Math.ceil((global[0] + 60_000 - now) / 1000));

  const entry = clients.get(key) ?? { minute: [], hour: [] };
  entry.minute = prune(entry.minute, now, 60_000);
  entry.hour = prune(entry.hour, now, 3_600_000);
  if (entry.minute.length >= PER_IP_MINUTE) return Math.max(1, Math.ceil((entry.minute[0] + 60_000 - now) / 1000));
  if (entry.hour.length >= PER_IP_HOUR) return Math.max(1, Math.ceil((entry.hour[0] + 3_600_000 - now) / 1000));

  entry.minute.push(now);
  entry.hour.push(now);
  global.push(now);
  clients.delete(key); // re-insert: Map keeps insertion order, so the oldest client is evicted first
  clients.set(key, entry);
  if (clients.size > MAX_TRACKED_CLIENTS) clients.delete(clients.keys().next().value as string);
  return 0;
}
