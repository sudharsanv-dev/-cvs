"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import { Canvas } from "@react-three/fiber";
import { CloudVantage3DCloud } from "./CloudVantage3DCloud";
import { OrbitalEnergyRings } from "./OrbitalEnergyRings";
import { StaticCloudPoster } from "./StaticCloudPoster";

interface HeroWebGLCanvasProps {
  pointer: { x: number; y: number };
  hovered: boolean;
  reduced: boolean;
  isInView: boolean;
  isMobile: boolean;
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch() {
    // Graceful static fallback with zero noisy error logs
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

/**
 * Hero WebGL Canvas hosting CloudVantage3DCloud + OrbitalEnergyRings:
 * - Clamps DPR strictly to [1, 1.75]
 * - Pauses rendering cleanly when offscreen, tab-hidden, or Save-Data / low-spec
 * - Unmounts the static poster as soon as the WebGL canvas creates its first context
 */
export function HeroWebGLCanvas({
  pointer,
  hovered,
  reduced,
  isInView,
  isMobile,
}: HeroWebGLCanvasProps) {
  const [canRender3D, setCanRender3D] = useState(false);
  const [webglReady, setWebglReady] = useState(false);
  const [dprMax, setDprMax] = useState(1.5);
  const [tabVisible, setTabVisible] = useState(true);
  const [fixedAngleDeg, setFixedAngleDeg] = useState<number | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const rawAngle = params.get("cloudAngle");
    const parsedAngle = rawAngle !== null ? Number(rawAngle) : NaN;
    const hasFixedAngle = Number.isFinite(parsedAngle);
    setFixedAngleDeg(hasFixedAngle ? parsedAngle : null);

    const clampedDpr = Math.min(Math.max(window.devicePixelRatio || 1, 1), 1.75);
    setDprMax(clampedDpr);

    const nav = navigator as unknown as {
      connection?: { saveData?: boolean };
      hardwareConcurrency?: number;
      deviceMemory?: number;
    };
    const saveData = Boolean(nav.connection?.saveData);
    const lowCores = typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4;
    const lowRam = typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4;

    if (!hasFixedAngle && (saveData || lowCores || lowRam || reduced)) {
      setCanRender3D(false);
      return;
    }

    try {
      const testCanvas = document.createElement("canvas");
      const gl =
        testCanvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
        testCanvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
      if (!gl) {
        setCanRender3D(false);
      } else {
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        setCanRender3D(true);
      }
    } catch {
      setCanRender3D(false);
    }
  }, [reduced]);

  useEffect(() => {
    const onVisibility = () => setTabVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, []);

  if (!canRender3D || (reduced && fixedAngleDeg === null)) {
    return <StaticCloudPoster />;
  }

  return (
    <WebGLErrorBoundary fallback={<StaticCloudPoster />}>
      <div aria-hidden="true" className="relative size-full">
        {!webglReady && <StaticCloudPoster />}
        <Canvas
          className="!absolute inset-0 size-full"
          dpr={[1, dprMax]}
          frameloop={!isInView || !tabVisible ? "never" : "always"}
          camera={{ position: [0, 0.22, 5.8], fov: 40 }}
          onCreated={() => setWebglReady(true)}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
          }}
        >
          <ambientLight intensity={0.45} color="#A6D4FF" />
          <directionalLight position={[4, 6, 5]} intensity={1.7} color="#FFFFFF" />
          <directionalLight position={[-5, 2, -4]} intensity={1.25} color="#008BFF" />
          <pointLight position={[0, -2.1, 2]} intensity={1.5} color="#38A8FF" distance={7} />
          <pointLight position={[0, -1.6, 2.2]} intensity={0.9} color="#F6B85E" distance={5} />

          <CloudVantage3DCloud
            pointer={pointer}
            hovered={hovered}
            reduced={reduced}
            fixedAngleDeg={fixedAngleDeg}
          />
          <OrbitalEnergyRings reduced={reduced || fixedAngleDeg !== null} isMobile={isMobile} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}

export default HeroWebGLCanvas;
