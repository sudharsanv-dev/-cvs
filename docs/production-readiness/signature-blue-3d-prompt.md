# Cloud Vantage Solutions — Signature Blue 3D (Antigravity prompt, v6)

How to use:
1. The approved homepage design is `docs/production-readiness/reference/homepage-reference.webp`. Attach it in Antigravity as well.
2. Paste **Phase A** in Antigravity Planning mode. Wait for its plan, approve it, then let it build.
3. When Antigravity finishes, ask Claude Code to verify it (checklist at the end of this file).
4. Paste **Phase B** only after the homepage is verified and approved. Phase B is one page per turn.

The only thing the image cannot show is motion: the whole 3D cloud (with the Cloud Vantage logo and name) turns slowly on its pedestal, one turn every 30 seconds.

## Still needed from the owner

| Item | Why | Until then |
|---|---|---|
| SVG version of the Cloud Vantage logo | Sharp 3D emblem inside the cloud | `public/images/brand/cvs-logo.webp` as a flat textured plane |
| (Optional) Your own licensed Doha skyline photo | Replace the generated one if you prefer a real photo | Antigravity generates a Doha dusk skyline image (required, never a plain gradient) |
| Confirm trust strip numbers (100+, 50+, 3, 99%). The site's current `home.stats` say 20+ years / 30+ implementations / 10+ countries / 5+ offerings | No unverified claims at launch | Shown as designed, marked `CONTENT_PENDING` |
| Confirm credibility row wording (Certified HCM Experts, End-to-End HCM Services, Enterprise-Grade Support, Global Delivery Experience) | Same | Shown as designed, marked `CONTENT_PENDING` |

---

## Phase A — Homepage (paste this)

The approved design is saved in the repo at `docs/production-readiness/reference/homepage-reference.webp`. Attach the same image in Antigravity too.

