"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";

/** Triggers a fresh server check of open roles while surfacing a clear loading status. */
export function OpeningsRetry({ label, checkingLabel }: { label: string; checkingLabel: string }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  return (
    <button
      type="button"
      onClick={() => startTransition(() => router.refresh())}
      disabled={isPending}
      aria-busy={isPending}
      className="car-retry"
    >
      {isPending ? checkingLabel : label}
    </button>
  );
}
