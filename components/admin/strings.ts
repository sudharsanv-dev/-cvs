import type { Locale } from "@/lib/i18n";

/**
 * Admin panel copy (English + Arabic). Kept with the admin components on purpose: the private
 * panel is not site content and is never edited through content/site.ts.
 */
const en = {
  login: {
    title: "Admin Login",
    intro: "Sign in with your admin email and password.",
    email: "Email",
    password: "Password",
    showPassword: "Show password",
    hidePassword: "Hide password",
    submit: "Sign in",
    submitting: "Signing in…",
    or: "or",
    sso: "Sign in with company account",
    checking: "Checking your session…",
    required: "Enter your email and password.",
    errors: {
      invalid: "Email or password is incorrect.",
      locked: "Too many failed attempts. Try again in 15 minutes, or ask an administrator to unlock your account.",
      rate_limited: "Too many sign-in attempts from this network. Please wait a few minutes and try again.",
      setup: "Company sign-in hasn’t been configured yet. Use your admin email and password, or contact your IT administrator.",
      setupRequired: "Admin sign-in hasn’t been set up yet. Ask your IT administrator to create the first admin account.",
      unavailable: "The admin service is unavailable right now. Please try again in a few minutes.",
      forbidden: "Your company account is not in the staff inbox group. Ask a manager for access.",
      signin: "Sign-in did not complete. Please try again.",
      signed_out: "Your session has ended. Please sign in again.",
      expired: "The sign-in form expired. Please try again.",
    } as Record<string, string>,
  },
};

type Strings = typeof en;

const ar: Strings = {
  login: {
    title: "دخول الإدارة",
    intro: "سجّل الدخول باستخدام البريد الإلكتروني وكلمة المرور الخاصين بالإدارة.",
    email: "البريد الإلكتروني",
    password: "كلمة المرور",
    showPassword: "إظهار كلمة المرور",
    hidePassword: "إخفاء كلمة المرور",
    submit: "تسجيل الدخول",
    submitting: "جارٍ تسجيل الدخول…",
    or: "أو",
    sso: "الدخول بحساب الشركة",
    checking: "جارٍ التحقق من الجلسة…",
    required: "أدخل البريد الإلكتروني وكلمة المرور.",
    errors: {
      invalid: "البريد الإلكتروني أو كلمة المرور غير صحيحة.",
      locked: "محاولات فاشلة كثيرة. حاول مرة أخرى بعد 15 دقيقة، أو اطلب من المسؤول إلغاء قفل حسابك.",
      rate_limited: "محاولات دخول كثيرة من هذه الشبكة. يرجى الانتظار بضع دقائق ثم المحاولة مرة أخرى.",
      setup: "لم يتم إعداد تسجيل الدخول بحساب الشركة بعد. استخدم البريد الإلكتروني وكلمة المرور الخاصين بالإدارة، أو تواصل مع مسؤول تقنية المعلومات.",
      setupRequired: "لم يتم إعداد دخول الإدارة بعد. اطلب من مسؤول تقنية المعلومات إنشاء أول حساب مسؤول.",
      unavailable: "خدمة الإدارة غير متاحة حاليًا. يرجى المحاولة مرة أخرى بعد بضع دقائق.",
      forbidden: "حساب الشركة الخاص بك ليس ضمن مجموعة صندوق وارد الموظفين. اطلب الصلاحية من المدير.",
      signin: "لم يكتمل تسجيل الدخول. يرجى المحاولة مرة أخرى.",
      signed_out: "انتهت جلستك. يرجى تسجيل الدخول مرة أخرى.",
      expired: "انتهت صلاحية نموذج الدخول. يرجى المحاولة مرة أخرى.",
    },
  },
};

export const adminStrings: Record<Locale, Strings> = { en, ar };
export type AdminStrings = Strings;
