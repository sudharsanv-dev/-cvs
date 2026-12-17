"use client";

import Link from "@/components/localized-link";
import { useEffect, useId, useRef, useState, type FormEvent, type ReactNode } from "react";
import type { SiteContent } from "@/content";
import type { Locale } from "@/lib/i18n";
import { generateIdempotencyKey, submitInquiry } from "@/lib/inquiry";

type Ui = SiteContent["ui"]["assistant"];

type ActionCard = { title: string; route: string; description: string };

interface Message {
  id: string;
  role: "user" | "model";
  text: string;
  /** Navigator suggestions: one-click links to the right page. */
  actionCards?: ActionCard[];
}

/** Lead-form fields that can be invalid, in visual order (the first invalid one gets focus). */
const LEAD_FIELDS = ["fullName", "email", "privacy"] as const;
type LeadField = (typeof LEAD_FIELDS)[number];

/** Backend inquiry type and transcript labels: fixed English so the notification email reads the same for every visitor. */
const LEAD_INQUIRY_TYPE = "AI assistant lead";
const MAX_INQUIRY_MESSAGE = 5000; // InquiryRequest.message limit (Spring backend)

/** Renders [text](url) links: site pages through next/link (no reload), anything else in a new tab. */
function withLinks(text: string): ReactNode[] {
  const parts: ReactNode[] = [];
  const linkRegex = /\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  let match: RegExpExecArray | null;
  while ((match = linkRegex.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    const [, label, url] = match;
    const cls = "font-semibold text-link underline underline-offset-2 transition-colors hover:text-ink";
    // Same-site paths only: "//host" and "/\host" are protocol-relative links to another site in browsers.
    if (/^\/(?![/\\])/.test(url)) {
      parts.push(<Link key={`${url}-${match.index}`} href={url} className={cls}>{label}</Link>);
    } else if (/^https:\/\//.test(url)) {
      parts.push(<a key={`${url}-${match.index}`} href={url} target="_blank" rel="noopener noreferrer" className={cls}>{label}</a>);
    } else {
      parts.push(label); // drop unexpected schemes (javascript:, data:, …)
    }
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return parts;
}

/** Conversation as plain text for the team's email, newest kept if it is long. */
function transcript(messages: Message[], locale: Locale): string {
  const head = `Lead from the website AI assistant\nSite language: ${locale === "ar" ? "Arabic" : "English"}\nPage: ${location.pathname}\n\nConversation:\n`;
  const lines = messages.map((m) => `${m.role === "user" ? "Visitor" : "Assistant"}: ${m.text}`);
  let body = lines.join("\n\n");
  const room = MAX_INQUIRY_MESSAGE - head.length;
  if (body.length > room) body = "…" + body.slice(body.length - room + 1);
  return head + body;
}

export function ChatView({
  ui,
  locale,
  privacyNoticeVersion,
  onNavigate,
}: {
  ui: Ui;
  locale: Locale;
  privacyNoticeVersion: string;
  /** Called when a navigation card is followed (the panel closes so the page is visible). */
  onNavigate?: () => void;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [receipt, setReceipt] = useState("");
  const [mode, setMode] = useState<"chat" | "lead" | "sent">("chat");
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isLoading, mode]);

  const sendMessage = async (raw: string) => {
    const text = raw.trim();
    if (!text || isLoading) return;
    const userMessage: Message = { id: `user-${Date.now()}`, role: "user", text };
    const next = [...messages, userMessage];
    setMessages(next);
    setInput("");
    setIsLoading(true);
    try {
      const res = await fetch("/api/assistant/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text, locale }),
      });
      const data: { reply?: string; actionCards?: ActionCard[] } = await res.json().catch(() => ({}));
      // The navigator always returns a visitor-friendly `reply`, also for invalid input.
      setMessages((prev) => [
        ...prev,
        { id: `model-${Date.now()}`, role: "model", text: data.reply || ui.errorGeneric, actionCards: data.actionCards ?? [] },
      ]);
    } catch {
      setMessages((prev) => [...prev, { id: `error-${Date.now()}`, role: "model", text: ui.errorGeneric }]);
    } finally {
      setIsLoading(false);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  const bubble = (m: Message) => (
    <div key={m.id} className={`flex flex-col gap-2 ${m.role === "user" ? "items-end" : "items-start"}`}>
      <div
        className={`asst-msg ${m.role === "user" ? "asst-msg-user" : "asst-msg-bot"} max-w-[85%] break-words rounded-2xl px-3.5 py-2.5 leading-relaxed ${
          m.role === "user"
            ? "rounded-ee-xs bg-action text-white"
            : "rounded-es-xs border border-hairline bg-chrome/70 text-ink-2 shadow-xs"
        }`}
      >
        <div className="whitespace-pre-wrap">{withLinks(m.text)}</div>
      </div>
      {m.actionCards && m.actionCards.length > 0 && (
        <ul className="flex w-[85%] flex-col gap-1.5" aria-label={ui.cardsLabel}>
          {m.actionCards.map((card) => (
            <li key={card.route + card.title}>
              <Link
                href={card.route}
                onClick={onNavigate}
                className="asst-card flex min-h-11 items-center justify-between gap-3 rounded-xl border border-action/30 bg-action/10 p-3 text-ink transition-colors hover:bg-action/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
              >
                <span className="min-w-0">
                  <span className="block text-xs font-semibold text-ink">{card.title}</span>
                  <span className="mt-0.5 block text-[11px] leading-snug text-ink-2">{card.description}</span>
                </span>
                <span aria-hidden="true" className="text-sm text-link">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <div className="min-h-0 flex-1 space-y-3.5 overflow-y-auto p-4 text-sm" aria-live="polite" aria-relevant="additions">
        {bubble({ id: "welcome", role: "model", text: ui.welcome })}
        {messages.map(bubble)}

        {isLoading && (
          <div className="flex items-start">
            <div className="flex items-center gap-1.5 rounded-2xl rounded-es-xs border border-hairline bg-chrome/70 px-3.5 py-2.5 text-ink-3 shadow-xs">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="ms-1 text-xs font-medium">{ui.thinking}</span>
            </div>
          </div>
        )}

        {messages.length === 0 && mode === "chat" && (
          <div className="space-y-2 pt-2">
            <p className="text-xs font-semibold text-ink-3">{ui.suggestionsTitle}</p>
            <div className="flex flex-col gap-1.5">
              {ui.suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => sendMessage(s)}
                  className="asst-chip min-h-9 cursor-pointer rounded-xl border border-hairline bg-chrome/50 px-3 py-2 text-start text-xs text-link transition-colors hover:bg-chrome hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus"
                >
                  {s} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">›</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {mode === "lead" && (
          <LeadForm
            ui={ui.lead}
            privacyNoticeVersion={privacyNoticeVersion}
            message={() => transcript(messages, locale)}
            onCancel={() => setMode("chat")}
            onSent={(reference) => { setReceipt(reference); setMode("sent"); }}
          />
        )}
        {mode === "sent" && (
          <p role="status" className="rounded-xl border border-hairline bg-chrome/60 p-3 text-ink">
            {ui.lead.success}
            <span dir="ltr" className="mt-2 block select-all break-all font-mono text-sm">{receipt}</span>
          </p>
        )}
        <div ref={endRef} />
      </div>

      {mode === "chat" && (
        <div className="flex shrink-0 items-center justify-between gap-3 border-t border-hairline bg-chrome/40 px-4 py-1.5 text-xs text-ink-3">
          <span>{ui.proposalPrompt}</span>
          <button
            type="button"
            onClick={() => setMode("lead")}
            className="min-h-9 cursor-pointer font-semibold text-link underline underline-offset-2 transition-colors hover:text-ink"
          >
            {ui.lead.open} <span aria-hidden="true" className="inline-block rtl:-scale-x-100">›</span>
          </button>
        </div>
      )}

      <form onSubmit={onSubmit} className="asst-form flex shrink-0 gap-2 border-t border-hairline bg-raised p-3">
        <input
          ref={inputRef}
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={ui.inputPlaceholder}
          maxLength={500}
          disabled={isLoading}
          dir="auto"
          aria-label={ui.inputLabel}
          className="asst-input min-w-0 flex-1 rounded-xl border border-ink-3/60 bg-chrome/90 px-3.5 py-2 text-sm text-ink transition-colors placeholder:text-ink-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-50"
        />
        <button
          type="submit"
          disabled={!input.trim() || isLoading}
          aria-label={ui.sendLabel}
          className="asst-send cursor-pointer rounded-xl bg-action px-4 py-2 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-action-hover disabled:cursor-not-allowed disabled:opacity-40"
        >
          {ui.send}
        </button>
      </form>
    </div>
  );
}

/**
 * In-chat lead capture. Sends name, email, optional company/phone and the conversation to the
 * same inquiry API as the contact form (POST /api/v1/inquiries). The Spring backend stores it
 * and emails the team through its SMTP outbox (INQUIRY_MAIL_TO), so a chat lead is notified
 * exactly like a contact-form inquiry. Only sent with the visitor's explicit consent.
 */
function LeadForm({
  ui,
  privacyNoticeVersion,
  message,
  onCancel,
  onSent,
}: {
  ui: Ui["lead"];
  privacyNoticeVersion: string;
  message: () => string;
  onCancel: () => void;
  onSent: (reference: string) => void;
}) {
  const id = useId();
  const [state, setState] = useState<"idle" | "sending" | "error" | "invalid">("idle");
  const [errors, setErrors] = useState<Partial<Record<LeadField, string>>>({});
  // One Idempotency-Key per payload: a retry of the same lead reuses it (no duplicate emails), while an
  // edited lead (or a longer transcript) gets a new key instead of a 422 "different payload" conflict.
  const attemptRef = useRef<{ key: string; payload: string } | null>(null);
  const firstRef = useRef<HTMLInputElement>(null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => firstRef.current?.focus(), []);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const fullName = String(data.get("fullName") ?? "").trim();
    const email = String(data.get("email") ?? "").trim();
    const consent = data.get("privacy") === "on";
    const found: Partial<Record<LeadField, string>> = {};
    if (!fullName) found.fullName = ui.errorName;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) found.email = ui.errorEmail;
    if (!consent) found.privacy = ui.errorConsent;
    setErrors(found);
    const firstInvalid = LEAD_FIELDS.find((name) => found[name]);
    if (firstInvalid) {
      setState("invalid");
      // Focus the first invalid field; its message is linked with aria-describedby.
      formRef.current?.querySelector<HTMLInputElement>(`[name="${firstInvalid}"]`)?.focus();
      return;
    }
    setState("sending");
    const lead = {
      inquiryType: LEAD_INQUIRY_TYPE,
      fullName,
      email,
      phone: String(data.get("phone") ?? "").trim() || undefined,
      company: String(data.get("company") ?? "").trim() || undefined,
      message: message(),
      privacyAccepted: true,
      privacyNoticeVersion,
      website: String(data.get("website") ?? ""), // honeypot
      sourcePath: location.pathname,
    };
    const payload = JSON.stringify(lead);
    if (attemptRef.current?.payload !== payload) attemptRef.current = { key: generateIdempotencyKey(), payload };
    try {
      const receipt = await submitInquiry(lead, attemptRef.current.key);
      onSent(receipt.referenceId);
    } catch {
      setState("error");
    }
  };

  const errorId = (name: string) => `${id}-${name}-error`;
  const fieldError = (name: string) => {
    const msg = errors[name as LeadField];
    return msg ? (
      <p id={errorId(name)} className="mt-1 text-xs font-medium text-invalid">
        {msg}
      </p>
    ) : null;
  };

  const field = (name: string, label: string, type: string, autoComplete: string, required = false, ref?: React.Ref<HTMLInputElement>) => (
    <div>
      <label htmlFor={`${id}-${name}`} className="mb-1 block text-xs font-semibold text-ink-2">
        {label}
      </label>
      <input
        ref={ref}
        id={`${id}-${name}`}
        name={name}
        type={type}
        required={required}
        autoComplete={autoComplete}
        dir={type === "email" || type === "tel" ? "ltr" : "auto"}
        maxLength={name === "phone" ? 32 : 150}
        aria-invalid={errors[name as LeadField] ? true : undefined}
        aria-describedby={errors[name as LeadField] ? errorId(name) : undefined}
        className="w-full rounded-lg border border-ink-3/60 bg-chrome/90 px-3 py-2 text-sm text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus aria-invalid:border-invalid"
      />
      {fieldError(name)}
    </div>
  );

  return (
    <form ref={formRef} onSubmit={submit} noValidate aria-labelledby={`${id}-title`} className="space-y-3 rounded-xl border border-hairline bg-chrome/50 p-3.5">
      <h3 id={`${id}-title`} className="text-sm font-semibold text-ink">
        {ui.title}
      </h3>
      <p className="text-xs leading-relaxed text-ink-3">{ui.intro}</p>
      {field("fullName", ui.name, "text", "name", true, firstRef)}
      {field("email", ui.email, "email", "email", true)}
      {field("company", ui.company, "text", "organization")}
      {field("phone", ui.phone, "tel", "tel")}
      {/* Honeypot: hidden from people, filled by bots */}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
      <div>
        <label className="flex items-start gap-2 text-xs leading-relaxed text-ink-2">
          <input
            type="checkbox"
            name="privacy"
            required
            aria-invalid={errors.privacy ? true : undefined}
            aria-describedby={errors.privacy ? errorId("privacy") : undefined}
            className="mt-0.5 size-4 shrink-0 accent-[var(--color-action)]"
          />
          <span>
            {ui.consentBefore}{" "}
            <Link href="/privacy" className="text-link underline hover:text-ink">
              {ui.consentLink}
            </Link>{" "}
            {ui.consentAfter}
          </span>
        </label>
        {fieldError("privacy")}
      </div>
      {/* Summary announced on submit; each invalid field also carries its own linked message. */}
      {(state === "invalid" || state === "error") && (
        <p role="alert" className="text-xs font-medium text-invalid">
          {state === "invalid" ? ui.required : ui.error}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={state === "sending"}
          className="min-h-10 cursor-pointer rounded-xl bg-action px-4 text-sm font-semibold text-white transition-colors hover:bg-action-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus disabled:opacity-60"
        >
          {state === "sending" ? ui.sending : ui.submit}
        </button>
        <button type="button" onClick={onCancel} className="min-h-10 cursor-pointer px-2 text-sm text-ink-3 hover:text-ink">
          {ui.cancel}
        </button>
      </div>
    </form>
  );
}
