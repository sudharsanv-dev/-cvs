"use client";

import { Component, useEffect, useState, type ReactNode } from "react";
import Image from "next/image";
import { Canvas } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import { OracleCloudCube3D } from "./OracleCloudCube3D";
import { OrbitalEnergyRings } from "./OrbitalEnergyRings";

interface HeroWebGLCanvasProps {
  pointer: { x: number; y: number };
  hoveredId: string | null;
  reduced: boolean;
  isInView: boolean;
  isMobile: boolean;
  cubeElevationMV: MotionValue<number>;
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
    // Gracefully degrade to static high-craft fallback with zero noisy error throws
  }
  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}

function StaticCubeFallback() {
  return (
    <div aria-hidden="true" className="relative flex size-full items-center justify-center">
      <div className="cloud-orbits">
        <i />
        <i />
        <i />
      </div>
      <Image
        src="/images/hcm-cloud-core.svg"
        alt=""
        fill
        unoptimized
        loading="eager"
        className="cloud-core"
      />
    </div>
  );
}

/**
 * WebGL Canvas wrapper for Layers 3 & 4:
 * - Clamps device pixel ratio to max 2 for strict 60fps performance
 * - Pauses frameloop when scrolled out of viewport via IntersectionObserver
 * - Falls back cleanly to static layered CSS 3D + SVG if WebGL is unavailable
 */
export function HeroWebGLCanvas({
  pointer,
  hoveredId,
  reduced,
  isInView,
  isMobile,
  cubeElevationMV,
}: HeroWebGLCanvasProps) {
  const [webglSupported, setWebglSupported] = useState(true);
  const [dprMax, setDprMax] = useState(1.5);

  useEffect(() => {
    setDprMax(Math.min(window.devicePixelRatio || 1, 2));
    try {
      const testCanvas = document.createElement("canvas");
      const gl =
        testCanvas.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
        testCanvas.getContext("webgl", { failIfMajorPerformanceCaveat: false });
      if (!gl) setWebglSupported(false);
      else gl.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      setWebglSupported(false);
    }
  }, []);

  if (!webglSupported) {
    return <StaticCubeFallback />;
  }

  return (
    <WebGLErrorBoundary fallback={<StaticCubeFallback />}>
      <div aria-hidden="true" className="relative size-full">
        <Canvas
          dpr={[1, dprMax]}
          frameloop={!isInView ? "never" : reduced ? "demand" : "always"}
          camera={{ position: [0, 0.25, 6.2], fov: 42 }}
          gl={{
            alpha: true,
            antialias: true,
            powerPreference: "high-performance",
          }}
          className="!size-full"
        >
          {/* 100% procedural enterprise lighting (no external HDRI CDN requests) */}
          <ambientLight intensity={0.75} color="#BAE6FD" />
          <directionalLight position={[4, 6, 5]} intensity={1.9} color="#E0F2FE" />
          <directionalLight position={[-4, -2, 3]} intensity={1.1} color="#2563EB" />
          <pointLight position={[0, 3.2, 2]} intensity={1.5} color="#38BDF8" distance={9} />

          <group scale={isMobile ? 0.88 : 1}>
            <OracleCloudCube3D
              pointer={pointer}
              hoveredId={hoveredId}
              reduced={reduced}
              cubeElevationMV={cubeElevationMV}
            />
            <OrbitalEnergyRings reduced={reduced} isMobile={isMobile} />
          </group>
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  );
}
