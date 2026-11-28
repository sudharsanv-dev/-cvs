"use client";

import { useEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";

interface CloudVantage3DCloudProps {
  pointer: { x: number; y: number };
  hovered: boolean;
  reduced: boolean;
  fixedAngleDeg?: number | null;
}

const TURN_SECONDS = 30; // one full 360° turn every 30 s around Y
const TURN_SPEED = (Math.PI * 2) / TURN_SECONDS;

/** Cloud silhouette control points (scene units). Shared by the 3D extrusion and the 2D face texture clip. */
type Seg = [string, number, number, number?, number?, number?, number?];
const CLOUD_PATH: Seg[] = [
  ["M", -1.18, -0.78],
  ["L", 1.22, -0.78],
  ["C", 1.88, -0.78, 1.98, 0.24, 1.32, 0.4],
  ["C", 1.28, 1.18, 0.38, 1.54, -0.18, 1.16],
  ["C", -0.54, 1.32, -1.16, 1.02, -1.18, 0.54],
  ["C", -1.82, 0.44, -1.86, -0.78, -1.18, -0.78],
];

function createCloudShape(k = 1): THREE.Shape {
  const s = new THREE.Shape();
  for (const seg of CLOUD_PATH) {
    if (seg[0] === "M") s.moveTo(seg[1] * k, seg[2] * k);
    else if (seg[0] === "L") s.lineTo(seg[1] * k, seg[2] * k);
    else s.bezierCurveTo(seg[1] * k, seg[2] * k, seg[3]! * k, seg[4]! * k, seg[5]! * k, seg[6]! * k);
  }
  s.closePath();
  return s;
}

/** Procedural studio reflection environment (no network cost). */
function createProceduralEnvMap(gl: THREE.WebGLRenderer): THREE.Texture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  const bg = ctx.createLinearGradient(0, 0, 0, 128);
  bg.addColorStop(0, "#0A1C3A");
  bg.addColorStop(0.35, "#1E4F94");
  bg.addColorStop(0.55, "#4E9BFF");
  bg.addColorStop(0.75, "#10264A");
  bg.addColorStop(1, "#060C18");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(20, 20, 90, 14);
  ctx.fillRect(150, 28, 70, 10);
  ctx.fillStyle = "#9FD8FF";
  ctx.fillRect(0, 56, 256, 6);
  const warm = ctx.createLinearGradient(0, 90, 256, 90);
  warm.addColorStop(0, "rgba(255,190,90,0)");
  warm.addColorStop(0.5, "rgba(255,190,90,0.9)");
  warm.addColorStop(1, "rgba(255,190,90,0)");
  ctx.fillStyle = warm;
  ctx.fillRect(0, 86, 256, 16);
  const equirect = new THREE.CanvasTexture(canvas);
  equirect.mapping = THREE.EquirectangularReflectionMapping;
  equirect.colorSpace = THREE.SRGBColorSpace;
  const pmrem = new THREE.PMREMGenerator(gl);
  const env = pmrem.fromEquirectangular(equirect).texture;
  equirect.dispose();
  pmrem.dispose();
  return env;
}

// Face texture: plane of FACE_W x FACE_H scene units centred at FACE_Y, drawn on a TEX_W x TEX_H canvas.
const FACE_W = 3.9;
const FACE_H = 2.4375;
const FACE_Y = 0.32;
const TEX_W = 1600;
const TEX_H = 1000;
const tx = (x: number) => ((x + FACE_W / 2) / FACE_W) * TEX_W;
const ty = (y: number) => ((FACE_Y + FACE_H / 2 - y) / FACE_H) * TEX_H;

function cloudPath(ctx: CanvasRenderingContext2D, k = 1) {
  ctx.beginPath();
  for (const seg of CLOUD_PATH) {
    if (seg[0] === "M") ctx.moveTo(tx(seg[1] * k), ty(seg[2] * k));
    else if (seg[0] === "L") ctx.lineTo(tx(seg[1] * k), ty(seg[2] * k));
    else ctx.bezierCurveTo(tx(seg[1] * k), ty(seg[2] * k), tx(seg[3]! * k), ty(seg[4]! * k), tx(seg[5]! * k), ty(seg[6]! * k));
  }
  ctx.closePath();
}

