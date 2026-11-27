"use client";

import type { RefObject } from "react";
import { motion, useScroll, useTransform, type MotionValue } from "framer-motion";
import { useMotionPreferences } from "@/components/motion/motion-preferences";
import { HERO_MODULE_NODES } from "./hero-modules";

interface HeroOfficeEnvironmentProps {
  sectionRef: RefObject<HTMLElement | null>;
  pointer: { x: number; y: number };
  hoveredId: string | null;
  cubeElevationMV: MotionValue<number>;
  isRtl: boolean;
}

const CITY_BOKEH_LIGHTS = [
  { left: "58%", top: "48%", size: 12, delay: "0s" },
  { left: "63%", top: "41%", size: 8, delay: "1.2s" },
  { left: "68%", top: "53%", size: 14, delay: "0.5s" },
  { left: "72%", top: "36%", size: 9, delay: "2.1s" },
  { left: "77%", top: "46%", size: 11, delay: "1.6s" },
  { left: "81%", top: "39%", size: 8, delay: "0.8s" },
  { left: "85%", top: "51%", size: 13, delay: "2.6s" },
  { left: "89%", top: "43%", size: 10, delay: "1.1s" },
  { left: "93%", top: "38%", size: 9, delay: "0.3s" },
  { left: "74%", top: "58%", size: 7, delay: "1.9s" },
];

const SKYLINE_SILHOUETTES = [
  { left: "50%", width: "6%", height: "42%" },
  { left: "56.5%", width: "4.5%", height: "54%" },
  { left: "61.5%", width: "7%", height: "38%" },
  { left: "69%", width: "5.5%", height: "62%" },
  { left: "75%", width: "8%", height: "48%" },
  { left: "83.5%", width: "5%", height: "58%" },
  { left: "89%", width: "6.5%", height: "44%" },
  { left: "96%", width: "4%", height: "50%" },
];

/**
 * Layer 1 (HeroOfficeEnvironment) + Layer 2 (DeskReflectionPlane):
 * Architectural glass-window corporate office backdrop with slow dusk skyline bokeh,
 * RTL-aware obsidian legibility vignette, scroll & cursor parallax, and an angled
 * obsidian desk plane casting a live cyan holographic reflection driven at 60fps
 * via Framer MotionValue (zero React re-renders per frame).
 */
