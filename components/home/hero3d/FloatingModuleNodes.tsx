"use client";

import Link from "next/link";
import { HERO_MODULE_NODES } from "./hero-modules";
import type { Locale } from "@/lib/i18n";

interface FloatingModuleNodesProps {
  /** Which half to render: the md+ orbital overlay, the mobile chip grid, or both (default). */
  layout?: "orbital" | "chips";
  locale: Locale;
  pointer: { x: number; y: number };
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  reduced: boolean;
}

/**
 * Layer 5: 6 Interactive Glassmorphic HCM Module Nodes + SVG Cyan Energy Tether Beams.
 * Hovering illuminates a glowing cyan tether directly into the 3D Oracle Cloud Cube core,
 * pauses that node's float, reveals a concise tooltip, and navigates to /services/:slug on click.
 */
export function FloatingModuleNodes({
  layout,
  locale,
  pointer,
  hoveredId,
  onHover,
  reduced,
}: FloatingModuleNodesProps) {
  const isAr = locale === "ar";
  const activeNode = HERO_MODULE_NODES.find((m) => m.id === hoveredId) ?? null;

  const px = reduced ? 0 : pointer.x * 7;
  const py = reduced ? 0 : pointer.y * 5;

  return (
    <>
      {layout !== "chips" && (
      <>
      {/* Dynamic SVG Cyan Energy Tether Beam (Desktop & Tablet orbital overlay) */}
      <svg
        aria-hidden="true"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 z-10 hidden size-full md:block"
      >
        <defs>
          <linearGradient id="heroTetherGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#7DD3FC" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.35" />
          </linearGradient>
          <filter id="heroTetherGlow" x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="0.65" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {activeNode && (
          <g filter="url(#heroTetherGlow)">
            {/* Curved energy path from hovered node center to cube core (50, 50) */}
            <path
              key={activeNode.id}
              d={`M ${activeNode.anchorX} ${activeNode.anchorY} Q ${(activeNode.anchorX + 50) / 2} ${
                activeNode.anchorY < 50 ? activeNode.anchorY + 14 : activeNode.anchorY - 14
              }, 50 50`}
              fill="none"
              stroke="url(#heroTetherGrad)"
              strokeWidth="0.45"
              strokeLinecap="round"
              className="hero-tether-beam"
            />
            {/* Core anchor glow */}
            <circle cx="50" cy="50" r="1.4" fill="#BAE6FD" opacity="0.9" />
            <circle cx={activeNode.anchorX} cy={activeNode.anchorY} r="1.1" fill="#38BDF8" />
          </g>
        )}
      </svg>

      {/* Desktop & Tablet Orbital Nodes (>= 768px) */}
      <div className="pointer-events-none absolute inset-0 z-20 hidden md:block">
        {HERO_MODULE_NODES.map((mod) => {
          const isHovered = hoveredId === mod.id;
          const label = isAr ? mod.labelAr : mod.labelEn;
          const tooltip = isAr ? mod.tooltipAr : mod.tooltipEn;

          return (
            <div
              key={mod.id}
              style={{
                left: `${mod.anchorX}%`,
                top: `${mod.anchorY}%`,
                transform: `translate(-50%, -50%) translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0)`,
              }}
              className="pointer-events-auto absolute"
            >
              <Link
                href={mod.href}
                onMouseEnter={() => onHover(mod.id)}
                onMouseLeave={() => onHover(null)}
                onFocus={() => onHover(mod.id)}
                onBlur={() => onHover(null)}
                style={!isHovered && !reduced ? { animationDelay: `${mod.floatDelay}s` } : undefined}
                className={`group relative flex min-h-[72px] w-[96px] flex-col items-center justify-center gap-1.5 rounded-2xl border px-2 py-2.5 text-center transition-all duration-300 lg:w-[106px] ${
                  !isHovered && !reduced ? "hero-float-card" : ""
                } ${
                  isHovered
                    ? "scale-105 border-[#38BDF8] bg-[#0a162c]/90 text-[#F8FAFC] shadow-[0_0_26px_-4px_rgba(56,189,248,0.55)]"
                    : "border-[#38BDF8]/25 bg-[#0a1222]/75 text-[#E0F2FE] hover:border-[#38BDF8]/60"
                } backdrop-blur-md`}
              >
                <span
                  aria-hidden="true"
                  className={`transition-colors duration-200 ${
                    isHovered ? "text-[#7DD3FC]" : "text-[#38BDF8]/90"
                  }`}
                >
                  {mod.icon}
                </span>
                <span
                  dir="auto"
                  className="text-[11px] font-semibold leading-tight tracking-tight"
                >
                  {label}
                </span>

                {/* Concise hover tooltip */}
                {isHovered && (
                  <span
                    role="tooltip"
                    dir="auto"
                    className="pointer-events-none absolute -bottom-10 left-1/2 z-30 w-max max-w-[180px] -translate-x-1/2 rounded-lg border border-[#38BDF8]/35 bg-[#050911]/95 px-2.5 py-1 text-[10px] font-medium text-[#BAE6FD] shadow-lg backdrop-blur-md"
                  >
                    {tooltip}
                  </span>
                )}
              </Link>
            </div>
          );
        })}
      </div>
      </>
      )}

      {/* Mobile Compact 2x3 Interactive Chips (< 768px) */}
      {layout !== "orbital" && (
      <div className="relative z-20 mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:hidden">
        {HERO_MODULE_NODES.map((mod) => {
          const label = isAr ? mod.labelAr : mod.labelEn;
          return (
            <Link
              key={mod.id}
              href={mod.href}
              onTouchStart={() => onHover(mod.id)}
              onClick={() => onHover(null)}
              className="flex min-h-11 items-center gap-2 rounded-xl border border-[#38BDF8]/25 bg-[#0a1222]/80 px-3 py-2 text-xs font-semibold text-[#E0F2FE] backdrop-blur-md transition-colors hover:border-[#38BDF8]/60"
            >
              <span aria-hidden="true" className="shrink-0 text-[#38BDF8]">{mod.icon}</span>
              <span dir="auto" className="truncate">
                {label}
              </span>
            </Link>
          );
        })}
      </div>
      )}
    </>
  );
}
