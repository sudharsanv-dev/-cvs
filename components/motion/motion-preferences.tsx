"use client";

import React, { createContext, useContext, useEffect, useState } from "react";

export type PerformanceTier = "full" | "lite";

export interface MotionPreferencesContextType {
  reduced: boolean;
  paused: boolean;
  tier: PerformanceTier;
  togglePause: () => void;
}

const MotionPreferencesContext = createContext<MotionPreferencesContextType>({
  reduced: false,
  paused: false,
  tier: "full",
  togglePause: () => {},
});

export const useMotionPreferences = () => useContext(MotionPreferencesContext);

const STORAGE_KEY = "cvs_motion_paused";

export function MotionPreferencesProvider({ children }: { children: React.ReactNode }) {
  const [reduced, setReduced] = useState(false);
  const [paused, setPaused] = useState(false);
  const [tier, setTier] = useState<PerformanceTier>("full");

  // Initialize and listen to system prefers-reduced-motion
  useEffect(() => {
    if (typeof window === "undefined") return;

    const mediaQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mediaQuery.matches);

    const handleMediaChange = (e: MediaQueryListEvent) => {
      setReduced(e.matches);
    };

    mediaQuery.addEventListener("change", handleMediaChange);
    return () => mediaQuery.removeEventListener("change", handleMediaChange);
  }, []);

  // Initialize stored paused preference
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored !== null) {
        setPaused(stored === "true");
      }
    } catch {
      // Ignore localStorage errors (private browsing or restricted storage)
    }
  }, []);

  // Sync data-motion-paused attribute on documentElement for CSS animations
  useEffect(() => {
    if (typeof document === "undefined") return;
    if (paused) {
      document.documentElement.setAttribute("data-motion-paused", "true");
    } else {
      document.documentElement.removeAttribute("data-motion-paused");
    }
  }, [paused]);

  // Determine quality tier (governor: hardware concurrency, device memory, Save-Data)
  useEffect(() => {
    if (typeof window === "undefined") return;

    let isLite = false;
    const nav = navigator as unknown as {
      hardwareConcurrency?: number;
      deviceMemory?: number;
      connection?: { saveData?: boolean; effectiveType?: string };
    };

    // Only genuinely constrained devices: most current phones have 8 cores and 4+ GB.
    if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 2) {
      isLite = true;
    }
    if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2) {
      isLite = true;
    }
    if (nav.connection?.saveData) {
      isLite = true;
    }

    setTier(isLite ? "lite" : "full");
  }, []);

  const togglePause = () => {
    setPaused((prev) => {
      const next = !prev;
      try {
        localStorage.setItem(STORAGE_KEY, String(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const isMotionReduced = reduced || paused;

  return (
    <MotionPreferencesContext.Provider
      value={{
        reduced: isMotionReduced,
        paused,
        tier,
        togglePause,
      }}
    >
      {children}
    </MotionPreferencesContext.Provider>
  );
}