export function HeroOfficeEnvironment({
  sectionRef,
  pointer,
  hoveredId,
  cubeElevationMV,
  isRtl,
}: HeroOfficeEnvironmentProps) {
  const { reduced } = useMotionPreferences();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start start", "end start"],
  });
  const scrollDriftY = useTransform(scrollYProgress, [0, 1], [0, 22]);

  const activeNode = HERO_MODULE_NODES.find((m) => m.id === hoveredId);
  const poolCenterX = activeNode ? activeNode.deskShiftX : 50;

  // Modulate desk reflection opacity (0.22 to 0.42) & scale inversely with cube levitation
  const hoverBoost = activeNode ? 0.08 : 0;
  const poolOpacity = useTransform(
    cubeElevationMV,
    [-1, 1],
    [Math.min(0.42, 0.34 + hoverBoost), Math.max(0.22, 0.24 + hoverBoost)]
  );
  const poolScaleX = useTransform(
    cubeElevationMV,
    [-1, 1],
    [activeNode ? 1.16 : 1.06, activeNode ? 1.02 : 0.94]
  );
  const poolScaleY = useTransform(poolScaleX, (sx) => sx * 0.52);

  const px = reduced ? 0 : pointer.x * 10;
  const py = reduced ? 0 : pointer.y * 8;

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden bg-[#050911]"
    >
      {/* Layer 1: Architectural office windows + twilight city skyline */}
      <motion.div
        style={reduced ? undefined : { y: scrollDriftY }}
        className="absolute inset-0 will-change-transform"
      >
        <div
          className="absolute inset-0 transition-transform duration-300 ease-out"
          style={{
            transform: `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(1.03)`,
          }}
        >
          {/* Base twilight corporate office gradient */}
          <div
            className="absolute inset-0"
            style={{
              background:
                "radial-gradient(64% 62% at 74% 46%, #0E1F38 0%, #081224 44%, #050911 100%)",
            }}
          />

          {/* Subtle dusk city skyline silhouettes visible through the glass */}
          <div className="absolute inset-x-0 bottom-[26%] top-[10%] opacity-70">
            {SKYLINE_SILHOUETTES.map((b, i) => (
              <div
                key={i}
                className="absolute bottom-0 rounded-t-xs bg-linear-to-t from-[#060d1b] via-[#0a172c] to-[#0d1f3a]/80"
                style={{ left: b.left, width: b.width, height: b.height }}
              />
            ))}
          </div>

          {/* Calm breathing bokeh city lights */}
          {CITY_BOKEH_LIGHTS.map((light, idx) => (
            <span
              key={idx}
              className="hero-bokeh-light absolute rounded-full bg-[#7DD3FC]/35 blur-[3px]"
              style={{
                left: light.left,
                top: light.top,
                width: `${light.size}px`,
                height: `${light.size}px`,
                animationDelay: light.delay,
              }}
            />
          ))}

          {/* Floor-to-ceiling glass window mullions on the mid-right and right third */}
          <div
            className="absolute inset-y-0 right-0 w-[62%] opacity-60"
            style={{
              backgroundImage:
                "repeating-linear-gradient(90deg, transparent 0 156px, rgba(5, 9, 17, 0.92) 156px 168px, rgba(56, 189, 248, 0.08) 168px 170px)",
            }}
          />
          <div
            className="absolute inset-x-0 top-[24%] h-px w-full opacity-35"
            style={{
              background:
                "linear-gradient(90deg, transparent 42%, rgba(125, 211, 252, 0.16) 65%, rgba(56, 189, 248, 0.08) 100%)",
            }}
          />

          {/* Ultra-slow drifting atmospheric cyan mist */}
          <div className="hero-haze-drift absolute right-[6%] top-[12%] h-[360px] w-[480px] rounded-full bg-[radial-gradient(circle,rgba(56,189,248,0.12)_0%,rgba(37,99,235,0.06)_45%,transparent_72%)] blur-3xl" />
        </div>
      </motion.div>

      {/* Layer 2: Executive Matte Desk Plane + Live Holographic Reflection */}
      <div
        className="absolute bottom-0 right-0 h-[34%] w-full md:w-[68%]"
        style={{
          transform: isRtl
            ? `scaleX(-1) translate3d(${(-px * 0.5).toFixed(1)}px, 0, 0)`
            : `translate3d(${(px * 0.5).toFixed(1)}px, 0, 0)`,
        }}
      >
        {/* Angled sleek obsidian desk rising toward the right edge */}
        <div
          className="absolute inset-0"
          style={{
            clipPath: "polygon(6% 32%, 100% 8%, 100% 100%, 0% 100%)",
            background:
              "linear-gradient(168deg, rgba(14, 31, 56, 0.72) 0%, rgba(8, 18, 36, 0.94) 32%, #050911 100%)",
            borderTop: "1px solid rgba(125, 211, 252, 0.16)",
          }}
        />
        {/* Crisp front desk bevel rim */}
        <div
          className="absolute inset-x-0 top-[8%] h-[28%]"
          style={{
            background:
              "linear-gradient(173deg, transparent 46%, rgba(56, 189, 248, 0.22) 48%, rgba(5, 9, 17, 0.85) 51%, transparent 55%)",
          }}
        />
        {/* Reactive cyan holographic light-pool directly beneath the hovering 3D cube */}
        <motion.div
          className="absolute top-[12%] h-[42%] w-[56%] -translate-x-1/2 rounded-full blur-xl transition-[left] duration-300 ease-out will-change-transform"
          style={{
            left: `${poolCenterX}%`,
            opacity: poolOpacity,
            scaleX: poolScaleX,
            scaleY: poolScaleY,
            background:
              "radial-gradient(ellipse at center, rgba(56, 189, 248, 0.65) 0%, rgba(37, 99, 235, 0.32) 42%, transparent 74%)",
          }}
        />
      </div>

      {/* Directional Obsidian Legibility Vignette (90deg LTR / 270deg RTL) */}
      <div
        className="absolute inset-0"
        style={{
          background: isRtl
            ? "linear-gradient(270deg, #050911 0%, rgba(5, 9, 17, 0.94) 38%, rgba(5, 9, 17, 0.45) 68%, rgba(5, 9, 17, 0.55) 100%)"
            : "linear-gradient(90deg, #050911 0%, rgba(5, 9, 17, 0.94) 38%, rgba(5, 9, 17, 0.45) 68%, rgba(5, 9, 17, 0.55) 100%)",
        }}
      />

      {/* Top navbar clearance fade & bottom KPI strip grounding vignette */}
      <div
        className="absolute inset-x-0 top-0 h-32"
        style={{
          background:
            "linear-gradient(180deg, rgba(5, 9, 17, 0.85) 0%, transparent 100%)",
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-40"
        style={{
          background:
            "linear-gradient(0deg, #050911 0%, rgba(5, 9, 17, 0.72) 55%, transparent 100%)",
        }}
      />
    </div>
  );
}
