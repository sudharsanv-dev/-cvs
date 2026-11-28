"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface OrbitalEnergyRingsProps {
  reduced: boolean;
  isMobile: boolean;
}

// 1 turn every 40 seconds = (2 * PI) / 40 rad/s (~0.157 rad/s)
const ORBIT_SPEED = (Math.PI * 2) / 40;

const RING_CONFIGS = [
  { rx: 2.85, ry: 1.48, tilt: [0.38, 0.16, -0.24] as const, dir: 1, opacity: 0.62 },
  { rx: 2.55, ry: 1.62, tilt: [-0.42, -0.22, 0.34] as const, dir: -1, opacity: 0.48 },
  { rx: 3.05, ry: 1.32, tilt: [0.22, 0.28, -0.42] as const, dir: 1, opacity: 0.36 },
];

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(234, 245, 255, 1)");
  grad.addColorStop(0.32, "rgba(56, 168, 255, 0.9)");
  grad.addColorStop(1, "rgba(0, 139, 255, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Independent orbital light trails with additive blending circling at different tilts (40s/turn).
 */
export function OrbitalEnergyRings({ reduced, isMobile }: OrbitalEnergyRingsProps) {
  const ringRefs = useRef<(THREE.Group | null)[]>([]);
  const particlesRef = useRef<THREE.Points>(null);

  const particleCount = isMobile ? 36 : 90;

  const { spriteTex, ringGeos, particleGeo } = useMemo(() => {
    const tex = createGlowSpriteTexture();

    const geos = RING_CONFIGS.map((cfg) => {
      const pts: THREE.Vector3[] = [];
      const segs = 128;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * cfg.rx, Math.sin(a) * cfg.ry * 0.45, Math.sin(a) * cfg.ry));
      }
      return new THREE.BufferGeometry().setFromPoints(pts);
    });

    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 + (i % 7) * 0.4;
      const r = 2.0 + ((i * 37) % 100) / 80;
      const y = (((i * 53) % 100) / 100 - 0.5) * 2.1;
      pPositions[i * 3] = Math.cos(angle) * r;
      pPositions[i * 3 + 1] = y;
      pPositions[i * 3 + 2] = Math.sin(angle) * r;
    }
    const pGeo = new THREE.BufferGeometry();
    pGeo.setAttribute("position", new THREE.BufferAttribute(pPositions, 3));

    return { spriteTex: tex, ringGeos: geos, particleGeo: pGeo };
  }, [particleCount]);

  useEffect(() => {
    return () => {
      spriteTex.dispose();
      ringGeos.forEach((g) => g.dispose());
      particleGeo.dispose();
    };
  }, [spriteTex, ringGeos, particleGeo]);

  useFrame((state) => {
    if (reduced) return;
    const t = state.clock.getElapsedTime();

    ringRefs.current.forEach((ring, idx) => {
      if (!ring) return;
      const cfg = RING_CONFIGS[idx];
      ring.rotation.y = t * ORBIT_SPEED * cfg.dir;
    });

    if (particlesRef.current) {
      particlesRef.current.rotation.y = t * (ORBIT_SPEED * 0.5);
    }
  });

  return (
    <group position={[0, 0.08, 0]}>
      {RING_CONFIGS.map((cfg, idx) => (
        <group key={cfg.rx} rotation={[cfg.tilt[0], cfg.tilt[1], cfg.tilt[2]]}>
          <group
            ref={(el) => {
              ringRefs.current[idx] = el;
            }}
          >
            <lineLoop geometry={ringGeos[idx]}>
              <lineBasicMaterial
                color="#38A8FF"
                transparent
                opacity={cfg.opacity}
                blending={THREE.AdditiveBlending}
              />
            </lineLoop>

            {/* Glowing comet head 1 */}
            <sprite position={[cfg.rx, 0, 0]} scale={[0.26, 0.26, 1]}>
              <spriteMaterial
                map={spriteTex}
                transparent
                opacity={0.95}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </sprite>

            {/* Glowing comet head 2 opposite */}
            <sprite position={[-cfg.rx, 0, 0]} scale={[0.2, 0.2, 1]}>
              <spriteMaterial
                map={spriteTex}
                transparent
                opacity={0.8}
                blending={THREE.AdditiveBlending}
                depthWrite={false}
              />
            </sprite>
          </group>
        </group>
      ))}

      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial
          color="#9AD8FF"
          size={isMobile ? 0.035 : 0.04}
          transparent
          opacity={0.45}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}

export default OrbitalEnergyRings;
