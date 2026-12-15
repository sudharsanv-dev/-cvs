import type { Metadata } from "next";
import { StaffInbox } from "@/components/admin/staff-inbox";
import { siteFor } from "@/content";
import { getLocale } from "@/lib/i18n-server";

/**
 * Private admin panel. Sign-in, every read and every write are enforced by the Spring Boot API
 * (email + password or company SSO, staff/manager/admin roles, CSRF); this page only renders what
 * the API allows. The inquiry and application inboxes are English; the profile, users and email
 * settings follow the page language (/admin or /ar/admin). Never indexed, never cached.
 */
export const metadata: Metadata = {
  title: "Staff inbox",
  robots: { index: false, follow: false, nocache: true },
};

export default async function AdminPage() {
  const services = siteFor("en").collections.services.entries;
  return (
    <div className="sig-page">
      <StaffInbox
        locale={await getLocale()}
        serviceNames={Object.fromEntries(services.map((s) => [s.slug, s.shortTitle ?? s.title]))}
      />
    </div>
  );
}
