import Link from "@/components/localized-link";
import type { ComponentProps, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "text";

const buttonStyles: Record<ButtonVariant, string> = {
  primary:
    "rounded-full border border-[var(--sig-pill-active-border)] bg-[linear-gradient(180deg,#217BF4_0%,#1158C2_100%)] px-6 text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.36),0_8px_22px_-8px_rgb(30_116_232/0.65)] hover:brightness-110 hover:-translate-y-0.5",
  secondary:
    "glass squircle rounded-full px-6 text-ink hover:text-link hover:-translate-y-0.5",
  text:
    "px-0 text-link underline underline-offset-4 hover:text-ink",
};

/** Link styled as a button: pill shape, min 48px tall (touch target). */
export function ButtonLink({
  variant = "primary",
  className = "",
  children,
  ...props
}: ComponentProps<typeof Link> & { variant?: ButtonVariant; children: ReactNode }) {
  const base =
    variant === "text"
      ? "inline-flex min-h-11 items-center gap-2 font-semibold transition-colors"
      : "inline-flex min-h-12 items-center justify-center gap-2 py-2.5 font-semibold transition-all duration-200";
  return (
    <Link className={`${base} ${buttonStyles[variant]} ${className}`} {...props}>
      {children}
    </Link>
  );
}

/** Small glass label above a heading, e.g. "Oracle Partner". */
export function Eyebrow({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <p
      className={`inline-flex items-center gap-2 rounded-full border border-[var(--sig-pill-border)] bg-[var(--sig-pill-bg)] px-3.5 py-1 text-xs font-semibold text-[#C7E2FF] backdrop-blur-md shadow-[inset_0_1px_0_rgb(255_255_255/0.12)] ${className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-[#60A5FA] shadow-[0_0_8px_#60A5FA]" />
      {children}
    </p>
  );
}

/** Small pill label, e.g. "Illustrative". */
export function BadgeLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`mb-3 inline-block rounded-full border border-[var(--sig-pill-border)] bg-[var(--sig-pill-bg)] px-3 py-1 text-xs font-semibold text-[#93C5FD] backdrop-blur-md ${className}`}
    >
      {children}
    </span>
  );
}

