"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import type { MotionValue } from "framer-motion";
import * as THREE from "three";
import { HERO_MODULE_NODES } from "./hero-modules";

interface OracleCloudCube3DProps {
  pointer: { x: number; y: number };
  hoveredId: string | null;
  reduced: boolean;
  cubeElevationMV: MotionValue<number>;
}

function createWordmarkTexture(label: "ORACLE" | "CVS"): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  // Dark obsidian base
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#081426");
  grad.addColorStop(1, "#050B16");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Precision PCB circuit tracks
  ctx.strokeStyle = "rgba(56, 189, 248, 0.34)";
  ctx.lineWidth = 2;
  const tracks = [
    [40, 80, 140, 80, 175, 115, 340, 115],
    [470, 96, 370, 96, 330, 136, 200, 136],
    [40, 420, 150, 420, 190, 380, 360, 380],
    [470, 395, 355, 395, 320, 360, 190, 360],
    [76, 40, 76, 165, 120, 205],
    [436, 472, 436, 340, 390, 300],
  ];
  for (const pts of tracks) {
    ctx.beginPath();
    ctx.moveTo(pts[0], pts[1]);
    for (let i = 2; i < pts.length; i += 2) {
      ctx.lineTo(pts[i], pts[i + 1]);
    }
    ctx.stroke();
    ctx.fillStyle = "#7DD3FC";
    ctx.beginPath();
    ctx.arc(pts[pts.length - 2], pts[pts.length - 1], 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer recessed bezel border
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 464);

  // Centerplate for ORACLE wordmark
  ctx.fillStyle = "rgba(10, 24, 46, 0.92)";
  ctx.fillRect(74, 188, 364, 136);
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 3;
  ctx.strokeRect(74, 188, 364, 136);

  // Glowing ORACLE typography
  ctx.shadowColor = "#38BDF8";
  ctx.shadowBlur = 18;
  ctx.fillStyle = "#E0F2FE";
  ctx.font = label === "CVS" ? "700 96px Inter, system-ui, sans-serif" : "700 62px Inter, system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 258);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createCloudTopTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  const grad = ctx.createRadialGradient(256, 256, 20, 256, 256, 256);
  grad.addColorStop(0, "#0D2442");
  grad.addColorStop(0.65, "#071426");
  grad.addColorStop(1, "#050A14");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Radial circuit traces
  ctx.strokeStyle = "rgba(56, 189, 248, 0.35)";
  ctx.lineWidth = 2;
  for (let a = 0; a < 12; a++) {
    const angle = (a / 12) * Math.PI * 2;
    const x1 = 256 + Math.cos(angle) * 112;
    const y1 = 256 + Math.sin(angle) * 112;
    const x2 = 256 + Math.cos(angle) * 218;
    const y2 = 256 + Math.sin(angle) * 218;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
    ctx.fillStyle = "#7DD3FC";
    ctx.beginPath();
    ctx.arc(x2, y2, 3.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Concentric glow rings
  ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(256, 256, 138, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = "rgba(56, 189, 248, 0.25)";
  ctx.beginPath();
  ctx.arc(256, 256, 174, 0, Math.PI * 2);
  ctx.stroke();

  // Outer bezel
  ctx.strokeStyle = "rgba(56, 189, 248, 0.55)";
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 464);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createMatrixFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#060F1D";
  ctx.fillRect(0, 0, 512, 512);

  // PCB borders
  ctx.strokeStyle = "rgba(56, 189, 248, 0.45)";
  ctx.lineWidth = 4;
  ctx.strokeRect(24, 24, 464, 464);

  // Micro-processor center grid
  ctx.fillStyle = "rgba(10, 26, 48, 0.9)";
  ctx.fillRect(108, 108, 296, 296);
  ctx.strokeStyle = "#38BDF8";
  ctx.lineWidth = 2.5;
  ctx.strokeRect(108, 108, 296, 296);

  const cols = 8;
  const step = 28;
  const start = 144;
  for (let r = 0; r < cols; r++) {
    for (let c = 0; c < cols; c++) {
      const active = (r * 7 + c * 3) % 4 !== 0;
      const bright = (r + c) % 5 === 0;
      ctx.fillStyle = bright
        ? "rgba(186, 230, 253, 0.88)"
        : active
          ? "rgba(56, 189, 248, 0.42)"
          : "rgba(37, 99, 235, 0.2)";
      ctx.fillRect(start + c * step, start + r * step, 18, 18);
    }
  }

  // Radiating bus pins
  ctx.strokeStyle = "rgba(125, 211, 252, 0.45)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const pos = 138 + i * 33;
    ctx.beginPath();
    ctx.moveTo(pos, 108);
    ctx.lineTo(pos, 56);
    ctx.moveTo(pos, 404);
    ctx.lineTo(pos, 456);
    ctx.moveTo(108, pos);
    ctx.lineTo(56, pos);
    ctx.moveTo(404, pos);
    ctx.lineTo(456, pos);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createSparkSpriteTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext("2d")!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, "rgba(224, 242, 254, 1)");
  grad.addColorStop(0.35, "rgba(56, 189, 248, 0.85)");
  grad.addColorStop(1, "rgba(56, 189, 248, 0)");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCloudEmblemGeometry(): THREE.ShapeGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(-0.34, -0.14);
  shape.bezierCurveTo(-0.48, -0.14, -0.52, 0.08, -0.34, 0.12);
  shape.bezierCurveTo(-0.32, 0.34, -0.02, 0.38, 0.1, 0.22);
  shape.bezierCurveTo(0.24, 0.32, 0.44, 0.22, 0.42, 0.04);
  shape.bezierCurveTo(0.54, 0.02, 0.52, -0.14, 0.34, -0.14);
  shape.closePath();
  return new THREE.ShapeGeometry(shape, 24);
}

/**
 * Layer 3: Translucent Three.js Holographic Oracle Cloud Cube
 * with procedural PCB/ORACLE/Cloud/Matrix textures, internal sparks,
 * edge wireframe illumination, continuous levitation, and cursor/hover tracking.
 */
export function OracleCloudCube3D({
  pointer,
  hoveredId,
  reduced,
  cubeElevationMV,
}: OracleCloudCube3DProps) {
  const groupRef = useRef<THREE.Group>(null);
  const coreLightRef = useRef<THREE.PointLight>(null);
  const pulseRingRef = useRef<THREE.Mesh>(null);
  const sparksRef = useRef<THREE.Points>(null);

  const baseRotX = 0.48;
  const baseRotY = -0.68;

  const {
    oracleTex,
    cvsTex,
    cloudTopTex,
    matrixTex,
    sparkTex,
    outerBoxGeo,
    outerEdgesGeo,
    innerBoxGeo,
    cloudGeo,
    sparkGeo,
  } = useMemo(() => {
    const oTex = createWordmarkTexture("ORACLE");
    const cTex = createCloudTopTexture();
    const mTex = createMatrixFaceTexture();
    const sTex = createSparkSpriteTexture();

    const oBox = new THREE.BoxGeometry(1.78, 1.78, 1.78);
    const oEdges = new THREE.EdgesGeometry(oBox);
    const iBox = new THREE.BoxGeometry(1.52, 1.52, 1.52);
    const cGeo = createCloudEmblemGeometry();

    // 48 internal volumetric sparks
    const count = 48;
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.sin(i * 12.9898) * 0.5) * 1.1;
      positions[i * 3 + 1] = (Math.cos(i * 78.233) * 0.5) * 1.1;
      positions[i * 3 + 2] = (Math.sin(i * 37.719) * 0.5) * 1.1;
    }
    const spGeo = new THREE.BufferGeometry();
    spGeo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    return {
      oracleTex: oTex,
      cvsTex: createWordmarkTexture("CVS"),
      cloudTopTex: cTex,
      matrixTex: mTex,
      sparkTex: sTex,
      outerBoxGeo: oBox,
      outerEdgesGeo: oEdges,
      innerBoxGeo: iBox,
      cloudGeo: cGeo,
      sparkGeo: spGeo,
    };
  }, []);

  // Dispose geometries and procedural textures cleanly on unmount
  useEffect(() => {
    return () => {
      oracleTex.dispose();
      cvsTex.dispose();
      cloudTopTex.dispose();
      matrixTex.dispose();
      sparkTex.dispose();
      outerBoxGeo.dispose();
      outerEdgesGeo.dispose();
      innerBoxGeo.dispose();
      cloudGeo.dispose();
      sparkGeo.dispose();
    };
  }, [
    oracleTex,
    cvsTex,
    cloudTopTex,
    matrixTex,
    sparkTex,
    outerBoxGeo,
    outerEdgesGeo,
    innerBoxGeo,
    cloudGeo,
    sparkGeo,
  ]);

  // 6 materials mapped to BoxGeometry faces (+X, -X, +Y, -Y, +Z, -Z)
  const faceMaterials = useMemo(() => {
    const mk = (tex: THREE.Texture, emissiveIntensity: number) =>
      new THREE.MeshStandardMaterial({
        map: tex,
        emissiveMap: tex,
        emissive: new THREE.Color("#38BDF8"),
        emissiveIntensity,
        roughness: 0.25,
        metalness: 0.55,
      });
    return [
      mk(cvsTex, 0.8), // +X (Front-right CVS face)
      mk(oracleTex, 0.5), // -X
      mk(cloudTopTex, 0.65), // +Y (Top Cloud face)
      mk(matrixTex, 0.35), // -Y
      mk(oracleTex, 0.65), // +Z (Front-Left ORACLE face)
      mk(matrixTex, 0.45), // -Z
    ];
  }, [matrixTex, oracleTex, cvsTex, cloudTopTex]);

  useEffect(() => {
    return () => {
      faceMaterials.forEach((m) => m.dispose());
    };
  }, [faceMaterials]);

  // In reduced-motion mode the canvas renders on demand: request a frame when the pose inputs change.
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
  }, [hoveredId, reduced, invalidate]);

  useFrame((state, delta) => {
    const g = groupRef.current;
    if (!g) return;
    const t = state.clock.getElapsedTime();

    const hoveredNode = HERO_MODULE_NODES.find((m) => m.id === hoveredId);
    const biasX = hoveredNode ? hoveredNode.tiltBias[0] : 0;
    const biasY = hoveredNode ? hoveredNode.tiltBias[1] : 0;

    if (!reduced) {
      // Smooth continuous levitation (±0.14 units, ~4.5s cycle)
      const lev = Math.sin(t * ((Math.PI * 2) / 4.5)) * 0.14;
      g.position.y = lev;
      cubeElevationMV.set(lev / 0.14);

      // Subtle breathing sway (±2.5 deg = 0.043 rad) + damped pointer tracking (±8 deg = 0.14 rad)
      const breathY = Math.sin(t * 0.85) * 0.043;
      const targetRotX = baseRotX + pointer.y * 0.13 + biasX;
      const targetRotY = baseRotY + breathY + pointer.x * 0.14 + biasY;

      const lerpAlpha = 1 - Math.pow(1 - 0.06, delta * 60);
      g.rotation.x += (targetRotX - g.rotation.x) * lerpAlpha;
      g.rotation.y += (targetRotY - g.rotation.y) * lerpAlpha;

      // Pulse top cloud ripple ring
      if (pulseRingRef.current) {
        const s = 0.92 + Math.sin(t * 2.1) * 0.12;
        pulseRingRef.current.scale.set(s, s, 1);
      }

      // Gently drift internal volumetric sparks
      if (sparksRef.current) {
        sparksRef.current.rotation.y = t * 0.25;
      }
    } else {
      g.position.y = 0;
      g.rotation.x = baseRotX + biasX;
      g.rotation.y = baseRotY + biasY;
    }

    if (coreLightRef.current) {
      const targetIntensity = hoveredNode ? 4.8 : 2.9;
      if (reduced) coreLightRef.current.intensity = targetIntensity;
      else coreLightRef.current.intensity += (targetIntensity - coreLightRef.current.intensity) * 0.1;
    }
  });

  return (
    <group ref={groupRef} rotation={[baseRotX, baseRotY, 0]}>
      {/* Inner recessed structural processor core */}
      <mesh geometry={innerBoxGeo} material={faceMaterials} />

      {/* Outer translucent obsidian glass shell */}
      <mesh geometry={outerBoxGeo}>
        <meshPhysicalMaterial
          color="#0a1e38"
          transparent
          opacity={0.44}
          roughness={0.14}
          metalness={0.22}
          clearcoat={0.9}
          clearcoatRoughness={0.12}
          ior={1.45}
          depthWrite={false}
        />
      </mesh>

      {/* Crisp luminous cyan wireframe edge highlight */}
      <lineSegments geometry={outerEdgesGeo}>
        <lineBasicMaterial color="#38BDF8" transparent opacity={0.85} />
      </lineSegments>

      {/* Levitating glowing cyan Cloud emblem above the top surface (+0.08 offset) */}
      <group position={[0, 0.97, 0]} rotation={[-Math.PI / 2, 0, Math.PI / 4]}>
        <mesh geometry={cloudGeo}>
          <meshBasicMaterial color="#7DD3FC" transparent opacity={0.95} side={THREE.DoubleSide} />
        </mesh>
        <mesh ref={pulseRingRef} position={[0, 0.04, -0.02]}>
          <ringGeometry args={[0.56, 0.6, 48]} />
          <meshBasicMaterial color="#38BDF8" transparent opacity={0.55} side={THREE.DoubleSide} />
        </mesh>
      </group>

      {/* Volumetric internal core light & drifting micro-sparks */}
      <pointLight ref={coreLightRef} color="#38BDF8" intensity={2.9} distance={4.5} />
      <points ref={sparksRef} geometry={sparkGeo}>
        <pointsMaterial
          map={sparkTex}
          color="#BAE6FD"
          size={0.09}
          transparent
          opacity={0.85}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </points>
    </group>
  );
}
