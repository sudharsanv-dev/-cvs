import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

type ButtonVariant = "primary" | "secondary" | "text";

const buttonStyles: Record<ButtonVariant, string> = {
  primary:
    "rounded-full bg-action px-6 text-white shadow-action hover:bg-action-hover",
  secondary:
    "glass squircle rounded-full px-6 text-ink hover:text-link",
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
      : "inline-flex min-h-12 items-center justify-center gap-2 py-2.5 font-semibold transition-colors";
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
      className={`glass squircle inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-semibold text-ink ${className}`}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-accent-line" />
      {children}
    </p>
  );
}

/** Small pill label, e.g. "Illustrative". */
export function BadgeLabel({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={`mb-3 inline-block rounded-full border border-hairline bg-chrome px-3 py-1 text-xs font-semibold text-link ${className}`}
    >
      {children}
    </span>
  );
}

/** Standard section heading block. */
export function SectionHeading({
  eyebrow,
  title,
  intro,
  id,
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  id?: string;
}) {
  return (
    <div className="mb-10 md:mb-14">
      {eyebrow && <Eyebrow className="mb-3">{eyebrow}</Eyebrow>}
      <h2 id={id} className="type-section">
        {title}
      </h2>
      {intro && <p className="text-measure mt-4 text-lg">{intro}</p>}
    </div>
  );
}
