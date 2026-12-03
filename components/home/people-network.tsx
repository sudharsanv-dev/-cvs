import type { CSSProperties } from "react";

/**
 * Hero visual: "Your People. One Connected Record."
 * 40 people scatter in, organise into a reporting hierarchy (org chart), then settle into
 * an organisational cloud. Server Component: geometry is computed at build/render time and
 * the FINAL cloud frame is in the HTML, so no-JS and reduced-motion users see the finished
 * picture. The ~3 s assembly is a pure CSS keyframe timeline (globals.css, `.pn-*`).
 * Decorative only (aria-hidden): the headline carries the meaning.
 */

const W = 800;
const H = 420;
type P = { x: number; y: number };

// Deterministic pseudo-random (stable between server renders).
function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

// ---- Cloud silhouette: union of four circles over a flat base ----------------
const circles = [
  { x: 300, y: 250, r: 70 },
  { x: 390, y: 190, r: 100 },
  { x: 500, y: 215, r: 82 },
  { x: 575, y: 272, r: 45 },
];
const BASE_Y = 312;
// The cloud is the four circles plus a solid body from x 268–595 down to the flat base.
const inBody = (p: P) => p.x > 268 && p.x < 595 && p.y > 240 && p.y < BASE_Y - 0.5;
const inside = (p: P, skip = -1) =>
  inBody(p) || circles.some((c, i) => i !== skip && Math.hypot(p.x - c.x, p.y - c.y) < c.r - 0.5);

function cloudOutline(count: number): P[] {
  const pts: P[] = [];
  circles.forEach((c, i) => {
    for (let k = 0; k < 720; k++) {
      const a = (k / 720) * Math.PI * 2;
      const p = { x: c.x + Math.cos(a) * c.r, y: c.y + Math.sin(a) * c.r };
      if (p.y <= BASE_Y && !inside(p, i)) pts.push(p);
    }
  });
  const baseXs = pts.filter((p) => Math.abs(p.y - BASE_Y) < 1.5).map((p) => p.x);
  for (let x = Math.min(...baseXs); x <= Math.max(...baseXs); x += 1) pts.push({ x, y: BASE_Y });

  const cx = 420;
  const cy = 235;
  pts.sort((a, b) => Math.atan2(a.y - cy, a.x - cx) - Math.atan2(b.y - cy, b.x - cx));
  const seg = pts.map((p, i) => Math.hypot(p.x - pts[(i + 1) % pts.length].x, p.y - pts[(i + 1) % pts.length].y));
  const total = seg.reduce((s, d) => s + d, 0);
  const out: P[] = [];
  let acc = 0;
  let next = 0;
  for (let i = 0; i < pts.length && out.length < count; i++) {
    if (acc >= next) {
      out.push(pts[i]);
      next += total / count;
    }
    acc += seg[i];
  }
  return out;
}

const interior: P[] = [
  { x: 330, y: 260 }, { x: 380, y: 230 }, { x: 430, y: 200 }, { x: 400, y: 140 }, { x: 470, y: 250 },
  { x: 520, y: 260 }, { x: 540, y: 230 }, { x: 400, y: 280 }, { x: 350, y: 295 }, { x: 480, y: 290 },
];

