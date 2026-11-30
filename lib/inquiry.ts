/**
 * Inquiry submission client.
 *
 * Stage 8: Real client sending POST /api/v1/inquiries with Idempotency-Key.
 * Same-origin request rewritten by next.config.ts to the Spring Boot backend.
 */

export interface InquiryInput {
  inquiryType: string;
  /** Stable service slug ("Interested in"), validated by the API against its service list. */
  serviceInterest?: string;
  /** Same-site page the visitor came from, e.g. /services/payroll. */
  originPath?: string;
  fullName: string;
  email: string;
  phone?: string;
  company?: string;
  message: string;
  privacyAccepted: boolean;
  privacyNoticeVersion: string;
  marketingConsent?: boolean;
  website?: string; // honeypot field
  sourcePath?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
}

export interface InquiryReceipt {
  referenceId: string;
  reference: string;
}

/** A field the API rejected (problem+json `errors[]`; `field` matches an InquiryInput key). */
export interface InquiryFieldError {
  field: string;
  message: string;
}

/**
 * Failed submission. `kind` lets a form choose its message:
 * - "validation": HTTP 400 with field errors (map them onto the form fields)
 * - "rateLimited": HTTP 429 (`retryAfterSeconds` from Retry-After when present)
 * - "server": any other HTTP failure (5xx, unexpected 4xx, missing receipt)
 * - "network": offline, DNS failure or timeout
 */
export class InquiryError extends Error {
  constructor(
    public readonly kind: "validation" | "rateLimited" | "server" | "network",
    message: string,
    public readonly status?: number,
    public readonly fieldErrors: InquiryFieldError[] = [],
    public readonly retryAfterSeconds?: number,
  ) {
    super(message);
    this.name = "InquiryError";
  }
}

/** Retry-After is either delay-seconds or an HTTP date (RFC 9110 §10.2.3). */
function parseRetryAfter(value: string | null): number | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  if (/^\d+$/.test(trimmed)) return parseInt(trimmed, 10);
  const date = Date.parse(trimmed);
  if (Number.isNaN(date)) return undefined;
  return Math.max(0, Math.ceil((date - Date.now()) / 1000));
}

/** Reads problem+json `errors[]` defensively (the body may be missing or not JSON). */
async function readFieldErrors(response: Response): Promise<InquiryFieldError[]> {
  try {
    const body = (await response.json()) as { errors?: unknown } | null;
    const errors = body?.errors;
    if (!Array.isArray(errors)) return [];
    return errors.flatMap((e: { field?: unknown; message?: unknown } | null) =>
      e && typeof e.field === "string"
        ? [{ field: e.field, message: typeof e.message === "string" ? e.message : "" }]
        : [],
    );
  } catch {
    return [];
  }
}

/**
 * Generate a cryptographically secure RFC 4122 UUIDv4 for idempotency tracking.
 * Prefers crypto.randomUUID(), with a UUIDv4 fallback using crypto.getRandomValues().
 * Throws an Error if secure randomness is unavailable in the environment.
 */
export function generateIdempotencyKey(): string {
  if (typeof crypto !== "undefined") {
    if (typeof crypto.randomUUID === "function") {
      return crypto.randomUUID();
    }
    if (typeof crypto.getRandomValues === "function") {
      const bytes = new Uint8Array(16);
      crypto.getRandomValues(bytes);
      // Per RFC 4122 §4.4: set version to 4 (0100) and variant to 10xx
      bytes[6] = (bytes[6] & 0x0f) | 0x40;
      bytes[8] = (bytes[8] & 0x3f) | 0x80;
      const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
      return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
    }
  }
  throw new Error("Secure random number generator is unavailable.");
}

/**
 * Submit an enterprise HCM inquiry to the backend API.
 * Uses the supplied idempotencyKey (or generates one) and enforces a 15-second AbortController timeout.
 */
export async function submitInquiry(
  data: InquiryInput,
  idempotencyKey?: string,
  timeoutMs: number = 15000
): Promise<InquiryReceipt> {
  const key = idempotencyKey || generateIdempotencyKey();

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch("/api/v1/inquiries", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": key,
      },
      body: JSON.stringify(data),
      signal: controller.signal,
    });

    if (response.status === 429) {
      throw new InquiryError("rateLimited", "Inquiry rate limited", 429, [], parseRetryAfter(response.headers.get("Retry-After")));
    }
    if (response.status === 400) {
      const fieldErrors = await readFieldErrors(response);
      throw new InquiryError(fieldErrors.length ? "validation" : "server", "Inquiry rejected", 400, fieldErrors);
    }
    if (response.status !== 201) {
      throw new InquiryError("server", `Inquiry submission failed with HTTP ${response.status}`, response.status);
    }

    const receipt = (await response.json().catch(() => ({}))) as { referenceId?: string };
    if (!receipt.referenceId) {
      throw new InquiryError("server", "Missing referenceId in server receipt", response.status);
    }

    return {
      referenceId: receipt.referenceId,
      reference: receipt.referenceId,
    };
  } catch (error: unknown) {
    if (error instanceof InquiryError) throw error;
    if (error instanceof Error && error.name === "AbortError") {
      throw new InquiryError("network", "Inquiry submission timed out");
    }
    throw new InquiryError("network", error instanceof Error ? error.message : "Inquiry submission failed");
  } finally {
    clearTimeout(timer);
  }
}
