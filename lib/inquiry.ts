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

    if (response.status !== 201) {
      throw new Error(`Inquiry submission failed with HTTP ${response.status}`);
    }

    const receipt: { referenceId: string } = await response.json();
    if (!receipt.referenceId) {
      throw new Error("Missing referenceId in server receipt");
    }

    return {
      referenceId: receipt.referenceId,
      reference: receipt.referenceId,
    };
  } catch (error: unknown) {
    if (error instanceof Error && error.name === "AbortError") {
      throw new Error("Inquiry submission timed out");
    }
    throw error;
  } finally {
    clearTimeout(timer);
  }
}
