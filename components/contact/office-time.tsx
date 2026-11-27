"use client";
import { useEffect, useState } from "react";
export function OfficeTime({ locale }: { locale: string }) {
  const [time, setTime] = useState("");
  useEffect(() => {
    const clock = new Intl.DateTimeFormat(locale, { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
    const tick = () => setTime(clock.format(new Date()));
    tick();
    const timer = window.setInterval(tick, 10000);
    return () => window.clearInterval(timer);
  }, [locale]);
  return <span className="office-time" dir="auto">{time} IST</span>;
}
