# Asset pipeline: AI image -> AI video -> web-ready frames

The reels' "3D" is mostly generated media. This file is the production line. Ask before
using any paid generator or the user's credits, and log what was generated (see §6).

## 1. Tool landscape (examples, availability changes monthly)

| Job | Examples | Notes |
|---|---|---|
| Hero stills, edits that keep the camera | Gemini image models, GPT image, Midjourney, Flux, Ideogram | Pick one that supports **image editing with a reference** (needed for B and C). |
| Image -> video, first + last frame | Kling, Veo, Seedance, Runway, Grok Imagine | First/last-frame conditioning is what makes transitions land exactly on your stills. |
| Aggregators (many models, one account) | Higgsfield, Krea, Freepik | Reel 4 ("Claude + Higgsfield") used this route for the construction stages. |
| Design agents (character sets, brand kits) | Lovart | Reel 3 used it to produce every head angle plus idle and blink. |
| 3D models | CC0 kits (Kenney, Quaternius, Poly Pizza), AI 3D (Meshy, Tripo, Hunyuan3D), or procedural primitives | For pattern D, procedural boxes in clay white are often enough. |
| Prompt libraries | MotionSites.ai (paid prompt packs for animated heroes) | It sells prompts, not code. This skill replaces the need for it. |

## 2. Shared prompt rules

- Write the **style preamble** once (from the style bible) and paste it byte-for-byte into
  every prompt for the page: lighting, lens, palette, material, mood.
- **No text, no logos, no UI** in generated media. Copy is HTML.
- **Composition for copy:** subject centre-right (or centre-bottom), quiet negative space
  where the headline will sit, nothing important within 8 % of the edges.