/** Draws the glass face: inner glow, grid, light wave, bar chart, dotted world map, emblem and brand name. */
function drawFace(ctx: CanvasRenderingContext2D, logo: HTMLImageElement | null) {
  ctx.clearRect(0, 0, TEX_W, TEX_H);
  ctx.save();
  cloudPath(ctx, 0.97);
  ctx.clip();

  // Inner glass glow
  const glow = ctx.createRadialGradient(tx(0), ty(0.25), 40, tx(0), ty(0.1), 900);
  glow.addColorStop(0, "rgba(90,180,255,0.55)");
  glow.addColorStop(0.5, "rgba(20,100,220,0.35)");
  glow.addColorStop(1, "rgba(5,30,80,0.15)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, TEX_W, TEX_H);

  // Top sheen
  const sheen = ctx.createLinearGradient(0, ty(1.4), 0, ty(0.5));
  sheen.addColorStop(0, "rgba(220,240,255,0.35)");
  sheen.addColorStop(1, "rgba(220,240,255,0)");
  ctx.fillStyle = sheen;
  ctx.fillRect(0, 0, TEX_W, ty(0.5));

  // Grid
  ctx.strokeStyle = "rgba(140,200,255,0.16)";
  ctx.lineWidth = 2;
  for (let x = 0; x <= TEX_W; x += 64) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, TEX_H); ctx.stroke(); }
  for (let y = 0; y <= TEX_H; y += 64) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(TEX_W, y); ctx.stroke(); }

  // Flowing light waves along the bottom
  ctx.shadowColor = "#38A8FF";
  ctx.shadowBlur = 24;
  ctx.lineWidth = 5;
  ctx.strokeStyle = "rgba(150,215,255,0.8)";
  ctx.beginPath(); ctx.moveTo(tx(-1.8), ty(-0.55)); ctx.bezierCurveTo(tx(-0.8), ty(-0.25), tx(0.4), ty(-0.75), tx(1.9), ty(-0.42)); ctx.stroke();
  ctx.lineWidth = 3;
  ctx.strokeStyle = "rgba(200,235,255,0.55)";
  ctx.beginPath(); ctx.moveTo(tx(-1.8), ty(-0.68)); ctx.bezierCurveTo(tx(-0.6), ty(-0.82), tx(0.6), ty(-0.35), tx(1.9), ty(-0.6)); ctx.stroke();
  ctx.shadowBlur = 0;

  // Bar chart panel (left lobe)
  const cx0 = tx(-1.6), cx1 = tx(-0.98), cy0 = ty(0.28), cy1 = ty(-0.5);
  ctx.fillStyle = "rgba(10,40,90,0.45)";
  ctx.strokeStyle = "rgba(120,200,255,0.7)";
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(cx0, cy0, cx1 - cx0, cy1 - cy0, 14); ctx.fill(); ctx.stroke();
  const heights = [0.25, 0.38, 0.32, 0.5, 0.62, 0.55, 0.86];
  const bw = (cx1 - cx0 - 40) / heights.length;
  ctx.shadowColor = "#38A8FF";
  ctx.shadowBlur = 18;
  heights.forEach((h, i) => {
    const bh = (cy1 - cy0 - 50) * h;
    const x = cx0 + 20 + i * bw + bw * 0.18;
    const g = ctx.createLinearGradient(0, cy1 - 18 - bh, 0, cy1 - 18);
    g.addColorStop(0, "#BFF0FF");
    g.addColorStop(1, "#1C8CFF");
    ctx.fillStyle = g;
    ctx.fillRect(x, cy1 - 18 - bh, bw * 0.64, bh);
  });
  ctx.strokeStyle = "#E6F8FF";
  ctx.lineWidth = 4;
  ctx.beginPath();
  heights.forEach((h, i) => {
    const x = cx0 + 20 + i * bw + bw * 0.5;
    const y = cy1 - 18 - (cy1 - cy0 - 50) * h - 22;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  });
  ctx.stroke();
  ctx.shadowBlur = 0;

  // Dotted world map (right lobe)
  const clusters: Array<[number, number, number, number, number]> = [
    [-0.28, 0.14, 0.14, 0.12, 60], [-0.16, -0.16, 0.07, 0.14, 34], [0.06, 0.18, 0.1, 0.08, 36],
    [0.07, -0.06, 0.11, 0.16, 48], [0.26, 0.14, 0.18, 0.12, 70], [0.34, -0.2, 0.08, 0.06, 20],
  ];
  ctx.fillStyle = "#9BE6FF";
  ctx.shadowColor = "#38A8FF";
  ctx.shadowBlur = 8;
  for (const [cx, cy, rx, ry, n] of clusters) {
    for (let i = 0; i < n; i++) {
      const a = (((i * 73 + 17) % n) / n) * Math.PI * 2;
      const r = Math.sqrt(((i * 37 + 11) % (n + 3)) / (n + 3)) * 0.95;
      const x = 1.2 + (cx + Math.cos(a) * rx * r) * 1.05;
      const y = -0.08 + (cy + Math.sin(a) * ry * r) * 1.3;
      ctx.beginPath(); ctx.arc(tx(x), ty(y), 4.2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.shadowBlur = 0;
  ctx.restore();

  // Glowing edge line just inside the rim
  ctx.save();
  cloudPath(ctx, 0.965);
  ctx.strokeStyle = "rgba(170,225,255,0.85)";
  ctx.lineWidth = 4;
  ctx.shadowColor = "#56B8FF";
  ctx.shadowBlur = 20;
  ctx.stroke();
  ctx.restore();

  // Emblem (from the brand logo): white mark recoloured to electric blue with a glow
  if (logo) {
    const w = 460, h = 320;
    const off = document.createElement("canvas");
    off.width = w; off.height = h;
    const o = off.getContext("2d")!;
    o.drawImage(logo, 0, 0, logo.naturalWidth, Math.round(logo.naturalHeight * 0.62), 0, 0, w, h);
    const d = o.getImageData(0, 0, w, h);
    for (let i = 0; i < d.data.length; i += 4) {
      const wht = Math.max(0, Math.min(255, ((d.data[i] + d.data[i + 1] * 0.85) / 1.85 - 95) * 3.2));
      d.data[i] = 70; d.data[i + 1] = 170; d.data[i + 2] = 255; d.data[i + 3] = wht;
    }
    o.putImageData(d, 0, 0);
    ctx.save();
    ctx.shadowColor = "#008BFF";
    ctx.shadowBlur = 40;
    ctx.drawImage(off, tx(0) - w / 2, ty(0.74) - h / 2);
    ctx.drawImage(off, tx(0) - w / 2, ty(0.74) - h / 2);
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#BFE6FF";
    ctx.drawImage(off, tx(0) - w / 2, ty(0.74) - h / 2);
    ctx.drawImage(off, tx(0) - w / 2, ty(0.74) - h / 2);
    ctx.restore();
  }

  // Brand name
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#FFFFFF";
  ctx.shadowColor = "#0A5BD6";
  ctx.shadowBlur = 26;
  ctx.font = "700 104px Inter, system-ui, sans-serif";
  ctx.fillText("Cloud Vantage", tx(0), ty(0.1));
  ctx.font = "700 96px Inter, system-ui, sans-serif";
  ctx.fillText("Solutions", tx(0), ty(-0.18));
  ctx.restore();
}

function useFaceTexture(): THREE.CanvasTexture {
  const tex = useMemo(() => {
    const canvas = document.createElement("canvas");
    canvas.width = TEX_W;
    canvas.height = TEX_H;
    drawFace(canvas.getContext("2d")!, null);
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, []);

  useEffect(() => {
    let active = true;
    const img = new window.Image();
    img.src = "/images/brand/cvs-logo.webp";
    const redraw = () => {
      if (!active) return;
      drawFace((tex.image as HTMLCanvasElement).getContext("2d")!, img);
      tex.needsUpdate = true;
    };
    img.onload = redraw;
    // Fonts may arrive after the first draw; redraw once they are ready.
    document.fonts?.ready.then(() => active && (img.complete ? redraw() : null));
    return () => {
      active = false;
      tex.dispose();
    };
  }, [tex]);

  return tex;
}

const DEPTH = 0.9;
const BEVEL_T = 0.2;

export function CloudVantage3DCloud({ pointer, hovered, reduced, fixedAngleDeg = null }: CloudVantage3DCloudProps) {
  const cloudGroupRef = useRef<THREE.Group>(null);
  const { gl, scene, camera } = useThree();
  const angleRef = useRef(0);
  const faceTex = useFaceTexture();

  useEffect(() => {
    const env = createProceduralEnvMap(gl);
    const prev = scene.environment;
    scene.environment = env;
    return () => {
      scene.environment = prev;
      env.dispose();
    };
  }, [gl, scene]);

  const bodyGeo = useMemo(() => {
    const g = new THREE.ExtrudeGeometry(createCloudShape(1), {
      depth: DEPTH,
      bevelEnabled: true,
      bevelThickness: BEVEL_T,
      bevelSize: 0.13,
      bevelSegments: 10,
      curveSegments: 64,
    });
    g.translate(0, 0, -DEPTH / 2);
    return g;
  }, []);
  useEffect(() => () => bodyGeo.dispose(), [bodyGeo]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.1);
    const t = state.clock.getElapsedTime();
    const g = cloudGroupRef.current;
    if (g) {
      if (fixedAngleDeg !== null) {
        angleRef.current = (fixedAngleDeg * Math.PI) / 180;
        g.position.y = 0.08;
      } else if (reduced) {
        angleRef.current = 0;
        g.position.y = 0.08;
      } else {
        if (hovered) {
          const twoPi = Math.PI * 2;
          let wrapped = ((angleRef.current % twoPi) + twoPi) % twoPi;
          if (wrapped > Math.PI) wrapped -= twoPi;
          angleRef.current -= wrapped * (1 - Math.exp(-3.2 * dt));
        } else {
          angleRef.current += TURN_SPEED * dt;
        }
        g.position.y = 0.08 + Math.sin(t * ((Math.PI * 2) / 6)) * 0.055;
      }
      g.rotation.y = angleRef.current;
    }

    if (!reduced) {
      const damping = 1 - Math.exp(-4.5 * dt);
      camera.position.x += (pointer.x * 0.42 - camera.position.x) * damping;
      camera.position.y += (0.5 - pointer.y * 0.24 - camera.position.y) * damping;
    } else {
      camera.position.set(0, 0.5, 6.2);
    }
    camera.lookAt(0, -0.05, 0);
  });

  const faceZ = DEPTH / 2 + BEVEL_T + 0.012;
  const face = (back: boolean) => (
    <mesh position={[0, FACE_Y, back ? -faceZ : faceZ]} rotation={[0, back ? Math.PI : 0, 0]} renderOrder={2}>
      <planeGeometry args={[FACE_W, FACE_H]} />
      <meshBasicMaterial map={faceTex} transparent depthWrite={false} toneMapped={false} />
    </mesh>
  );

  return (
    <group position={[0, 0.22, 0]} scale={0.98}>
      <group ref={cloudGroupRef} position={[0, 0.08, 0]}>
        <mesh geometry={bodyGeo} renderOrder={1}>
          {/* Front/back caps: translucent electric-blue glass */}
          <meshPhysicalMaterial
            attach="material-0"
            color="#1F6FD6"
            metalness={0.1}
            roughness={0.1}
            clearcoat={1}
            clearcoatRoughness={0.05}
            transparent
            opacity={0.5}
            emissive="#0B4FB5"
            emissiveIntensity={0.55}
            depthWrite={false}
          />
          {/* Sides and bevel: polished chrome */}
          <meshPhysicalMaterial
            attach="material-1"
            color="#E8F2FF"
            metalness={1}
            roughness={0.08}
            clearcoat={1}
            clearcoatRoughness={0.05}
            envMapIntensity={1.6}
          />
        </mesh>
        {face(false)}
        {face(true)}
      </group>

      {/* Stationary pedestal (does not rotate) */}
      <group position={[0, -1.38, 0]}>
        <mesh position={[0, 0.14, 0]}>
          <cylinderGeometry args={[0.9, 1.05, 0.22, 64]} />
          <meshPhysicalMaterial color="#C9DDF5" metalness={1} roughness={0.15} clearcoat={1} />
        </mesh>
        <mesh position={[0, 0.0, 0]}>
          <cylinderGeometry args={[1.6, 1.72, 0.12, 96]} />
          <meshPhysicalMaterial color="#0E2340" metalness={0.9} roughness={0.2} clearcoat={0.8} />
        </mesh>
        <mesh position={[0, -0.12, 0]}>
          <cylinderGeometry args={[2.2, 2.32, 0.12, 96]} />
          <meshPhysicalMaterial color="#0A1A30" metalness={0.9} roughness={0.18} clearcoat={0.8} />
        </mesh>
        <mesh position={[0, 0.065, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[1.64, 0.03, 16, 120]} />
          <meshBasicMaterial color="#56C8FF" toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.055, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[2.25, 0.035, 16, 140]} />
          <meshBasicMaterial color="#F6B85E" toneMapped={false} />
        </mesh>
        <mesh position={[0, -0.19, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.3, 2.45, 96]} />
          <meshBasicMaterial color="#1A7CFF" transparent opacity={0.14} side={THREE.DoubleSide} />
        </mesh>
      </group>
    </group>
  );
}

export default CloudVantage3DCloud;
