#!/usr/bin/env node
/**
 * make-sequence.mjs — turn one rendered/AI-generated clip into scroll-scrub assets.
 *
 *   node make-sequence.mjs <input.mp4> <outDir> [options]
 *
 * Writes into <outDir>:
 *   desktop/f_0001.webp …   landscape frames (default 24 fps, 1600 px wide)
 *   mobile/f_0001.webp …    portrait 9:16 crop around --focal-x (default 18 fps, 900 px wide)
 *   poster.webp, poster-mobile.webp   first frames (LCP + reduced-motion fallback)
 *   scrub.mp4               (with --video) H.264, short GOP, faststart, no audio — for the <video> renderer
 *   manifest.json           frame counts, sizes, byte totals, URL patterns for <ScrollSequence>
 *
 * Options:
 *   --fps 24  --width 1600  --quality 78
 *   --mobile-fps 18  --mobile-width 900  --focal-x 0.5  --no-mobile
 *   --start 0 --end <sec>    trim before extracting
 *   --video                  also write scrub.mp4
 *   --base /seq/hero         public URL base (auto-detected when outDir is inside /public)
 *   --dry-run                print the ffmpeg commands and exit
 *
 * Needs ffmpeg (and ffprobe for sizes) on PATH, or FFMPEG_PATH / FFPROBE_PATH.
 * Windows: winget install Gyan.FFmpeg   macOS: brew install ffmpeg
 */
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { join, resolve, sep } from "node:path";
import { parseArgs } from "node:util";

const { values: o, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    fps: { type: "string", default: "24" },
    width: { type: "string", default: "1600" },
    quality: { type: "string", default: "78" },
    "mobile-fps": { type: "string", default: "18" },
    "mobile-width": { type: "string", default: "900" },
    "focal-x": { type: "string", default: "0.5" },
    "no-mobile": { type: "boolean", default: false },
    start: { type: "string" },
    end: { type: "string" },
    video: { type: "boolean", default: false },
    base: { type: "string" },
    "dry-run": { type: "boolean", default: false },
  },
});

const [input, outArg] = positionals;
if (!input || !outArg) {
  console.error("usage: node make-sequence.mjs <input.mp4> <outDir> [--fps 24 --width 1600 --video --dry-run …]");
  process.exit(1);
}

const FFMPEG = process.env.FFMPEG_PATH || "ffmpeg";
const FFPROBE = process.env.FFPROBE_PATH || "ffprobe";
const out = resolve(outArg);
const num = (k, min, max) => {
  const v = Number(o[k]);
  if (!Number.isFinite(v) || v < min || v > max) {
    console.error(`--${k} must be a number between ${min} and ${max} (got "${o[k]}")`);
    process.exit(1);
  }
  return v;
};
const fps = num("fps", 1, 60);
const width = num("width", 320, 4096);
const quality = num("quality", 1, 100);
const mFps = num("mobile-fps", 1, 60);
const mWidth = num("mobile-width", 240, 2160);
const focalX = num("focal-x", 0, 1);

// public URL base: everything after /public/ when outDir lives inside a Next.js public folder
const base =
  o.base ??
  (out.includes(`${sep}public${sep}`) ? "/" + out.split(`${sep}public${sep}`).pop().split(sep).join("/") : "");

const trim = [...(o.start ? ["-ss", o.start] : []), ...(o.end ? ["-to", o.end] : [])];
const head = ["-hide_banner", "-loglevel", "error", "-y", ...trim, "-i", input, "-an"];
const webp = ["-c:v", "libwebp", "-quality", String(quality), "-compression_level", "6"];
// 9:16 crop centred on focalX; quotes protect the commas inside the expressions
const portrait = `crop=w='min(iw,ih*9/16)':h='min(ih,iw*16/9)':x='(iw-ow)*${focalX}':y='(ih-oh)/2'`;

