"use client";

import { useMotionPreferences } from "@/components/motion/motion-preferences";

export function BackToTop({ label }: { label: string }) {
  const { reduced } = useMotionPreferences();
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })}
      className="inline-flex min-h-11 cursor-pointer items-center gap-1 hover:text-ink"
    >
      <span aria-hidden="true">↑</span> {label}
    </button>
  );
}
