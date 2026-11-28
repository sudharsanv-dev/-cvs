"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { StaticCloudPoster } from "./StaticCloudPoster";

const DynamicHeroWebGLCanvas = dynamic(
  () => import("./HeroWebGLCanvas").then((mod) => mod.HeroWebGLCanvas),
  { ssr: false, loading: () => <StaticCloudPoster /> },
);

interface Hero3DStageProps {
  pointer: { x: number; y: number };
  reduced: boolean;
  isInView: boolean;
  isMobile: boolean;
  ariaLabel: string;
}

/**
 * Right-column 3D Cloud Stage (always LTR so WebGL coordinates never mirror in Arabic RTL).
 */
export function Hero3DStage({
  pointer,
  reduced,
  isInView,
  isMobile,
  ariaLabel,
}: Hero3DStageProps) {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      dir="ltr"
      role="img"
      aria-label={ariaLabel}
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      className="relative mx-auto aspect-[4/3] w-full max-w-[760px] max-h-[360px] md:max-h-none"
    >
      <DynamicHeroWebGLCanvas
        pointer={pointer}
        hovered={hovered}
        reduced={reduced}
        isInView={isInView}
        isMobile={isMobile}
      />
    </div>
  );
}

export default Hero3DStage;