// ---- Org chart: 1 → 3 → 9 → 27 ---------------------------------------------
const LEVEL_Y = [44, 132, 220, 330];
function orgChart() {
  const leaves = Array.from({ length: 27 }, (_, i) => ({ x: 40 + (i * (W - 80)) / 26, y: LEVEL_Y[3] }));
  const mid = Array.from({ length: 9 }, (_, i) => ({ x: (leaves[i * 3].x + leaves[i * 3 + 2].x) / 2, y: LEVEL_Y[2] }));
  const heads = Array.from({ length: 3 }, (_, i) => ({ x: (mid[i * 3].x + mid[i * 3 + 2].x) / 2, y: LEVEL_Y[1] }));
  const top = [{ x: (heads[0].x + heads[2].x) / 2, y: LEVEL_Y[0] }];
  const nodes = [...top, ...heads, ...mid, ...leaves];
  const lines: string[] = [];
  const connect = (parent: P, kids: P[]) => {
    const barY = (parent.y + kids[0].y) / 2;
    lines.push(
      `M${parent.x} ${parent.y + 12}V${barY}M${kids[0].x} ${barY}H${kids[kids.length - 1].x}` +
        kids.map((k) => `M${k.x} ${barY}V${k.y - 12}`).join(""),
    );
  };
  connect(top[0], heads);
  heads.forEach((h, i) => connect(h, mid.slice(i * 3, i * 3 + 3)));
  mid.forEach((m, i) => connect(m, leaves.slice(i * 3, i * 3 + 3)));
  return { nodes, path: lines.join("") };
}

function build() {
  // Scale the cloud up around its centre so it fills the frame like the org chart does.
  const grow = (p: P): P => ({ x: 415 + (p.x - 415) * 1.3, y: 228 + (p.y - 228) * 1.3 });
  const outline = cloudOutline(30).map(grow);
  const cloud = [...outline, ...interior.map(grow)];

  // Cloud links: the outline loop + each interior node to its two nearest neighbours.
  const links = new Set<string>();
  const key = (a: number, b: number) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  outline.forEach((_, i) => links.add(key(i, (i + 1) % outline.length)));
  cloud.slice(outline.length).forEach((p, j) => {
    const i = outline.length + j;
    cloud
      .map((q, k) => ({ k, d: Math.hypot(p.x - q.x, p.y - q.y) }))
      .filter((o) => o.k !== i)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2)
      .forEach((o) => links.add(key(i, o.k)));
  });
  const cloudPath = [...links]
    .map((l) => {
      const [a, b] = l.split("-").map(Number);
      return `M${cloud[a].x.toFixed(1)} ${cloud[a].y.toFixed(1)}L${cloud[b].x.toFixed(1)} ${cloud[b].y.toFixed(1)}`;
    })
    .join("");

  const tree = orgChart();
  // Pair tree and cloud positions left-to-right so people mostly move vertically (few crossings).
  const treeOrder = tree.nodes.map((p, i) => ({ p, i })).sort((a, b) => a.p.x - b.p.x);
  const cloudOrder = cloud.map((p, i) => ({ p, i })).sort((a, b) => a.p.x - b.p.x);
  const rand = rng(7);
  const people = cloudOrder.map(({ p: end }, n) => {
    const mid = treeOrder[n].p;
    const start = { x: 30 + rand() * (W - 60), y: 30 + rand() * (H - 60) };
    return { end, mid, start, delay: Math.round(rand() * 6) * 40 };
  });

  return { people, cloudPath, treePath: tree.path };
}

const { people, cloudPath, treePath } = build();

export function PeopleNetwork({ className = "" }: { className?: string }) {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={`pn ${className}`} aria-hidden="true" focusable="false">
      <path className="pn-tree" d={treePath} />
      <path className="pn-links" d={cloudPath} pathLength={1} />
      {people.map(({ end, mid, start, delay }, i) => (
        <g key={i} transform={`translate(${end.x.toFixed(1)} ${end.y.toFixed(1)})`}>
          <g
            className="pn-person"
            style={
              {
                "--dx0": `${(start.x - end.x).toFixed(1)}px`,
                "--dy0": `${(start.y - end.y).toFixed(1)}px`,
                "--dx1": `${(mid.x - end.x).toFixed(1)}px`,
                "--dy1": `${(mid.y - end.y).toFixed(1)}px`,
                "--d": `${delay}ms`,
              } as CSSProperties
            }
          >
            <circle cy={-5} r={4} />
            <path d="M-7 8.5a7 7 0 0 1 14 0Z" />
          </g>
        </g>
      ))}
    </svg>
  );
}

export default PeopleNetwork;
