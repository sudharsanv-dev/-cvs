"use client";

import { useEffect, useState } from "react";

type Counts = { live: number; today: number };

/**
 * Footer live visitor counter. Pings the API on load and every 30 s while the tab is visible
 * (paused when hidden). Cookieless; the API honours Global Privacy Control / Do Not Track.
 * Renders nothing until a valid answer arrives, and stays hidden if the API is unavailable.
 */
export function VisitorCounter({ locale, label, template }: { locale: string; label: string; template: string }) {
  const [counts, setCounts] = useState<Counts | null>(null);

  useEffect(() => {
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const ping = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/visitors", { method: "POST", cache: "no-store", credentials: "same-origin" });
        // 204 = counter unavailable (API down or disabled): stay hidden.
        if (res.status !== 200) throw new Error(String(res.status));
        const data = (await res.json()) as Partial<Counts>;
        if (!stopped && Number.isFinite(data.live) && Number.isFinite(data.today)) setCounts({ live: Math.max(1, data.live!), today: Math.max(1, data.today!) });
      } catch {
        if (!stopped) setCounts(null); // API down or blocked: hide quietly
      }
    };
    const loop = async () => {
      await ping();
      if (!stopped) timer = setTimeout(loop, 30_000);
    };
    const onVisible = () => { if (document.visibilityState === "visible") ping(); };
    loop();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  if (!counts) return null;
  const fmt = new Intl.NumberFormat(locale === "ar" ? "ar" : "en");
  const text = template.replace("{live}", fmt.format(counts.live)).replace("{today}", fmt.format(counts.today));
  return (
    // No aria-label on <p> (prohibited on a generic element): a hidden prefix names it instead.
    <p className="visitor-counter">
      <span className="visitor-dot" aria-hidden="true" />
      <span className="sr-only">{label}: </span>
      <span>{text}</span>
    </p>
  );
}