```text
ROLE
You are a senior creative frontend engineer working in an EXISTING production codebase:
C:\website\own cvs (Next.js 16, React 19, Tailwind CSS v4, framer-motion, gsap, three + @react-three/fiber v9, Playwright tests, English + Arabic with RTL).

TASK
Implement the homepage EXACTLY as the approved design: docs/production-readiness/reference/homepage-reference.webp (also attached). Open that file and study it before planning. Same colours, theme, composition, scale, spacing, typography weights, glass styling, icons, text, and number of items in every row. This is an implementation task, not a redesign. The only thing the static image cannot show is motion: the 3D cloud slowly rotates (see 3D SPEC).

CONTENT (exactly as in the design; every value lives in content/site.ts AND content/site.ar.ts, never hard-coded; reuse existing keys where they exist)
- Header: Cloud Vantage Solutions logo (existing public/images/brand/cvs-logo.webp) left. Nav: Expertise ▾ (-> /services, dropdown: the 6 home.expertise areas), Industries ▾ (-> /industries, dropdown: existing industry pages), Insights (/insights), Careers (/careers), About (/about). Right: search icon, globe + language toggle (EN/AR), clock + timezone (existing India/Qatar switching, shows "Qatar (GMT+3)"), "Contact Us ↗" pill -> /contact. Expertise has the active blue underline glow on /services pages.
- /case-studies is not in the main nav: keep the route and link it from the footer and from the Insights page. Do not delete it.
- Eyebrow (with a short leading line): "ORACLE FUSION HCM CLOUD PARTNER"
- H1 (4 lines on desktop): "Accelerating Enterprise Value with Oracle Fusion HCM Cloud" — "Accelerating Enterprise Value with" in white, "Oracle Fusion HCM Cloud" in the bright blue gradient.
- Body: "Strategy, implementation and managed services to modernize your workforce, enhance employee experience and drive measurable business value."
- One CTA only: "Explore Our Expertise ↗" -> /services. No second button.
- Cards (4), each linking to its existing service page:
  1. Core HR & Global Workforce — "Build a unified, cloud-based HR foundation." -> /services/core-hr — icon: people; miniature: stacked glass panels with a people symbol.
  2. Talent & Recruiting (ORC) — "Attract, hire and retain the right talent." -> /services/talent — icon: calendar; miniature: cluster of glass cubes.
  3. Payroll & Compensation — "Manage pay, rewards and total compensation." -> /services/payroll — icon: coin stack; miniature: glass coin stacks on a glowing disc.
  4. HDL & BI Reporting — "Turn HCM data into actionable workforce insights." -> /services/integrations — icon: bar chart; miniature: rising glass bars with an arrow on a disc.
  (Verify these slugs exist in the services data and routes before using them.)
- Trust strip: "Trusted Oracle Fusion HCM Partner for Global Enterprises" | 100+ Projects Delivered | 50+ Enterprise Clients | 3 Countries | 99% Client Satisfaction. Store as a new key home.trustStrip with the comment [CONTENT_PENDING: owner to verify these numbers before launch — existing home.stats say 20+ years / 30+ implementations / 10+ countries / 5+ cloud offerings]. Do not delete home.stats.
- Credibility row: "Oracle Partner" (bold text, no Oracle logo) | Certified HCM Experts | End-to-End HCM Services | Enterprise-Grade Support | Global Delivery Experience. Thin vertical dividers between items. Mark [CONTENT_PENDING: owner to confirm wording].

READ FIRST, BEFORE ANY CODE
1. AGENTS.md. This Next.js version has breaking changes. Read the relevant guide in node_modules/next/dist/docs/ before writing Next.js code.
2. docs/production-readiness/reference/homepage-reference.webp
3. app/page.tsx, app/layout.tsx, app/globals.css, components/site-header.tsx, components/nav-links.tsx, components/mobile-menu.tsx, components/language-toggle.tsx, components/live-clock.tsx, components/site-footer.tsx, components/home/**, components/home/hero3d/**, content/site.ts, content/site.ar.ts, lib/i18n*.ts.
4. tests/e2e/*.spec.ts so you know what must keep passing.

THEN PRODUCE A PLAN AND STOP FOR APPROVAL. The plan must list:
- Which existing components you will reuse, refactor or retire (hero3d/OracleCloudCube3D, OrbitalEnergyRings, HeroWebGLCanvas, Hero3DStage, FloatingModuleNodes, HeroOfficeEnvironment). Do not build a second hero next to the old one; remove what the new hero replaces.
- Every file you will create or change.
- Missing assets (skyline image, SVG logo) and CONTENT_PENDING items.

HARD RULES
- The working tree has uncommitted work. Never run git reset, git checkout --, git stash, git clean or anything that discards changes. Do not push. Do not commit unless told to.
- No new dependencies without asking. No lucide-react (use inline SVG line icons like components/home/expertise-icon.tsx). No new fonts (Inter and IBM Plex Arabic are self-hosted in app/fonts). No @react-three/drei unless you justify it in the plan.
- Arabic (RTL) must work: layout mirrors (text column right, 3D left), the 3D canvas stays dir="ltr", arrows flip. Use logical CSS properties (ps/pe/start/end). The brand name inside the cloud stays in English.
- Preserve: chatbot/assistant, search, language toggle, India/Qatar clock switching, contact form, careers apply flow, admin, sitemap, SEO metadata. Do not change any API route.
- Do not use the reference image (or any crop of it) on the page. No text or buttons baked into images.
- Skyline (REQUIRED, never remove or replace with a plain gradient): the hero must show a Doha dusk skyline with reflective water, as in the design — West Bay towers, the twin curved "Katara-style" sail towers left of centre, warm city lights, purple-blue dusk sky. If the owner has not supplied a photo in public/images/hero/, GENERATE one with your image-generation tool: wide 21:9, no text, no logos, no people, no cloud sculpture, skyline across the lower-middle, calm empty sky on the right for the 3D cloud. Save as public/images/hero/doha-skyline.webp (2560px wide source, served via next/image) and keep the delivered file <= 200 KB (budgets.spec.ts checks the largest image on /). Never crop the reference image.

DESIGN TOKENS (app/globals.css, Tailwind v4 @theme; reuse existing token names instead of duplicating)
  --color-bg: #081321 (mandatory page background). The home page and the about, careers, case-studies and insights signature pages use the deeper --navy #021426, as live; owner-approved 2026-11-30 (audit R-33, no repaint)
  --color-surface: #0F1C2E
  --color-glass: rgb(255 255 255 / 0.06)
  --color-glass-border: rgb(86 170 255 / 0.35)
  --color-accent: #008BFF
  --color-accent-bright: #38A8FF
  --color-text: #EAF2FF
  --color-text-muted: rgb(234 242 255 / 0.78)
  Radius: cards 20px, pills fully rounded. Glass: backdrop-blur 16–20px, 1px border, inner top highlight, restrained outer glow; blue light streak along the bottom edge of cards and bands as in the design.
  Type: Inter. H1 clamp(2.5rem, 5vw, 4.5rem), weight 700, tracking -0.02em, line-height 1.05. Body 1.0625–1.125rem, muted, max 40ch. Card titles 1.25rem weight 600, 2 lines.

SECTIONS (match the design top to bottom; add nothing else)
1. Header: transparent over the hero, dark glass with blur and a hairline bottom border after 24px of scroll; dropdowns are glass panels, keyboard accessible. Mobile: existing mobile menu restyled.
2. Hero (~100svh minus header on desktop): left text column; background skyline layer (next/image, priority, AVIF/WebP, blur placeholder) + navy gradient overlay on the text side + reflective water band with subtle shimmer; right: the 3D cloud on its multi-ring glowing pedestal, overlapping the skyline as in the design.
3. Service cards: 4 glass cards in one row. Miniatures are CSS/SVG or small pre-rendered transparent images (WebP), NOT extra WebGL canvases.
4. Trust strip: one wide glass band, title left, vertical divider, 4 stats with line icons (rocket, people, globe, check badge) and thin dividers.
5. Credibility row: icon + text items, evenly spaced, thin dividers, no boxes.

3D SPEC (one WebGL canvas only, for the hero)
- Cloud: large stylised glass cloud from merged spheres/capsules (or metaball mesh, or a Blender GLB, Draco, < 600 KB). Polished chrome rim, frosted deep-blue glass body with faint inner grid lines and a flowing light wave along the bottom, as in the design.
- Inside the cloud (front face, centred): the Cloud Vantage cloud emblem (glowing blue outline, from the logo — extruded from an SVG if the owner provides one, else an alpha-textured plane from cvs-logo.webp) with "Cloud Vantage / Solutions" in two lines beneath it (white, Inter 700, soft blue glow, CanvasTexture at 2x resolution or extruded text). Left: glowing bar chart (instanced boxes). Right: dotted world map (points). Same layout as the design.
- Pedestal: multi-ring glowing disc with warm/blue reflections. The pedestal does NOT rotate.

- CLOUD ROTATION (the key motion):
  - The whole cloud (glass body, chrome rim, emblem, name, chart, map) rotates slowly on the pedestal around its vertical (Y) axis like a turntable: one full 360° turn every 30 seconds, linear constant speed, no easing, no wobble, never speeding up.
  - The cloud has a BACK face that mirrors the front layout: the emblem and "Cloud Vantage Solutions" also appear on the back, NOT mirrored (separate back plane or flipped UVs), so the name is always readable except when edge-on. Chart and map may appear on both faces too.
  - The first frame (and the poster) shows the cloud front-facing exactly as in the design.
  - Hover on the cloud: rotation eases to a stop facing front within ~1.5 s; on leave it resumes. Optional, but if implemented, keyboard users are not affected.
  - Orbital light trails (2–3 thin rings with glowing heads, additive blending) are independent of the cloud: they orbit at a different tilt, one turn every 40 s.
  - Whole cloud also floats ±6px over ~6 s; slow emissive pulse; pointer parallax max 4–6° with damping, applied to the camera, not added to the rotation speed.
  - Accessibility: canvas wrapper has aria-label "Cloud Vantage Solutions"; the canvas is aria-hidden.
  - prefers-reduced-motion and the static fallback: no rotation, cloud front-facing as in the design.
- Materials: MeshPhysicalMaterial, cheap settings first (metalness/roughness + clearcoat + env map). Transmission only on desktop and only if it holds 60 fps; otherwise fake glass with fresnel + opacity.
- Lighting: one small procedural/baked env map (no HDR > 1 MB), one key light, blue rim light.
- Performance: dpr clamped to [1, 1.75]; pause rendering when the hero is out of view (IntersectionObserver) or the tab is hidden; under 100 draw calls; dynamic import with ssr:false.
- Fallback: a pre-rendered still of the front-facing cloud (WebP/AVIF), shown first as the poster and kept when WebGL is unavailable, on prefers-reduced-motion, on Save-Data, or on low-end devices (hardwareConcurrency <= 4 or deviceMemory <= 4). The still is the LCP element, not the canvas.

MOTION (non-3D)
- Scroll reveals: fade + 16px rise, 0.5–0.7 s, ease-out, 60–80 ms stagger for cards and stats, once. Content visible without JavaScript (no opacity:0 in SSR HTML waiting on JS).
- Cards: hover AND focus-visible lift 4px, border glow brightens, miniature shifts slightly, arrow moves 3px.
- Primary CTA: blue gradient, glow on hover, scale 1.02, pressed 0.98, visible 2px focus ring.
- prefers-reduced-motion: no float, parallax, rotation, orbit or reveals; everything in its final state.

RESPONSIVE
- Desktop >= 1280: two columns as in the design.
- Tablet 768–1279: compressed two columns, or stacked with the 3D first at ~60% width; cards 2x2.
- Mobile < 768: text first, then the cloud (max 360px tall, still rotating), cards stacked, stats 2x2, credibility row wraps. No horizontal scroll at 360px.

ACCEPTANCE (measure and report real numbers; do not claim untested results)
- npm run typecheck, npm run build and npx playwright test all pass (including i18n, motion, budgets specs).
- Lighthouse mobile on the production build (npm run build && npm run start): Performance >= 85, Accessibility >= 95, CLS < 0.05, LCP < 2.5 s.
- axe: zero serious/critical violations on the English and Arabic homepages.
- Screenshots at 1440x900, 1024x768, 768x1024, 390x844 in English and Arabic, saved to docs/production-readiness/screenshots/homepage/. Plus cloud close-ups at 0°, 90° and 180° rotation (to prove the back is not mirrored).
- Write the report to docs/production-readiness/homepage-report.md: changed files, component tree, animation structure, tokens added, deviations from the design and why, CONTENT_PENDING items, missing assets, measured numbers. Claude Code will verify the work against this report and the design.

STOP after the report. Do not start internal pages.
```