- **Background that matches the page.** A studio backdrop in the page's surface colour lets
  the canvas edge disappear (Reel 1's off-white sky for the jet).
- **One continuous camera move, no cuts** for any clip that will be scrubbed.
- Generate **16:9 for desktop**. If the model supports it, generate a separate **9:16**
  pass for mobile; otherwise crop from 16:9 with `--focal-x` and keep the subject central.
- Run a cheap calibration generation (short, low resolution) before the final one.

## 3. Recipes per pattern

### A. Scrubbed film (jet / product hero)

1. **Start frame:** `[style preamble]. A private jet in three-quarter view, flying left to
   right, engines glowing, soft volumetric clouds, off-white sky (#f2f2ef), subject in the
   right two thirds, empty space top-left for a headline. Photoreal, 16:9, no text.`
2. **End frame (edit of the start frame):** `Same image, same camera and lens. The jet is
   separated into an exploded view: fuselage, wings, engines and tail drifting apart with
   small gaps, wisps of vapour, same lighting.`
3. **Clip:** image-to-video with first = start, last = end: `Single continuous shot, no
   cuts. The jet glides forward, then its parts separate smoothly into an exploded view.
   Camera locked with a very slow push-in. Same lighting throughout. 6 seconds.`
4. Frames: `node scripts/make-sequence.mjs jet.mp4 public/seq/jet --focal-x 0.6`
5. Optional idle loop before scrolling: generate a 2-3 s loopable clip of the start state
   and play it until the first scroll (see scroll-film.md).

### B. Staged story (construction, assembly, before/after)

The camera must not move between stages, so **generate the final state first and edit
backwards**. Each edit says "same exact camera, lens, framing, and light".

1. Final: `[preamble]. A white two-storey farmhouse with a deep porch in a clearing of tall
   pines, late afternoon light, eye-level 35 mm, 16:9, no people, no text.`
2. Edit -> exterior finished but no landscaping; edit -> timber framing only, same
   footprint; edit -> concrete foundation slab; edit -> empty cleared plot with survey stakes;
   edit -> the empty plot with glowing cyan blueprint lines tracing the house footprint.
3. Interior beats are new images in the same style preamble ("inside the same house").
4. Order them from blueprint to interior. Check each pair by flicking between them: the
   horizon line and the tree positions must not jump.
5. Upgrade path: generate a first/last-frame clip for each consecutive pair, concatenate
   (`ffmpeg -f concat -safe 0 -i list.txt -c copy story.mp4` after encoding them with the
   same settings), and use pattern A with one beat per stage.

### C. Character gaze sheet

1. Generate the hero pose: `[preamble]. Stylised 3D character, Pixar-like, teen with curly
   brown hair, round glasses, white headphones, orange hoodie, head and shoulders, looking
   straight at the camera, flat solid #ff6a00 background, soft studio light, centred, 1:1.`
2. Generate the 3x3 sheet from it as a reference: `Same character, same lighting, same
   scale and framing, a 3x3 grid of head poses with the eyes and head turned toward: up-left,
   up, up-right, left, straight ahead, right, down-left, down, down-right. Identical
   background.` If the model drifts, generate the eight poses one at a time as edits of the
   hero pose instead.
3. Blink frame: edit the centre pose with eyes closed, nothing else changed.
4. Slice a 3x3 sheet (row-major, files 0-8):
   ```bash
   for r in 0 1 2; do for c in 0 1 2; do
     ffmpeg -y -i sheet.png -vf "crop=iw/3:ih/3:iw/3*$c:ih/3*$r,scale=800:-2" -c:v libwebp -quality 82 "public/buddy/$((r*3+c)).webp"
   done; done
   ```
5. Align: the eyes must sit at the same pixel height in all nine frames or the head will
   "bob" when the gaze changes. Fix in an editor before export if needed.

### D/E. 3D models for miniature worlds and landscapes

- Fastest and most on-style: procedural primitives (boxes, cones, extrusions) with a shared
  clay material. The day-cycle template's valley is 100 % procedural.
- Kits: download CC0 packs, keep the licence file with the assets.
- Any `.glb`: optimise, then generate a typed R3F component:
  ```bash
  npx @gltf-transform/cli optimize in.glb public/models/city.glb --compress meshopt --texture-compress webp
  npx gltfjsx public/models/city.glb --types --output components/motion/CityModel.tsx
  ```
  Repaint every moving or interactive object in the single brand colour after import.

## 4. Turning clips into web assets

`scripts/make-sequence.mjs` wraps every command below and writes `manifest.json`
(frame counts, sizes, KB totals, URL patterns ready for `<ScrollSequence>`). Run with
`--dry-run` to see the exact ffmpeg calls. Needs ffmpeg (`winget install Gyan.FFmpeg`,
`brew install ffmpeg`).

| Output | Default | Why |
|---|---|---|
| Desktop frames | 24 fps, 1600 px wide, WebP q78 | Canvas draws at <= 2x DPR of a ~1440 px viewport; 1600 px is the sweet spot. |
| Mobile frames | 9:16 crop at `--focal-x`, 18 fps, 900 px wide | Fewer, smaller frames; a portrait crop instead of a letterboxed landscape. |
| Posters | First frame of each set | LCP image, no-JS, and reduced-motion fallback. |
| `scrub.mp4` (`--video`) | H.264, CRF 21, keyframe every 6 frames, faststart, no audio | Only for the `<video>` renderer; short GOP keeps backward seeks responsive. |

Trim the clip (`--start`, `--end`) to the part that tells the story. 4-6 seconds of film is
usually enough for 2-3 screens of scroll.

## 5. Budgets (rules of thumb, the script prints the real numbers)

| Asset | Target |
|---|---|
| Desktop frame set | 100-150 frames, 6-12 MB total, ~50-90 KB per frame |
| Mobile frame set | 70-110 frames, 3-5 MB total, ~25-45 KB per frame |
| Poster | <= 150 KB, served with `fetchPriority="high"` |
| Stage stills (B) | 1920 px WebP or AVIF, <= 250 KB each |
| Gaze frames (C) | 800 px WebP, <= 60 KB each |
| GLB world (D) | <= 3 MB after optimisation, < 300 k triangles mobile |

Serve frames from `public/` (or a CDN) with long-lived caching. In Next.js add a
`headers()` rule in `next.config.ts` for `/seq/:path*` with
`Cache-Control: public, max-age=31536000, immutable`, and version the folder name when
frames change.

## 6. Rights and records

Keep `assets/CREDITS.md` (or similar) with, per generated file: provider, model, date,
prompt, seed, input references, and licence/plan terms. Never upload the user's private
reference images to a third-party generator without asking. Never present placeholder
footage as generated or filmed footage.
