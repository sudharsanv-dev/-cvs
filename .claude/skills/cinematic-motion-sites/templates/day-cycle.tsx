"use client";
/**
 * Pattern E — "A Day": low-poly valley whose time of day is scrubbed by scroll
 * (dawn -> midday -> golden hour -> dusk -> "And then, the moon.").
 *
 * Scroll progress maps to an hour. Every visual (sky gradient, fog, light colour and
 * intensity, sun/moon arc, stars, birds, fireflies) is sampled from ONE keyframe table,
 * so the whole scene is deterministic for a given scroll position.
 *
 * Exports:
 *   default DayCycleScene  -> the <Canvas>; load with next/dynamic({ ssr: false })
 *   DayHud                 -> DOM clock + timeline (semantic, keyboard reachable)
 *   DAY_KEYS, hourAt, formatClock
 */
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import { useEffect, useMemo, useRef, type RefObject } from "react";
import * as THREE from "three";
import { observeScrollProgress, scrollToProgress } from "./scroll-conductor";

export type SkyKey = {
  hour: number;
  label: string;
  top: string;
  bottom: string;
  fog: string;
  light: string;
  lightIntensity: number;
  ambient: number;
  stars: number;
};

export const DAY_KEYS: SkyKey[] = [
  { hour: 6, label: "Dawn", top: "#2b3a67", bottom: "#f4a582", fog: "#d9a38f", light: "#ffb37a", lightIntensity: 0.9, ambient: 0.35, stars: 0.25 },
  { hour: 8, label: "Morning", top: "#4f86c6", bottom: "#cfe3f1", fog: "#cddfe9", light: "#fff1d6", lightIntensity: 1.8, ambient: 0.6, stars: 0 },
  { hour: 12, label: "Midday", top: "#2f74c0", bottom: "#d6ecfa", fog: "#d4e6f2", light: "#ffffff", lightIntensity: 2.6, ambient: 0.8, stars: 0 },
  { hour: 15, label: "Afternoon", top: "#3d7fc4", bottom: "#e7eef0", fog: "#dde6e4", light: "#fff4e0", lightIntensity: 2.2, ambient: 0.7, stars: 0 },
  { hour: 18, label: "Golden hour", top: "#5a6fa8", bottom: "#f6b26b", fog: "#e8b48a", light: "#ff9d4d", lightIntensity: 1.4, ambient: 0.5, stars: 0 },
  { hour: 20, label: "Dusk", top: "#1d2147", bottom: "#b46a7a", fog: "#5a4a66", light: "#9a7cc4", lightIntensity: 0.5, ambient: 0.3, stars: 0.5 },
  { hour: 22, label: "Night", top: "#070a1c", bottom: "#1c2346", fog: "#141a33", light: "#a9bfff", lightIntensity: 0.35, ambient: 0.18, stars: 1 },
];

export const hourAt = (p: number, keys = DAY_KEYS) =>
  keys[0].hour + p * (keys[keys.length - 1].hour - keys[0].hour);