---

## Phase B — Internal pages (paste only after homepage approval)

```text
The homepage in C:\website\own cvs is approved and locked. Do not change it.
Extend its design system (tokens, header, footer, buttons, glass surfaces, motion) to the internal pages, ONE PAGE PER TURN, in this order:
/services (Expertise), /industries, /insights, /about, /careers, /contact, then /case-studies (not in the main nav; linked from the footer and Insights).
Then the detail templates: /services/[slug], /industries/[slug], /case-studies/[slug], /insights/[slug].
Legal pages (/privacy, /terms, /accessibility) and not-found only get the theme, no 3D.

Same HARD RULES as Phase A (no destructive git, no new deps without asking, all text in both content files, RTL works, preserve every feature, no invented claims). Re-read AGENTS.md before Next.js changes.

For each page:
1. Read the page and its components first. List the content it has today. Nothing may be removed; duplicates may be merged.
2. Propose the layout (sections, max 5–6) and the 3D concept, then build.
3. Each page gets a smaller, lighter 3D hero than the homepage: max one canvas, half the homepage's budget, same fallback/pause/reduced-motion rules. Reuse one shared <SceneCanvas> wrapper and one shared material/lighting module — do not copy the homepage scene per page.
4. Report: screenshots (1440 and 390, EN + AR), Lighthouse mobile numbers, playwright result, changed files. Then STOP and wait for approval before the next page.

Page briefs:
- Services (Expertise): portfolio. Hero with modular cloud blocks / connected service nodes; segmented tabs per service area; capabilities; outcomes; delivery approach; one CTA.
- Industries: specialisation. Hero with a sector data mesh; large editorial tiles for the real industry list in content; use cases; one CTA. A featured case study only if a verified one exists.
- Case studies: only existing, verified entries. Clean grid, filter if data supports it. 3D: none or a very subtle background.
- Insights: editorial magazine layout; featured article; latest list; category filters from real data; newsletter only if a working endpoint exists. 3D: light data wave.
- About: story, mission/vision/values combined, leadership (existing leader data and photos), why Cloud Vantage, CTA. 3D: abstract brand sculpture.
- Careers: hero, life at Cloud Vantage, benefits (only real ones), real openings from content, hiring process, existing apply dialog. 3D: connected growth visual.
- Contact: minimal hero, contact options and offices from content (real addresses only), existing inquiry form (must still submit and pass contact.spec.ts), timezone info. 3D: subtle connection visual, no cloud sculpture.
```


