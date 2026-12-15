import type { Metadata } from "next";
import { AdminLoginForm } from "@/components/admin/login-form";
import { getLocale } from "@/lib/i18n-server";

export const metadata: Metadata = { title: "Admin Login", robots: { index: false, follow: false, nocache: true } };

/** Error codes the API redirects back with (company sign-in) or the panel sends after a session ends. */
const KNOWN_ERRORS = new Set(["setup", "unavailable", "forbidden", "signin", "locked", "signed_out"]);

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const locale = await getLocale();
  const error = (await searchParams).error;
  return (
    <section className="sig-page site-container flex justify-center py-16 md:py-20">
      <AdminLoginForm locale={locale} initialError={error && KNOWN_ERRORS.has(error) ? error : null} />
    </section>
  );
}