export const formatClock = (hour: number) => {
  const total = Math.round(hour * 60);
  return `${String(Math.floor(total / 60) % 24).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
};

/** Mutable sample of the keyframe table. One instance, rewritten every frame. */
function createSampler(keys: SkyKey[]) {
  const c = (hex: string) => new THREE.Color(hex);
  const parsed = keys.map((k) => ({ ...k, cTop: c(k.top), cBottom: c(k.bottom), cFog: c(k.fog), cLight: c(k.light) }));
  const out = { top: new THREE.Color(), bottom: new THREE.Color(), fog: new THREE.Color(), light: new THREE.Color(), lightIntensity: 1, ambient: 0.5, stars: 0 };
  return (hour: number) => {
    let i = 0;
    while (i < parsed.length - 2 && hour > parsed[i + 1].hour) i++;
    const a = parsed[i];
    const b = parsed[i + 1];
    const t = THREE.MathUtils.clamp((hour - a.hour) / (b.hour - a.hour), 0, 1);
    out.top.lerpColors(a.cTop, b.cTop, t);
    out.bottom.lerpColors(a.cBottom, b.cBottom, t);
    out.fog.lerpColors(a.cFog, b.cFog, t);
    out.light.lerpColors(a.cLight, b.cLight, t);
    out.lightIntensity = THREE.MathUtils.lerp(a.lightIntensity, b.lightIntensity, t);
    out.ambient = THREE.MathUtils.lerp(a.ambient, b.ambient, t);
    out.stars = THREE.MathUtils.lerp(a.stars, b.stars, t);
    return out;
  };
}

// ---------- deterministic terrain ----------
const riverX = (z: number) => Math.sin(z * 0.035) * 9;
function heightAt(x: number, z: number) {
  const rolling = Math.sin(x * 0.11) * Math.cos(z * 0.09) * 1.4 + Math.sin(x * 0.31 + z * 0.17) * 0.5;
  const ridge = z < -55 ? (-z - 55) * 0.55 * (0.55 + 0.45 * Math.sin(x * 0.07 + 1.3)) : 0;
  const bank = THREE.MathUtils.smoothstep(Math.abs(x - riverX(z)), 4, 13);
  return (rolling + 1.6) * bank + ridge - (1 - bank) * 0.8;
}
function mulberry32(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function Valley() {
  const ground = useMemo(() => {
    const g = new THREE.PlaneGeometry(240, 240, 96, 96);
    g.rotateX(-Math.PI / 2);
    const pos = g.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const grass = new THREE.Color("#6f9a3b");
    const rock = new THREE.Color("#8d857c");
    const sand = new THREE.Color("#b9a77f");
    const tmp = new THREE.Color();
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const h = heightAt(x, z);
      pos.setY(i, h);
      if (h > 7) tmp.copy(rock);
      else if (h < 0.4) tmp.copy(sand);
      else tmp.copy(grass);
      tmp.toArray(colors, i * 3);
    }
    g.setAttribute("color", new THREE.BufferAttribute(colors, 3));
    g.computeVertexNormals();
    return g;
  }, []);

  const trees = useRef<THREE.InstancedMesh>(null);
  const TREE_COUNT = 650;
  useEffect(() => {
    const mesh = trees.current;
    if (!mesh) return;
    const rand = mulberry32(7);
    const o = new THREE.Object3D();
    let placed = 0;
    for (let tries = 0; placed < TREE_COUNT && tries < TREE_COUNT * 20; tries++) {
      const x = (rand() - 0.5) * 200;
      const z = 30 - rand() * 110;
      const h = heightAt(x, z);
      if (h < 0.5 || h > 9 || Math.abs(x - riverX(z)) < 7) continue;
      const s = 0.7 + rand() * 1.1;
      o.position.set(x, h + 1.4 * s, z);
      o.scale.set(s, s * (0.9 + rand() * 0.5), s);
      o.rotation.y = rand() * Math.PI;
      o.updateMatrix();
      mesh.setMatrixAt(placed++, o.matrix);
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  }, []);

  return (
    <group>
      <mesh geometry={ground} receiveShadow>
        <meshStandardMaterial vertexColors flatShading roughness={1} />
      </mesh>
      <instancedMesh ref={trees} args={[undefined, undefined, TREE_COUNT]} castShadow>
        <coneGeometry args={[1, 3.2, 6]} />
        <meshStandardMaterial color="#2f5d34" flatShading roughness={0.95} />
      </instancedMesh>
    </group>
  );
}

// ---------- sky ----------
const skyVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;
const skyFragment = /* glsl */ `
  uniform vec3 uTop;
  uniform vec3 uBottom;
  varying vec3 vDir;
  void main() {
    float h = clamp(vDir.y * 1.8 + 0.12, 0.0, 1.0);
    gl_FragColor = vec4(mix(uBottom, uTop, pow(h, 0.75)), 1.0);
    #include <colorspace_fragment>
  }`;

function makeStars(count: number, radius: number) {
  const rand = mulberry32(42);
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    const u = rand() * Math.PI * 2;
    const v = 0.08 + rand() * 0.92; // upper hemisphere only
    const r = Math.sqrt(1 - v * v);
    arr.set([Math.cos(u) * r * radius, v * radius, Math.sin(u) * r * radius], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  return g;
}

function birdGeometry() {
  // thin "V": two wing triangles, tips at y = 0.5 so scale.y flaps them
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    "position",
    new THREE.BufferAttribute(new Float32Array([0, 0.08, 0, 0, -0.08, 0, -1, 0.5, 0, 0, -0.08, 0, 0, 0.08, 0, 1, 0.5, 0]), 3),
  );
  return g;
}

function World({ progress, keys }: { progress: RefObject<number>; keys: SkyKey[] }) {
  const sample = useMemo(() => createSampler(keys), [keys]);
  const { scene, camera } = useThree();

  const skyMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTop: { value: new THREE.Color() }, uBottom: { value: new THREE.Color() } },
        vertexShader: skyVertex,
        fragmentShader: skyFragment,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
      }),
    [],
  );
  const starGeo = useMemo(() => makeStars(1400, 380), []);
  const starMat = useMemo(
    () => new THREE.PointsMaterial({ size: 1.6, sizeAttenuation: false, transparent: true, depthWrite: false, fog: false }),
    [],
  );
  const birdGeo = useMemo(birdGeometry, []);

  const sun = useRef<THREE.Mesh>(null);
  const moon = useRef<THREE.Mesh>(null);
  const key = useRef<THREE.DirectionalLight>(null);
  const hemi = useRef<THREE.HemisphereLight>(null);
  const birds = useRef<THREE.InstancedMesh>(null);
  const fireflies = useRef<THREE.Group>(null);
  const tmp = useMemo(() => ({ o: new THREE.Object3D(), v: new THREE.Vector3() }), []);
  const BIRDS = 9;

  useEffect(() => {
    scene.fog = new THREE.Fog("#ffffff", 40, 210);
    return () => {
      scene.fog = null;
    };
  }, [scene]);

  useFrame(({ clock }, dt) => {
    const p = progress.current ?? 0;
    const hour = hourAt(p, keys);
    const s = sample(hour);

    skyMat.uniforms.uTop.value.copy(s.top);
    skyMat.uniforms.uBottom.value.copy(s.bottom);
    if (scene.fog instanceof THREE.Fog) scene.fog.color.copy(s.fog);
    starMat.opacity = s.stars;

    // sun 06:00 -> 18:00, moon 18:00 -> 06:00, on an arc kept inside the camera's view
    // (fov 45 looking slightly down: peak at ~15 deg above the eye line)
    const arc = (a: number, target: THREE.Vector3) =>
      target.set(Math.cos(a) * 150, Math.sin(a) * 58 + 6, -200);
    const sunA = ((hour - 6) / 12) * Math.PI;
    const moonA = ((hour - 18) / 12) * Math.PI;
    if (sun.current) {
      arc(sunA, sun.current.position);
      sun.current.visible = hour > 5.5 && hour < 18.6;
    }
    if (moon.current) {
      arc(moonA, moon.current.position);
      moon.current.visible = hour > 18.2;
    }
    const lightFrom = hour < 18.5 ? sun.current : moon.current;
    if (key.current && lightFrom) {
      key.current.position.copy(lightFrom.position).multiplyScalar(0.3);
      key.current.position.y = Math.max(8, key.current.position.y); // never light from below
      key.current.color.copy(s.light);
      key.current.intensity = s.lightIntensity;
    }
    if (hemi.current) {
      hemi.current.color.copy(s.top);
      hemi.current.groundColor.copy(s.fog);
      hemi.current.intensity = s.ambient * 1.6;
    }

    // birds: a V formation crossing during daylight
    const b = birds.current;
    if (b) {
      b.visible = hour > 7 && hour < 18.8;
      if (b.visible) {
        const t = clock.elapsedTime;
        const lead = ((t * 6) % 300) - 150;
        for (let k = 0; k < BIRDS; k++) {
          const side = k % 2 ? 1 : -1;
          const rank = Math.ceil(k / 2);
          tmp.o.position.set(lead - rank * 3.2, 32 + Math.sin(t * 0.7 + k) * 0.6 - rank * 0.4, -70 + side * rank * 2.4);
          const flap = 0.35 + 0.65 * Math.abs(Math.sin(t * 7 + k * 1.3));
          tmp.o.scale.set(1.1, flap, 1.1);
          tmp.o.updateMatrix();
          b.setMatrixAt(k, tmp.o.matrix);
        }
        b.instanceMatrix.needsUpdate = true;
      }
    }
    if (fireflies.current) fireflies.current.visible = hour > 19.6;

    // gentle dolly forward over the whole day
    const z = 40 - p * 12;
    camera.position.z += (z - camera.position.z) * (1 - Math.exp(-4 * Math.min(dt, 1 / 30)));
    camera.lookAt(0, 6, -40);
  });

  return (
    <>
      <mesh material={skyMat} renderOrder={-1}>
        <sphereGeometry args={[400, 32, 16]} />
      </mesh>
      <points geometry={starGeo} material={starMat} />
      <mesh ref={sun}>
        <sphereGeometry args={[11, 24, 12]} />
        <meshBasicMaterial color="#fff3d0" fog={false} toneMapped={false} />
      </mesh>
      <mesh ref={moon}>
        <sphereGeometry args={[8, 24, 12]} />
        <meshBasicMaterial color="#f1efe4" fog={false} toneMapped={false} />
      </mesh>
      <hemisphereLight ref={hemi} />
      <directionalLight
        ref={key}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-80}
        shadow-camera-right={80}
        shadow-camera-top={80}
        shadow-camera-bottom={-80}
        shadow-camera-far={300}
      />
      <instancedMesh ref={birds} args={[birdGeo, undefined, BIRDS]}>
        <meshBasicMaterial color="#1d2128" side={THREE.DoubleSide} />
      </instancedMesh>
      <group ref={fireflies} visible={false}>
        <Sparkles count={90} scale={[70, 6, 50]} position={[0, 4, -5]} size={4} speed={0.35} color="#ffe9a3" />
      </group>
      <Valley />
    </>
  );
}

export default function DayCycleScene({
  progress,
  keys = DAY_KEYS,
  active = true,
}: {
  progress: RefObject<number>;
  keys?: SkyKey[];
  active?: boolean;
}) {
  return (
    <Canvas
      shadows="percentage" // PCF; `shadows` (true) requests the removed PCFSoftShadowMap
      dpr={[1, 1.75]}
      frameloop={active ? "always" : "never"}
      camera={{ position: [0, 9, 40], fov: 45, near: 0.5, far: 1000 }}
      aria-hidden="true"
    >
      <World progress={progress} keys={keys} />
    </Canvas>
  );
}

/** DOM overlay: live clock + labelled timeline. Updates text directly, no React state. */
export function DayHud({ sectionRef, keys = DAY_KEYS }: { sectionRef: RefObject<HTMLElement | null>; keys?: SkyKey[] }) {
  const clock = useRef<HTMLParagraphElement>(null);
  const label = useRef<HTMLParagraphElement>(null);
  const marks = useRef<(HTMLButtonElement | null)[]>([]);
  const first = keys[0].hour;
  const span = keys[keys.length - 1].hour - first;

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    return observeScrollProgress(el, (p) => {
      const hour = hourAt(p, keys);
      if (clock.current) clock.current.textContent = formatClock(hour);
      let k = 0;
      while (k < keys.length - 1 && hour >= keys[k + 1].hour) k++;
      if (label.current) label.current.textContent = keys[k].label;
      marks.current.forEach((m, i) => m?.toggleAttribute("data-active", i === k));
    });
  }, [sectionRef, keys]);

  return (
    <>
      <div className="pointer-events-none absolute right-6 top-6 z-10 text-right text-white md:right-10 md:top-8">
        <p ref={clock} className="font-serif text-5xl tabular-nums leading-none md:text-6xl" aria-live="off">
          {formatClock(first)}
        </p>
        <p ref={label} className="mt-1 text-sm italic opacity-80">
          {keys[0].label}
        </p>
      </div>
      <nav aria-label="Time of day" className="absolute inset-x-6 bottom-6 z-10 md:inset-x-10">
        <ol className="flex justify-between border-t border-white/30 pt-3 text-[11px] uppercase tracking-widest text-white/60">
          {keys.map((k, i) => (
            <li key={k.label}>
              <button
                ref={(el) => {
                  marks.current[i] = el;
                }}
                type="button"
                className="grid min-h-11 min-w-11 place-items-center transition-colors hover:text-white data-active:text-white md:min-w-0"
                onClick={() => sectionRef.current && scrollToProgress(sectionRef.current, (k.hour - first) / span)}
              >
                {/* phones: 44px dot targets (the live label sits under the clock); desktop: text labels */}
                <span aria-hidden="true" className="block size-1.5 rounded-full bg-current md:hidden" />
                <span className="max-md:sr-only">{k.label}</span>
              </button>
            </li>
          ))}
        </ol>
      </nav>
    </>
  );
}
