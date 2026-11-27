"use client";
/**
 * Pattern D — isometric miniature world with a scroll camera rail
 * ("a whole logistics company as a tiny 3D city").
 *
 * One orthographic camera glides between authored shots as the page scrolls.
 * Clay-white world, ONE brand colour on everything that moves, soft shadows.
 * Scroll progress arrives through a ref (from useScrollProgress) and is read in useFrame,
 * so React never re-renders while scrolling.
 *
 * Load this file with next/dynamic({ ssr: false }) from a client component, and render a
 * poster image instead when reduced motion is on or WebGL fails (see references/three-worlds.md).
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { OrthographicCamera } from "@react-three/drei";
import { useMemo, useRef, type ReactNode, type RefObject } from "react";
import * as THREE from "three";

export type Vec3 = [number, number, number];
export type Shot = { pos: Vec3; look: Vec3; zoom: number };

/** Classic isometric shot looking at `look`. azimuth 45 deg, elevation ~35.26 deg. */
export function isoShot(look: Vec3, zoom: number, azimuthDeg = 45, distance = 60): Shot {
  const az = THREE.MathUtils.degToRad(azimuthDeg);
  const el = Math.atan(1 / Math.SQRT2);
  const h = Math.cos(el) * distance;
  return {
    look,
    zoom,
    pos: [look[0] + Math.sin(az) * h, look[1] + Math.sin(el) * distance, look[2] + Math.cos(az) * h],
  };
}

const settle = (lambda: number, dt: number) => 1 - Math.exp(-lambda * Math.min(dt, 1 / 30));

function CameraRail({ shots, progress, lag = 5 }: { shots: Shot[]; progress: RefObject<number>; lag?: number }) {
  const camera = useThree((s) => s.camera);
  const v = useMemo(
    () => ({
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      pos: new THREE.Vector3(),
      look: new THREE.Vector3(),
      curLook: new THREE.Vector3(...shots[0].look),
    }),
    [shots],
  );

  useFrame((_, dt) => {
    if (shots.length < 2 || !(camera instanceof THREE.OrthographicCamera)) return;
    const s = (progress.current ?? 0) * (shots.length - 1);
    const i = Math.min(Math.floor(s), shots.length - 2);
    const t = THREE.MathUtils.smootherstep(s - i, 0, 1); // ease each leg, hold at each shot
    const A = shots[i];
    const B = shots[i + 1];
    v.pos.copy(v.a.fromArray(A.pos)).lerp(v.b.fromArray(B.pos), t);
    v.look.copy(v.a.fromArray(A.look)).lerp(v.b.fromArray(B.look), t);
    const k = settle(lag, dt);
    camera.position.lerp(v.pos, k);
    v.curLook.lerp(v.look, k);
    camera.zoom += (THREE.MathUtils.lerp(A.zoom, B.zoom, t) - camera.zoom) * k;
    camera.lookAt(v.curLook);
    camera.updateProjectionMatrix();
  });
  return null;
}

/** Instanced vehicles looping along a closed path. Brand colour, ambient life. */
export function Convoy({
  path,
  count = 6,
  color,
  speed = 0.02,
  size = [0.7, 0.55, 1.6],
}: {
  path: Vec3[];
  count?: number;
  color: string;
  /** Laps per second. */
  speed?: number;
  size?: Vec3;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const curve = useMemo(() => new THREE.CatmullRomCurve3(path.map((p) => new THREE.Vector3(...p)), true), [path]);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), p: new THREE.Vector3(), q: new THREE.Vector3() }), []);

  useFrame(({ clock }) => {
    const mesh = ref.current;
    if (!mesh) return;
    for (let k = 0; k < count; k++) {
      const u = (clock.elapsedTime * speed + k / count) % 1;
      curve.getPointAt(u, tmp.p);
      curve.getPointAt((u + 0.002) % 1, tmp.q);
      tmp.o.position.copy(tmp.p);
      tmp.o.position.y += size[1] / 2;
      tmp.o.lookAt(tmp.q.x, tmp.o.position.y, tmp.q.z); // +Z faces the direction of travel
      tmp.o.updateMatrix();
      mesh.setMatrixAt(k, tmp.o.matrix);
    }
    mesh.instanceMatrix.needsUpdate = true;
  });

  return (
    // instances move every frame, so cached bounds go stale; skip culling (it is a handful of boxes)
    <instancedMesh ref={ref} args={[undefined, undefined, count]} castShadow frustumCulled={false}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} roughness={0.55} />
    </instancedMesh>
  );
}

/** Clay material for everything that is NOT the brand colour. Share one instance. */
export function useClay(color = "#f3f3f1") {
  return useMemo(() => new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0 }), [color]);
}

type IsoWorldProps = {
  shots: Shot[];
  progress: RefObject<number>;
  /** false pauses rendering entirely (off-screen, tab hidden). */
  active?: boolean;
  background?: string;
  /** Half-size of the shadow camera; must cover the visible world. */
  shadowExtent?: number;
  children: ReactNode;
};

export default function IsoWorld({
  shots,
  progress,
  active = true,
  background = "#eceef0",
  shadowExtent = 40,
  children,
}: IsoWorldProps) {
  const e = shadowExtent;
  return (
    <Canvas
      // three >= 0.18x removed PCFSoftShadowMap; R3F's `shadows` (true) and "soft" both ask for it
      // and log a warning. "percentage" = PCFShadowMap.
      shadows="percentage"
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      gl={{ antialias: true, powerPreference: "high-performance" }}
      aria-hidden="true"
    >
      <color attach="background" args={[background]} />
      <fog attach="fog" args={[background, 90, 180]} />
      <OrthographicCamera makeDefault position={shots[0].pos} zoom={shots[0].zoom} near={-500} far={1000} />
      {/* low fill + strong key from the side (NOT the camera's azimuth, or shadows hide behind objects) */}
      <hemisphereLight args={["#ffffff", "#b9bec6", 0.8]} />
      <directionalLight
        position={[-35, 50, 20]}
        intensity={2.8}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-bias={-0.0004}
        shadow-camera-left={-e}
        shadow-camera-right={e}
        shadow-camera-top={e}
        shadow-camera-bottom={-e}
        shadow-camera-near={1}
        shadow-camera-far={200}
      />
      <CameraRail shots={shots} progress={progress} />
      {children}
    </Canvas>
  );
}
