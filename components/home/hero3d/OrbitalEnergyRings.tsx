"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

interface OrbitalEnergyRingsProps {
  reduced: boolean;
  isMobile: boolean;
}

const RING_CONFIGS = [
  { radius: 2.05, tilt: [1.18, 0.14, -0.22] as const, speed: 0.34, opacity: 0.58 },
  { radius: 2.38, tilt: [1.26, -0.18, 0.32] as const, speed: -0.24, opacity: 0.42 },
  { radius: 2.72, tilt: [1.12, 0.22, -0.44] as const, speed: 0.18, opacity: 0.28 },
];

function createGlowSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(224, 242, 254, 1)");
  grad.addColorStop(0.3, "rgba(56, 189, 248, 0.85)");
  grad.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Layer 4: Concentric 3D tilted cyan orbital rings with traveling light comets
 * and an ambient particle field (140 desktop / 50 mobile particles).
 */
export function OrbitalEnergyRings({ reduced, isMobile }: OrbitalEnergyRingsProps) {
  const ringRefs = useRef<(THREE.Group | null)[]>([]);
  const particlesRef = useRef<THREE.Points>(null);

  const particleCount = isMobile ? 50 : 140;

  const { spriteTex, ringGeos, particleGeo } = useMemo(() => {
    const tex = createGlowSpriteTexture();

    const geos = RING_CONFIGS.map((cfg) => {
      const pts: THREE.Vector3[] = [];
      const segs = 128;
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * cfg.radius, Math.sin(a) * cfg.radius, 0));
      }
      return new THREE.BufferGeometry().setFromPoints(pts);
    });

    const pPositions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      const angle = (i / particleCount) * Math.PI * 2 + (i % 7) * 0.4;
      const r = 1.85 + ((i * 37) % 100) / 85;
      const y = (((i * 53) % 100) / 100 - 0.5) * 1.65;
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
      ring.rotation.z = t * cfg.speed;
    });

    if (particlesRef.current) {
      particlesRef.current.rotation.y = t * 0.08;
    }
  });

  return (
    <group>
      {RING_CONFIGS.map((cfg, idx) => (
        <group key={cfg.radius} rotation={[cfg.tilt[0], cfg.tilt[1], cfg.tilt[2]]}>
          <group
            ref={(el) => {
              ringRefs.current[idx] = el;
            }}
          >
            {/* Luminous orbital circumference */}
            <lineLoop geometry={ringGeos[idx]}>
              <lineBasicMaterial
                color="#38BDF8"
                transparent
                opacity={cfg.opacity}
                blending={THREE.AdditiveBlending}
              />
            </lineLoop>

            {/* Traveling cyan light comets along the ring */}
            <mesh position={[cfg.radius, 0, 0]}>
              <sphereGeometry args={[0.048, 12, 12]} />
              <meshBasicMaterial color="#BAE6FD" />
            </mesh>
            <mesh position={[-cfg.radius, 0, 0]}>
              <sphereGeometry args={[0.036, 10, 10]} />
              <meshBasicMaterial color="#38BDF8" transparent opacity={0.85} />
            </mesh>
          </group>
        </group>
      ))}

      {/* Ambient cyan micro-particle stream */}
      <points ref={particlesRef} geometry={particleGeo}>
        <pointsMaterial
          map={spriteTex}
          color="#7DD3FC"
          size={0.095}
          transparent
          opacity={0.72}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