const jobs = [
  { dir: "desktop", args: [...head, "-vf", `fps=${fps},scale=${width}:-2:flags=lanczos`, ...webp, join(out, "desktop", "f_%04d.webp")] },
  { dir: "", args: [...head, "-frames:v", "1", "-vf", `scale=${width}:-2:flags=lanczos`, ...webp, join(out, "poster.webp")] },
];
if (!o["no-mobile"]) {
  jobs.push(
    { dir: "mobile", args: [...head, "-vf", `${portrait},fps=${mFps},scale=${mWidth}:-2:flags=lanczos`, ...webp, join(out, "mobile", "f_%04d.webp")] },
    { dir: "", args: [...head, "-frames:v", "1", "-vf", `${portrait},scale=${mWidth}:-2:flags=lanczos`, ...webp, join(out, "poster-mobile.webp")] },
  );
}
if (o.video) {
  jobs.push({
    dir: "",
    args: [
      ...head,
      "-vf", `scale=${width}:-2:flags=lanczos`,
      "-c:v", "libx264", "-preset", "slow", "-crf", "21", "-pix_fmt", "yuv420p",
      // a keyframe every 6 frames keeps seeks cheap when scrubbing backwards
      "-g", "6", "-keyint_min", "6", "-sc_threshold", "0",
      "-movflags", "+faststart",
      join(out, "scrub.mp4"),
    ],
  });
}

if (o["dry-run"]) {
  for (const j of jobs) console.log([FFMPEG, ...j.args.map((a) => (/[\s'(),]/.test(a) ? JSON.stringify(a) : a))].join(" "));
  console.log(`\nbase URL: ${base || "(none — pass --base)"}`);
  process.exit(0);
}

for (const j of jobs) {
  mkdirSync(join(out, j.dir), { recursive: true });
  const r = spawnSync(FFMPEG, j.args, { stdio: "inherit" });
  if (r.error?.code === "ENOENT") {
    console.error(`ffmpeg not found. Install it (winget install Gyan.FFmpeg / brew install ffmpeg) or set FFMPEG_PATH.`);
    process.exit(1);
  }
  if (r.status !== 0) process.exit(r.status ?? 1);
}

const probe = (file) => {
  const r = spawnSync(FFPROBE, ["-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height", "-of", "csv=p=0", file], { encoding: "utf8" });
  const [w, h] = (r.stdout || "").trim().split(",").map(Number);
  return w && h ? { width: w, height: h } : {};
};
const describe = (dir) => {
  const files = readdirSync(join(out, dir)).filter((f) => f.endsWith(".webp")).sort();
  const bytes = files.reduce((s, f) => s + statSync(join(out, dir, f)).size, 0);
  return {
    pattern: `${base}/${dir}/f_%04d.webp`,
    frameCount: files.length,
    ...probe(join(out, dir, files[0])),
    totalKB: Math.round(bytes / 1024),
    avgKB: Math.round(bytes / 1024 / Math.max(1, files.length)),
  };
};

const manifest = {
  source: input,
  generated: new Date().toISOString(),
  desktop: { ...describe("desktop"), fps },
  ...(o["no-mobile"] ? {} : { mobile: { ...describe("mobile"), fps: mFps } }),
  poster: `${base}/poster.webp`,
  ...(o["no-mobile"] ? {} : { mobilePoster: `${base}/poster-mobile.webp` }),
  ...(o.video ? { video: `${base}/scrub.mp4` } : {}),
};
writeFileSync(join(out, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(JSON.stringify(manifest, null, 2));

const budgetKB = { desktop: 12_000, mobile: 5_000 };
for (const k of ["desktop", "mobile"]) {
  const m = manifest[k];
  if (m && m.totalKB > budgetKB[k]) {
    console.warn(`\n! ${k} set is ${m.totalKB} KB (budget ~${budgetKB[k]} KB). Lower --${k === "mobile" ? "mobile-" : ""}fps, width or --quality, or trim the clip.`);
  }
}
