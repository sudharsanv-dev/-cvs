import type { Metadata } from "next";
import { getLocale } from "@/lib/i18n-server";

export const metadata: Metadata = { title: "Admin Login", robots: { index: false, follow: false } };

export default async function AdminLogin({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const ar = (await getLocale()) === "ar";
  const needsSetup = (await searchParams).error === "setup";
  return <section className="site-container flex justify-center py-20">
    <div className="glass squircle w-full max-w-md rounded-card p-8">
      <h1 className="type-section">{ar ? "دخول الإدارة" : "Admin Login"}</h1>
      {needsSetup ? <p role="alert" className="my-5 text-ink-2">
        {ar ? "لم يتم إعداد تسجيل الدخول بحساب الشركة بعد. تواصل مع مسؤول تقنية المعلومات لتفعيل الوصول." : "Company sign-in hasn’t been configured yet. Contact your IT administrator to enable access."}
      </p> : <>
      <p className="my-5 text-ink-2">{ar ? "استخدم حساب الشركة للوصول إلى لوحة الإدارة." : "Use your company account to access the staff dashboard."}</p>
      <a className="inline-flex min-h-11 items-center rounded-full bg-action px-5 font-semibold text-white hover:bg-action-hover"
        href="/api/v1/auth/login">{ar ? "الدخول بحساب الشركة" : "Sign in with company account"}</a>
      </>}
    </div>
  </section>;
}