---

## Verification checklist (Claude Code runs this after Antigravity finishes)

1. Read `docs/production-readiness/homepage-report.md` and `git diff`; check no feature was removed and no API route changed.
2. `npm run typecheck`, `npm run build`, `npx playwright test`.
3. Run the production build and open it in the browser: compare against `reference/homepage-reference.webp` at 1440, 1024, 768 and 390 px, English and Arabic.
4. Watch the cloud: one turn about every 30 s at constant speed, name readable on the back, pedestal still, pauses offscreen, static with reduced motion, fallback still when WebGL is off.
5. Check every link (nav, dropdowns, CTA, 4 cards, Contact Us), language toggle, timezone clock, search, chatbot, contact form.
6. Lighthouse mobile and axe on / and the Arabic homepage; compare with the report's numbers.
7. Confirm all new text is in both `content/site.ts` and `content/site.ar.ts`, and the CONTENT_PENDING comments are present.
8. Report pass/fail per item with screenshots, and list fixes needed.

---

## What changed from the original prompt

- Follows the final approved mockup exactly: Oracle Fusion HCM content, 4 HCM service cards, one primary CTA plus one secondary CTA (as live; owner-approved 2026-11-30, audit R-33), Cloud Vantage logo and name inside the cloud.
- Adds the motion the image can't show: the whole cloud turns slowly (30 s per turn), readable from both sides, front-facing in the first frame and the fallback.
- Names the real stack (Next.js 16 with breaking changes, Tailwind v4, R3F v9, no lucide, no drei) and the existing `hero3d` components, so the agent refactors instead of adding a second hero and new packages.
- Adds Arabic/RTL requirements, measurable acceptance numbers, plan-and-stop, one page per turn in Phase B, and protection for uncommitted work.
- Unverified numbers and claims stay as `CONTENT_PENDING` content keys so they are easy to change before launch.
