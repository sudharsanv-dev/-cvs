"use client";

import dynamic from "next/dynamic";

// Home-only GSAP scene, lazy-loaded after first paint (keeps it out of other routes).
export const DynamicPinnedStack = dynamic(() => import("@/components/motion/pinned-stack"), {
  ssr: false,
  loading: () => null,
});
