/**
 * In-memory sliding window rate limiter for the AI Assistant.
 * Keeps all state in memory; never logs or persists client transcripts, audio, or tokens.
 */

interface LimitEntry {
  timestamps: number[];
  lastAttempt?: number;
  issuingToken?: boolean;
}

const chatIpMap = new Map<string, LimitEntry>();
const tokenIpMap = new Map<string, LimitEntry>();

// Maximum tracked entries to prevent memory exhaustion
const MAX_TRACKED_IPS = 5000;
const LIVE_DEBOUNCE_MS = 5000;

function pruneOld(map: Map<string, LimitEntry>, windowMs: number, now: number) {
  if (map.size > MAX_TRACKED_IPS) {
    for (const [ip, entry] of map.entries()) {
      entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);
      if (entry.timestamps.length === 0 && !entry.issuingToken && now - (entry.lastAttempt ?? -Infinity) >= LIVE_DEBOUNCE_MS) {
        map.delete(ip);
      }
    }
  }
}

/**
 * Checks and records a chat request.
 * Limits to 10 requests per 60 seconds per IP.
 */
export function checkChatRateLimit(clientIp: string): { allowed: boolean; retryAfterSeconds: number } {
  const now = Date.now();
  const windowMs = 60 * 1000;
  const maxRequests = 10;

  pruneOld(chatIpMap, windowMs, now);

  const entry = chatIpMap.get(clientIp) || { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (entry.timestamps.length >= maxRequests) {
    const oldestInWindow = entry.timestamps[0];
    const retryAfter = Math.ceil((oldestInWindow + windowMs - now) / 1000);
    return { allowed: false, retryAfterSeconds: Math.max(1, retryAfter) };
  }

  entry.timestamps.push(now);
  chatIpMap.set(clientIp, entry);
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Reserve one mint at a time per client. Only credentials actually issued count
 * toward the ten-minute allowance. Failed mints still get a short retry delay.
 */
export function reserveLiveToken(clientIp: string):
  | { allowed: true; finish: (issued: boolean) => void }
  | { allowed: false; reason: string; retryAfterSeconds: number } {
  const now = Date.now();
  const windowMs = 600 * 1000;
  const isDev = process.env.NODE_ENV !== "production";
  const maxTokens = isDev ? 30 : 3;
  const debounceMs = isDev ? 1000 : LIVE_DEBOUNCE_MS;

  pruneOld(tokenIpMap, windowMs, now);

  const entry = tokenIpMap.get(clientIp) || { timestamps: [] };
  entry.timestamps = entry.timestamps.filter((t) => now - t < windowMs);

  if (entry.timestamps.length >= maxTokens) {
    const oldestInWindow = entry.timestamps[0];
    const retryAfter = Math.ceil((oldestInWindow + windowMs - now) / 1000);
    return {
      allowed: false,
      reason: "Voice session limit reached (3 sessions per 10 minutes). Please use text chat or try again later.",
      retryAfterSeconds: Math.max(1, retryAfter),
    };
  }

  const elapsed = now - (entry.lastAttempt ?? -Infinity);
  if (entry.issuingToken || elapsed < debounceMs) {
    return {
      allowed: false,
      reason: "Please wait a moment before starting another voice connection.",
      retryAfterSeconds: Math.max(1, Math.ceil((debounceMs - elapsed) / 1000)),
    };
  }

  entry.issuingToken = true;
  entry.lastAttempt = now;
  tokenIpMap.set(clientIp, entry);
  return {
    allowed: true,
    finish(issued) {
      entry.issuingToken = false;
      if (issued) entry.timestamps.push(Date.now());
    },
  };
}

/**
 * Convenience rate limit check for live tokens that records consumption immediately.
 */
export function checkLiveTokenRateLimit(clientIp: string): {
  allowed: boolean;
  reason?: string;
  retryAfterSeconds: number;
} {
  const result = reserveLiveToken(clientIp);
  if (!result.allowed) {
    return {
      allowed: false,
      reason: result.reason,
      retryAfterSeconds: result.retryAfterSeconds,
    };
  }
  result.finish(true);
  return { allowed: true, retryAfterSeconds: 0 };
}

/**
 * Extracts a normalized client IP from request headers.
 */
export function extractClientIp(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) {
    const parts = xff.split(",");
    const clientCandidate = parts[0]?.trim();
    if (clientCandidate) return clientCandidate;
  }
  const realIp = headers.get("x-real-ip");
  if (realIp?.trim()) return realIp.trim();
  return "127.0.0.1";
}
