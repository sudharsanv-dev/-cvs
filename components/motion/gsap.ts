"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

// Register GSAP plugins once in the client runtime. Only ScrollTrigger is used by live code
// (hero-video, count-up); SplitText, DrawSVG, MotionPath and useGSAP were only used by the
// components archived in _archive/unused-components-2026-11-27 and are no longer shipped.
if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
}

export { gsap, ScrollTrigger };
