import type { Metadata } from "next";
import { StaffInbox } from "@/components/admin/staff-inbox";
import { siteFor } from "@/content";

/**
 * Private staff inbox. Sign-in, every read and every write are enforced by the Spring Boot API
 * (company SSO via OpenID Connect, staff/manager roles, CSRF); this page only renders what the
 * API allows. Internal tool: English, never indexed, never cached (rendered per request).
 */
export const metadata: Metadata = {
  title: "Staff inbox",
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminPage() {
  const services = siteFor("en").collections.services.entries;
  return <StaffInbox serviceNames={Object.fromEntries(services.map((s) => [s.slug, s.shortTitle ?? s.title]))} />;
}
