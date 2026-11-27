"use client";

import type { MotionValue } from "framer-motion";
import { HeroWebGLCanvas } from "./HeroWebGLCanvas";
import { FloatingModuleNodes } from "./FloatingModuleNodes";
import type { Locale } from "@/lib/i18n";

interface Hero3DStageProps {
  locale: Locale;
  pointer: { x: number; y: number };
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  reduced: boolean;
  isInView: boolean;
  isMobile: boolean;
  cubeElevationMV: MotionValue<number>;
}

/**
 * Unified 3D Right-Column Stage combining:
 * - Layer 3: Interactive Three.js Oracle Cloud Cube
 * - Layer 4: Concentric 3D Cyan Orbital Rings & Flowing Particles
 * - Layer 5: 6 Glassmorphic HCM Module Nodes + Animated SVG Tether Beams
 */
export function Hero3DStage({
  locale,
  pointer,
  hoveredId,
  onHover,
  reduced,
  isInView,
  isMobile,
  cubeElevationMV,
}: Hero3DStageProps) {
  return (
    <div dir="ltr" className="relative w-full">
      {/* 3D WebGL Canvas + Desktop/Tablet Orbital Nodes */}
      <div className="relative mx-auto aspect-[5/4] w-full max-w-[640px] md:scale-[0.86] xl:scale-100">
        <HeroWebGLCanvas
          pointer={pointer}
          hoveredId={hoveredId}
          reduced={reduced}
          isInView={isInView}
          isMobile={isMobile}
          cubeElevationMV={cubeElevationMV}
        />

        {/* Desktop & Tablet overlay nodes inside the 5:4 stage */}
        <div className="hidden md:block">
          <FloatingModuleNodes
            layout="orbital"
            locale={locale}
            pointer={pointer}
            hoveredId={hoveredId}
            onHover={onHover}
            reduced={reduced}
          />
        </div>
      </div>

      {/* Mobile compact 2x3 nodes cleanly stacked under the cube */}
      <div className="md:hidden">
        <FloatingModuleNodes
          layout="chips"
          locale={locale}
          pointer={pointer}
          hoveredId={hoveredId}
          onHover={onHover}
          reduced={reduced}
        />
      </div>
    </div>
  );
}
