"use client";

import Image from "next/image";

/**
 * Static pre-rendered front-facing 3D cloud poster for instant SSR paint, LCP candidate,
 * prefers-reduced-motion, Save-Data, low-spec devices, and WebGL-unavailable fallbacks.
 */
export function StaticCloudPoster() {
  return (
    <div aria-hidden="true" className="relative flex size-full items-center justify-center">
      <Image
        src="/images/hero/cloud-vantage-3d-poster.webp"
        alt=""
        fill
        priority
        sizes="(min-width: 1280px) 620px, (min-width: 768px) 52vw, 96vw"
        className="object-contain"
      />
    </div>
  );
}

export default StaticCloudPoster;
