/** Shared admin-panel formatting (inquiries and applications). */
export type EmailDelivery = "PENDING" | "SENT" | "FAILED" | "SKIPPED" | "NONE";

/** Email notification status, shown honestly: SKIPPED means mail sending is switched off (nothing was sent). */
export const EMAIL_LABEL: Record<EmailDelivery, string> = {
  PENDING: "Pending",
  SENT: "Sent",
  FAILED: "Failed",
  SKIPPED: "Not sent (mail disabled)",
  NONE: "None",
};

export const formatTime = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(iso));
