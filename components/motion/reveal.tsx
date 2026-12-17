import type { CSSProperties, ReactNode } from "react";
import { distance } from "./motion-tokens";

interface RevealProps {
  children: ReactNode;
  className?: string;
  /** Kept for API compatibility; stagger now comes from CSS (nth-child ranges in globals.css). */
  stagger?: number;
  /** Rise distance in px (default distance.revealY = 10px). */
  y?: number;
  /** Clip-path wipe instead of a plain rise. */
  clip?: boolean;
}

/**
 * Scroll reveal as pure CSS (scroll-driven animations, see `.reveal-group` in globals.css).
 * Server Component: no JS, no GSAP, no hydration flicker. Items marked `data-reveal-item`
 * animate individually; otherwise the whole group does. Unsupported browsers and
 * reduced-motion users simply see the content.
 */
export function Reveal({ children, className = "", y = distance.revealY, clip = false }: RevealProps) {
  const style = { "--reveal-y": `${y}px` } as CSSProperties;
  return (
    <div className={`reveal-group ${className}`} data-clip={clip ? "" : undefined} style={style}>
      {children}
    </div>
  );
}

export default Reveal;
