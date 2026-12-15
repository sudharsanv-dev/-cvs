"use client";

import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import Link from "@/components/localized-link";
import type { SiteContent } from "@/content";
import { submitInquiry, generateIdempotencyKey, InquiryError, type InquiryInput } from "@/lib/inquiry";

interface FormValues {
  inquiryType: string;
  /** Optional service slug ("Interested in"); kept separate from inquiryType. */
  serviceInterest: string;
  fullName: string;
  email: string;
  phone: string;
  company: string;
  message: string;
  privacyAccepted: boolean;
  marketingConsent: boolean;
  website: string; // honeypot
}

type FormErrors = Partial<Record<keyof FormValues, string>>;

const initialValues: FormValues = {
  inquiryType: "",
  serviceInterest: "",
  fullName: "",
  email: "",
  phone: "",
  company: "",
  message: "",
  privacyAccepted: false,
  marketingConsent: false,
  website: "",
};

export function InquiryForm({
  brand,
  contactPage,
  retryWords,
  interest,
  serviceOptions,
  initialService,
  chips = false,
  optionalLabel,
  heading,
  originPath,
}: {
  brand: SiteContent["brand"];
  contactPage: SiteContent["contactPage"];
  retryWords: SiteContent["ui"]["contactRetry"];
  /** "Interested in" field labels. */
  interest: SiteContent["ui"]["contactInterest"];
  /** Services a visitor can pick: stable slug + localised name. */
  serviceOptions: { value: string; label: string }[];
  /** Validated ?service= slug from a service page ("Interested in: Payroll" pre-selected). */
  initialService?: string;
  chips?: boolean;
  optionalLabel?: string;
  heading?: string;
  /** Validated ?from= page the visitor came from, saved with the inquiry. */
  originPath?: string;
}) {
  const f = contactPage.form;
  const [expanded, setExpanded] = useState(false);

  const [values, setValues] = useState<FormValues>(() => ({ ...initialValues, serviceInterest: initialService ?? "" }));
  const [errors, setErrors] = useState<FormErrors>({});
  const [hasSubmitted, setHasSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const receiptRef = useRef<HTMLDivElement>(null);
  const idempotencyKeyRef = useRef<string | null>(null);

  // Focus receipt when successfully received
  useEffect(() => {
    if (receipt && receiptRef.current) {
      receiptRef.current.focus();
    }
  }, [receipt]);

  function validate(fields: FormValues): FormErrors {
    const errs: FormErrors = {};

    // Inquiry type
    if (!fields.inquiryType.trim()) {
      errs.inquiryType = f.inquiryType.errorRequired;
    }

    // Full name
    if (!fields.fullName.trim()) {
      errs.fullName = f.fullName.errorRequired;
    } else if (fields.fullName.trim().length > 150) {
      errs.fullName = f.fullName.errorMaxLength;
    }

    // Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!fields.email.trim()) {
      errs.email = f.email.errorRequired;
    } else if (!emailRegex.test(fields.email.trim())) {
      errs.email = f.email.errorInvalid;
    } else if (fields.email.trim().length > 254) {
      errs.email = f.email.errorMaxLength;
    }

    // Phone (optional)
    if (fields.phone.trim().length > 32) {
      errs.phone = f.phone.errorMaxLength;
    }

    // Company (optional)
    if (fields.company.trim().length > 150) {
      errs.company = f.company.errorMaxLength;
    }

    // Message
    if (!fields.message.trim()) {
      errs.message = f.message.errorRequired;
    } else if (fields.message.trim().length > 5000) {
      errs.message = f.message.errorMaxLength;
    }

    // Privacy consent
    if (!fields.privacyAccepted) {
      errs.privacyAccepted = f.privacyAccepted.errorRequired;
    }

    return errs;
  }

  /** Localized message for a field the API rejected (the API's own text is English-only). */
  function serverFieldMessage(key: keyof FormValues): string {
    switch (key) {
      case "email":
        return f.email.errorInvalid;
      case "privacyAccepted":
        return f.privacyAccepted.errorRequired;
      case "serviceInterest":
        return retryWords.fieldInvalid.replace("{label}", interest.label);
      case "marketingConsent":
        return retryWords.fieldInvalid.replace("{label}", f.marketingConsent.label);
      case "inquiryType":
      case "fullName":
      case "phone":
      case "company":
      case "message":
        return retryWords.fieldInvalid.replace("{label}", f[key].label);
      default:
        return retryWords.sendFailed;
    }
  }

  function handleChange(
    e: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) {
    // Reset idempotency key when user edits any field so subsequent submission creates a new key
    idempotencyKeyRef.current = null;

    const { name, value, type } = e.target;
    const checked = (e.target as HTMLInputElement).checked;

    const updated = {
      ...values,
      [name]: type === "checkbox" ? checked : value,
    };

    setValues(updated);

    // Re-validate field on change only after user has attempted submission
    if (hasSubmitted) {
      const fieldErrors = validate(updated);
      setErrors((prev) => ({
        ...prev,
        [name]: fieldErrors[name as keyof FormValues],
      }));
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setHasSubmitted(true);
    setSubmitError(null);

    const validationErrors = validate(values);
    if (validationErrors.company || validationErrors.phone) setExpanded(true);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      // Focus error summary on failed validation
      setTimeout(() => {
        errorSummaryRef.current?.focus();
      }, 50);
      return;
    }

    setIsSubmitting(true);

    // Maintain ONE idempotency key per form attempt: reuse on retry while payload is unchanged
    if (!idempotencyKeyRef.current) {
      try {
        idempotencyKeyRef.current = generateIdempotencyKey();
      } catch {
        setIsSubmitting(false);
        setSubmitError(retryWords.keyFailed);
        return;
      }
    }

    try {
      // Gather UTM parameters and source path from browser context
      const urlParams = typeof window !== "undefined"
        ? new URLSearchParams(window.location.search)
        : null;

      const payload: InquiryInput = {
        inquiryType: values.inquiryType,
        serviceInterest: values.serviceInterest || undefined,
        originPath,
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phone: values.phone.trim() || undefined,
        company: values.company.trim() || undefined,
        message: values.message.trim(),
        privacyAccepted: values.privacyAccepted,
        privacyNoticeVersion: contactPage.privacyNoticeVersion,
        marketingConsent: values.marketingConsent,
        website: values.website,
        sourcePath: typeof window !== "undefined" ? window.location.pathname : "/contact",
        utmSource: urlParams?.get("utm_source")?.slice(0, 100) || undefined,
        utmMedium: urlParams?.get("utm_medium")?.slice(0, 100) || undefined,
        utmCampaign: urlParams?.get("utm_campaign")?.slice(0, 100) || undefined,
      };

      const res = await submitInquiry(payload, idempotencyKeyRef.current);
      setReceipt(res.referenceId);
      // Reset idempotency key after successful receipt
      idempotencyKeyRef.current = null;
    } catch (error: unknown) {
      // Keep idempotencyKeyRef.current intact so retrying without editing reuses the key
      if (error instanceof InquiryError && error.kind === "validation") {
        // 400 problem+json: put each error on the matching field (localized), then focus the summary.
        const serverErrors: FormErrors = {};
        for (const { field } of error.fieldErrors) {
          if (!(field in initialValues) || field === "website") continue;
          const key = field as keyof FormValues;
          serverErrors[key] = serverFieldMessage(key);
        }
        if (Object.keys(serverErrors).length > 0) {
          if (serverErrors.company || serverErrors.phone) setExpanded(true);
          setErrors(serverErrors);
          setTimeout(() => errorSummaryRef.current?.focus(), 50);
          return;
        }
      }
      if (error instanceof InquiryError && error.kind === "rateLimited") {
        const seconds = error.retryAfterSeconds;
        setSubmitError(
          seconds && seconds > 0
            ? retryWords.rateLimitedWait.replace("{minutes}", String(Math.max(1, Math.ceil(seconds / 60))))
            : retryWords.rateLimited,
        );
        return;
      }
      // 5xx, network failure, timeout or an unmapped 400: generic retry message.
      setSubmitError(
        retryWords.sendFailed
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleReset() {
    setValues({ ...initialValues, serviceInterest: initialService ?? "" });
    setErrors({});
    setExpanded(false);
    setHasSubmitted(false);
    setReceipt(null);
    setSubmitError(null);
    idempotencyKeyRef.current = null;
  }

  function focusField(fieldId: string) {
    const el = document.getElementById(fieldId);
    if (el) {
      el.focus();
    }
  }

  // Success receipt view
  if (receipt) {
    return (
      <div
        ref={receiptRef}
        tabIndex={-1}
        role="status"
        aria-labelledby="receipt-title"
        className="rounded-card border border-action/40 bg-action/10 p-6 sm:p-8 md:p-10 space-y-6 focus:outline-none"
      >
        <div className="flex items-center gap-4">
          <svg
            aria-hidden="true"
            viewBox="0 0 48 48"
            className="size-12 shrink-0 text-accent-line"
            fill="none"
            stroke="currentColor"
            strokeWidth="3"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <circle cx="24" cy="24" r="21" className="opacity-30 stroke-accent-line" />
            <path className="draw-check" pathLength={1} d="M14 24l7 7 13-13" />
          </svg>
          <div className="space-y-1">
            <h2 id="receipt-title" className="text-2xl font-bold text-ink">
              {f.receipt.title}
            </h2>
            <p className="text-base text-ink-2 leading-relaxed">
              {f.receipt.message}
            </p>
          </div>
        </div>

        <div className="rounded-control border border-hairline bg-raised p-4 sm:p-5 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-link">
            {f.receipt.referenceLabel}
          </p>
          <p className="font-mono text-lg sm:text-xl font-bold text-ink select-all break-all">
            {receipt}
          </p>
          <p className="text-xs text-ink-2/80 pt-1">
            {f.receipt.referenceNote}
          </p>
        </div>

        <div>
          <button
            type="button"
            onClick={handleReset}
            className="min-h-11 inline-flex items-center justify-center rounded-full bg-action px-6 py-2.5 font-semibold text-white shadow-action hover:bg-action-hover transition-colors"
          >
            {f.receipt.resetButton}
          </button>
        </div>
      </div>
    );
  }

  const showOptional = !optionalLabel || expanded || Boolean(errors.company || errors.phone);
  const errorKeys = (Object.keys(errors) as (keyof FormValues)[]).filter((k) => errors[k]);
  const hasErrors = errorKeys.length > 0;

  return (
    <>
      <noscript>
        <div className="rounded-control border border-line/40 bg-chrome p-4 mb-6 text-sm text-ink-2 space-y-2">
          <p className="font-semibold text-ink">{f.noscript.message}</p>
          <p>
            <a href={`mailto:${brand.email}`} className="link-inline">
              <span dir="ltr">{brand.email}</span>
            </a>{" "}
            &middot;{" "}
            <a href={brand.phoneHref} className="link-inline">
              <span dir="ltr">{brand.phone}</span>
            </a>
          </p>
        </div>
      </noscript>

      <form
        method="post"
        action="/contact"
        noValidate
        onSubmit={handleSubmit}
      >
        <fieldset disabled={isSubmitting} className="min-w-0 space-y-6">
          <div>
            <h2 id="inquiry-form-title" className="text-2xl font-bold text-ink">{heading ?? f.heading}</h2>
            <p className="mt-1 text-sm text-ink-2">{f.instructions}</p>
          </div>

          {/* Error Summary Banner (WCAG 2.2 AA) */}
          {hasSubmitted && hasErrors && (
            <div
              ref={errorSummaryRef}
              tabIndex={-1}
              role="alert"
              aria-labelledby="error-summary-title"
              className="rounded-control border border-invalid bg-invalid/10 p-5 focus:outline-none focus:ring-2 focus:ring-invalid"
            >
              <h3 id="error-summary-title" className="text-base font-semibold text-invalid">
                {f.errorSummaryTitle}
              </h3>
              <p className="mt-1 text-xs text-ink-2">
                {f.errorSummaryDescription}
              </p>
              <ul className="mt-3 list-disc ps-5 space-y-1 text-sm text-invalid">
                {errorKeys.map((key) => {
                  const msg = errors[key];
                  if (!msg) return null;
                  return (
                    <li key={key}>
                      <a
                        href={`#${key}`}
                        onClick={(e) => {
                          e.preventDefault();
                          focusField(key);
                        }}
                        className="underline hover:text-ink focus:outline-none"
                      >
                        {msg}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {/* Submission Retry Error */}
          {submitError && (
            <div
              role="alert"
              className="rounded-control border border-invalid bg-invalid/10 p-4 text-sm text-invalid space-y-1"
            >
              <p className="font-semibold">{f.retry.title}</p>
              <p className="text-ink-2 leading-relaxed">
                {submitError}{" "}
                <a href={`mailto:${brand.email}`} className="link-inline text-link hover:text-ink">
                  {retryWords.email} <span dir="ltr">{brand.email}</span>
                </a>{" "}
                {retryWords.or}{" "}
                <a href={brand.phoneHref} className="link-inline text-link hover:text-ink">
                  {retryWords.call} <span dir="ltr">{brand.phone}</span>
                </a>
                .
              </p>
            </div>
          )}

        {/* Inquiry Type */}
        <div className="form-field-enter form-field-enter-1">
          <label htmlFor="inquiryType" className="block text-sm font-semibold text-ink mb-1.5">
            {f.inquiryType.label} <span aria-hidden="true" className="text-invalid">*</span>
          </label>
          <select
            id="inquiryType"
            name="inquiryType"
            required
            value={values.inquiryType}
            onChange={handleChange}
            aria-invalid={Boolean(errors.inquiryType)}
            aria-describedby={errors.inquiryType ? "inquiryType-error" : undefined}
            className={`min-h-11 w-full rounded-control border bg-chrome px-4 py-2.5 text-base text-ink focus:outline-none focus:ring-2 transition-colors ${
              errors.inquiryType
                ? "border-invalid focus:border-invalid focus:ring-invalid/40"
                : "border-ink-3/60 focus:border-focus focus:ring-focus"
            }`}
          >
            <option value="" disabled>
              {f.inquiryType.placeholder}
            </option>
            {contactPage.inquiryTypes.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          {errors.inquiryType && (
            <p id="inquiryType-error" className="mt-1.5 text-xs font-medium text-invalid">
              {errors.inquiryType}
            </p>
          )}
        </div>

        {/* Interested in (optional): pre-selected when arriving from a service page */}
        <div className="form-field-enter form-field-enter-1">
          {chips ? <fieldset className="service-chips">
            <legend>{interest.label}</legend>
            {[{value: "", label: interest.none}, ...serviceOptions].map(option =>
              <label key={option.value}><input type="radio" name="serviceInterest" checked={values.serviceInterest === option.value} value={option.value} onChange={handleChange} />
                <span>{option.label}</span></label>)}
          </fieldset> : <>
          <label htmlFor="serviceInterest" className="block text-sm font-semibold text-ink mb-1.5">
            {interest.label}
          </label>
          <select
            id="serviceInterest"
            name="serviceInterest"
            value={values.serviceInterest}
            onChange={handleChange}
            className="min-h-11 w-full rounded-control border border-ink-3/60 bg-chrome px-4 py-2.5 text-base text-ink transition-colors focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus"
          >
            <option value="">{interest.none}</option>
            {serviceOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select></>}
        </div>

        {/* Full Name & Work Email in 2 columns on tablet+ */}
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <label htmlFor="fullName" className="block text-sm font-semibold text-ink mb-1.5">
              {f.fullName.label} <span aria-hidden="true" className="text-invalid">*</span>
            </label>
            <input
              id="fullName"
              placeholder={optionalLabel ? " " : undefined}
              name="fullName"
              type="text"
              required
              autoComplete="name"
              maxLength={150}
              value={values.fullName}
              onChange={handleChange}
              aria-invalid={Boolean(errors.fullName)}
              aria-describedby={errors.fullName ? "fullName-error" : undefined}
              className={`min-h-11 w-full rounded-control border bg-chrome px-4 py-2.5 text-base text-ink focus:outline-none focus:ring-2 transition-colors ${
                errors.fullName
                  ? "border-invalid focus:border-invalid focus:ring-invalid/40"
                  : "border-ink-3/60 focus:border-focus focus:ring-focus"
              }`}
            />
            {errors.fullName && (
              <p id="fullName-error" className="mt-1.5 text-xs font-medium text-invalid">
                {errors.fullName}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="email" className="block text-sm font-semibold text-ink mb-1.5">
              {f.email.label} <span aria-hidden="true" className="text-invalid">*</span>
            </label>
            <input
              id="email"
              placeholder={optionalLabel ? " " : undefined}
              name="email"
              type="email"
              required
              autoComplete="email"
              maxLength={254}
              value={values.email}
              onChange={handleChange}
              aria-invalid={Boolean(errors.email)}
              aria-describedby={errors.email ? "email-error" : undefined}
              className={`min-h-11 w-full rounded-control border bg-chrome px-4 py-2.5 text-base text-ink focus:outline-none focus:ring-2 transition-colors ${
                errors.email
                  ? "border-invalid focus:border-invalid focus:ring-invalid/40"
                  : "border-ink-3/60 focus:border-focus focus:ring-focus"
              }`}
            />
            {errors.email && (
              <p id="email-error" className="mt-1.5 text-xs font-medium text-invalid">
                {errors.email}
              </p>
            )}
          </div>
        </div>

        {optionalLabel && (
          <button type="button" className="optional-contact" aria-expanded={showOptional}
            aria-controls="company-phone" onClick={() => setExpanded(!showOptional)}
            disabled={Boolean(errors.company || errors.phone)}>
            <span aria-hidden="true">{showOptional ? "−" : "+"}</span> {optionalLabel}
          </button>
        )}
        <div id="company-phone" hidden={!showOptional} className={showOptional ? "grid gap-6 sm:grid-cols-2" : "hidden"}>
          <div>
            <label htmlFor="company" className="block text-sm font-semibold text-ink mb-1.5">
              {f.company.label}{" "}
              <span className="text-xs font-normal text-ink-2">{f.company.optional}</span>
            </label>
            <input
              id="company"
              placeholder={optionalLabel ? " " : undefined}
              name="company"
              type="text"
              autoComplete="organization"
              maxLength={150}
              value={values.company}
              onChange={handleChange}
              aria-invalid={Boolean(errors.company)}
              aria-describedby={errors.company ? "company-error" : undefined}
              className={`min-h-11 w-full rounded-control border bg-chrome px-4 py-2.5 text-base text-ink focus:outline-none focus:ring-2 transition-colors ${
                errors.company
                  ? "border-invalid focus:border-invalid focus:ring-invalid/40"
                  : "border-ink-3/60 focus:border-focus focus:ring-focus"
              }`}
            />
            {errors.company && (
              <p id="company-error" className="mt-1.5 text-xs font-medium text-invalid">
                {errors.company}
              </p>
            )}
          </div>

          <div>
            <label htmlFor="phone" className="block text-sm font-semibold text-ink mb-1.5">
              {f.phone.label}{" "}
              <span className="text-xs font-normal text-ink-2">{f.phone.optional}</span>
            </label>
            <input
              id="phone"
              placeholder={optionalLabel ? " " : undefined}
              name="phone"
              type="tel"
              autoComplete="tel"
              maxLength={32}
              value={values.phone}
              onChange={handleChange}
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={errors.phone ? "phone-error" : undefined}
              className={`min-h-11 w-full rounded-control border bg-chrome px-4 py-2.5 text-base text-ink focus:outline-none focus:ring-2 transition-colors ${
                errors.phone
                  ? "border-invalid focus:border-invalid focus:ring-invalid/40"
                  : "border-ink-3/60 focus:border-focus focus:ring-focus"
              }`}
            />
            {errors.phone && (
              <p id="phone-error" className="mt-1.5 text-xs font-medium text-invalid">
                {errors.phone}
              </p>
            )}
          </div>
        </div>

        {/* Message */}
        <div>
          <label htmlFor="message" className="block text-sm font-semibold text-ink mb-1.5">
            {f.message.label} <span aria-hidden="true" className="text-invalid">*</span>
          </label>
          <textarea
            id="message"
            name="message"
            rows={5}
            required
            maxLength={5000}
            value={values.message}
            onChange={handleChange}
            aria-invalid={Boolean(errors.message)}
            aria-describedby={errors.message ? "message-error" : undefined}
            className={`w-full rounded-control border bg-chrome px-4 py-3 text-base text-ink focus:outline-none focus:ring-2 transition-colors resize-y ${
              errors.message
                ? "border-invalid focus:border-invalid focus:ring-invalid/40"
                : "border-ink-3/60 focus:border-focus focus:ring-focus"
            }`}
          />
          {errors.message && (
            <p id="message-error" className="mt-1.5 text-xs font-medium text-invalid">
              {errors.message}
            </p>
          )}
        </div>

        {/* Honeypot field (hidden from sighted and screen-reader users) */}
        <div className="sr-only" aria-hidden="true">
          <label htmlFor="website">{f.honeypot.label}</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={values.website}
            onChange={handleChange}
          />
        </div>

        {/* Checkboxes */}
        <div className="space-y-4 pt-2">
          {/* Privacy consent checkbox */}
          <div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                id="privacyAccepted"
                name="privacyAccepted"
                type="checkbox"
                required
                checked={values.privacyAccepted}
                onChange={handleChange}
                aria-invalid={Boolean(errors.privacyAccepted)}
                aria-describedby={errors.privacyAccepted ? "privacyAccepted-error" : undefined}
                className="mt-1 h-5 w-5 shrink-0 rounded border-ink-3/60 bg-chrome text-action focus:ring-2 focus:ring-focus cursor-pointer"
              />
              <span className="text-sm text-ink-2 leading-snug">
                {f.privacyAccepted.labelPrefix}{" "}
                {/* New tab: the form (and anything typed) stays as it is while the policy is read. */}
                <Link href="/privacy" target="_blank" rel="noopener" className="link-inline font-medium">
                  {f.privacyAccepted.privacyLinkText}
                  <span aria-hidden="true" className="ms-0.5 inline-block text-xs rtl:-scale-x-100">↗</span>
                  <span className="sr-only"> {f.privacyAccepted.newTabHint}</span>
                </Link>{" "}
                {f.privacyAccepted.labelSuffix}{" "}
                <span aria-hidden="true" className="text-invalid">*</span>
              </span>
            </label>
            {errors.privacyAccepted && (
              <p id="privacyAccepted-error" className="mt-1.5 ps-8 text-xs font-medium text-invalid">
                {errors.privacyAccepted}
              </p>
            )}
          </div>

          {/* Marketing consent checkbox */}
          <div>
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                id="marketingConsent"
                name="marketingConsent"
                type="checkbox"
                checked={values.marketingConsent}
                onChange={handleChange}
                className="mt-1 h-5 w-5 shrink-0 rounded border-ink-3/60 bg-chrome text-action focus:ring-2 focus:ring-focus cursor-pointer"
              />
              <span className="text-sm text-ink-2 leading-snug">
                {f.marketingConsent.label}{" "}
                <span className="text-xs text-ink-2/70">{f.marketingConsent.optional}</span>
              </span>
            </label>
          </div>
        </div>

        {/* Submit button */}
        <div className="pt-2">
          <button
            type="submit"
            disabled={isSubmitting}
            aria-busy={isSubmitting}
            className="min-h-12 w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-full bg-action px-8 py-3 font-semibold text-white shadow-action hover:bg-action-hover focus:outline-none focus:ring-2 focus:ring-focus disabled:opacity-60 disabled:cursor-not-allowed transition-colors"
          >
            {isSubmitting ? f.submittingButton : f.submitButton}
          </button>
        </div>
        </fieldset>
    </form>
    </>
  );
}
