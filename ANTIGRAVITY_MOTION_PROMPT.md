# Antigravity Prompt: Stage 10, Cinematic Motion ("A Day of Delivery")

Copy everything inside the box and paste it into Antigravity. Written 2026-11-20 by Claude at the owner's request:
"use maximum animation in every section, with GSAP and Motion, scroll and load animation; a background video plays first, then
scroll animation, and as time changes the background shows sunrise and sunset."

The **three owner decisions** at the top of the prompt (D-M2 plan §8.4 overrides, D-M3 bundle budget, D-M4 video asset,
alongside D-M1 libraries) were reviewed and confirmed by the owner on 2026-11-20.

---

```text
You are collaborating with another AI (Claude) on this project. You have direct access to the project folder:
C:\website\own cvs

This prompt is a complete stage brief: Stage 10, "Cinematic motion: A Day of Delivery".
Read all of it before writing code. Then tell me your plan before you start.

════════════════════════════════════════════════════════════════════════
0. READ FIRST (in this order)
════════════════════════════════════════════════════════════════════════
1. AGENTS.md: this Next.js version differs from your training data. Read the relevant guide in
   node_modules/next/dist/docs/ before using any Next API (next/image now uses `preload`, not the
   deprecated `priority`; next/dynamic with { ssr:false } only inside Client Components; app/template.tsx).
2. AI_HANDOFF.md: ground rules (top) and Entries 22–23 (the v3 redesign you are animating).
3. app/globals.css: v3 tokens (canvas, raised, chrome, ink, ink-2, ink-3, action, link, accent-line,
   hairline), components (.glass, .squircle, .type-hero, .type-statement, .haze-top, .haze-center,
   .photo-grade), and the global prefers-reduced-motion rule.
4. content/site.ts: ALL copy. app/page.tsx (Home), components/page-intro.tsx,
   components/collection/*.tsx, components/leader-grid.tsx, components/site-header.tsx,
   components/mobile-menu.tsx, app/about|careers|contact|services|insights pages.
5. proxy.ts (nonce CSP), tests/e2e/*.spec.ts, playwright.config.ts, LAUNCH_CHECKLIST.md.
6. Reference only (ideas and timing tables, do not copy blindly):
   .claude/skills/ui-craft/references/motion.md (GSAP/Motion/Lenis recipes, reduced-motion patterns)
   .claude/skills/cinematic-motion-sites/references/three-worlds.md and templates/day-cycle.tsx
   (the time-of-day keyframe idea; we implement it in 2D, NOT three.js).

════════════════════════════════════════════════════════════════════════
1. OWNER DECISIONS FOR THIS STAGE (they override Build Plan §8.4 where they conflict)
════════════════════════════════════════════════════════════════════════
D-M1  Maximum motion is approved on every page. Libraries approved: gsap (with ScrollTrigger, SplitText,
      DrawSVGPlugin, MotionPathPlugin, all free in the gsap package), @gsap/react, motion (motion/react),
      lenis. No three.js / WebGL (bundle and battery). No CDN scripts (CSP): npm imports only.
D-M2  Overrides of plan §8.4: an autoplaying, muted, looping hero background VIDEO is allowed; scroll PINNING
      is allowed on Home on desktop (≥1024px) only; hover spotlight/tilt and a magnetic primary CTA are
      allowed (pointer: fine only). Still banned: scroll hijacking (changing scroll speed or direction),
      locking scroll, motion that hides or delays a form error, receipt or 429 message.
D-M3  Bundle budget: Home will exceed the 170 KB first-load JS hard cap. Raise the cap for "/" ONLY to
      240 KB compressed in tests/e2e/budgets.spec.ts (comment: "D-M3, owner, 2026-11-20"). Every other route
      keeps 170 KB: load GSAP only where a page needs it, and lazy-load Home-only modules
      (sky stage, marquee, pinned stack) with next/dynamic from a Client Component. If "/" measures more
      than 240 KB, STOP and report the numbers instead of raising the cap again.
D-M4  Video asset: the owner supplies the hero video (spec and generation prompt in §8). Until the files
      exist in public/media/hero/, ship the poster-only fallback (the graded /images/architecture.webp)
      behind a single flag in content/site.ts (`motion.heroVideo.enabled: false`). Never fake a video.

════════════════════════════════════════════════════════════════════════
2. THE EXPERIENCE (what the visitor feels)
════════════════════════════════════════════════════════════════════════
"A Day of Delivery". Home opens on a looping pre-dawn video of a modern business district. As the visitor
scrolls, the video dissolves into a living SKY behind the whole page, and time moves with scroll: sunrise
over the expertise section, bright royal midday at "Why Cloud Vantage", golden hour over industries, sunset
behind the leadership, dusk at the commitment quote, and a starry night with lit windows at the contact
call-to-action. A small glass clock shows the time ("06:30 · Sunrise"). Every section has its own entrance
choreography, and every interactive element has tactile micro-interactions. Content stays readable at
every moment: glass panels and a scrim guarantee AA contrast whatever the sky is doing.

Time map (Home). The sky is a function of scroll position:
| Section (Home)           | Clock  | Phase        |
| Hero (video)             | 05:30  | Blue hour    |
| Hero bottom / stats      | 06:30  | Sunrise      |
| Our Oracle Cloud expertise | 09:00 | Morning     |
| Why Cloud Vantage (pinned) | 12:00 | Midday      |
| Latest insights          | 15:00  | Afternoon    |
| Empowering global industries | 17:30 | Golden hour |
| Our leadership           | 18:30  | Sunset       |
| Commitment quote         | 19:30  | Dusk         |
| Contact CTA + footer     | 21:00  | Night        |
Anchor each phase to the TOP of its section (measure offsets on ScrollTrigger refresh), not to fixed
percentages, so editing content never desynchronises the sky.

════════════════════════════════════════════════════════════════════════
3. ARCHITECTURE (files to create, keep Server Components by default)
════════════════════════════════════════════════════════════════════════
components/motion/
  gsap.ts                 Registers ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin once
                          (client-only module). Exports gsap + helpers. ScrollTrigger.config({ ignoreMobileResize: true }).
  motion-tokens.ts        Durations and eases (see §4). The ONLY place timing numbers live.
  motion-preferences.tsx  Client context: { reduced, paused, tier } where reduced = prefers-reduced-motion,
                          paused = user's global "Pause motion" toggle (localStorage, try/catch), tier =
                          "full" | "lite" (quality governor, §10). Wraps Motion's <MotionConfig reducedMotion="user">.
  smooth-scroll.tsx       Lenis (root) synced to the GSAP ticker (ui-craft motion.md §4 recipe). HOME ONLY.
                          Off when reduced or paused. data-lenis-prevent on the mobile menu panel.
  hero-video.tsx          §6.1
  sky-stage.tsx           §6.2 (fixed background layer, Home only, lazy-loaded)
  sky-hud.tsx             §6.3 (clock + global pause toggle)
  reveal.tsx              Generic scroll reveal driven by data attributes (ScrollTrigger.batch).
  split-heading.tsx       SplitText heading reveal (scroll-triggered), keeps aria (SplitText aria:"auto").
  count-up.tsx            Stats counter.
  marquee.tsx             Infinite chip rows (GSAP "seamless horizontalLoop" helper from the GSAP docs).
  pinned-stack.tsx        Pinned stacked cards for "Why Cloud Vantage".
  magnetic.tsx            Motion magnetic wrapper for the primary CTA (pointer: fine only).
  tilt-card.tsx           Motion hover tilt + spotlight for cards (pointer: fine only).
  header-motion.tsx       Client shell for hide-on-scroll-down / show-on-scroll-up header.
app/template.tsx          Page enter fade (opacity only, 200 ms, Motion). Never animate the header/footer.
Pass content from Server Components as props. Do not move whole pages to "use client".
Add every new visible label (pause/play, phase names like "Sunrise", "Golden hour") to content/site.ts
under `motion`. No sentences in components.

════════════════════════════════════════════════════════════════════════
4. MOTION TOKENS (motion-tokens.ts, also mirrored as CSS vars in globals.css)
════════════════════════════════════════════════════════════════════════
dur:  micro 0.12 · quick 0.2 · base 0.36 · enter 0.6 · hero 0.9 · count 1.4 (seconds)
ease: out "expo.out" / cubic-bezier(0.16,1,0.3,1) · inOut "power2.inOut" · soft "power3.out" ·
      press cubic-bezier(0.2,0.8,0.2,1) (plan §8.4 ease-out) · spring (Motion) { type:"spring", visualDuration:0.45, bounce:0.2 }
stagger: words 0.04 · lines 0.08 · cards 0.08 · chips 0.03
distance: reveal y 40px max (desktop), 24px (mobile); parallax ≤ 60px; tilt ≤ 6°; magnetic ≤ 8px.
Scrub smoothing: scrub: 0.8 for sky and scenes, scrub: true for text colour wipes.

════════════════════════════════════════════════════════════════════════
5. GLOBAL BEHAVIOUR
════════════════════════════════════════════════════════════════════════
- useGSAP everywhere (scope ref; gsap.matchMedia for breakpoints + reduced motion; revert on unmount).
- Below-the-fold reveals may set hidden "from" states ONLY inside useGSAP, so if JS fails the content stays
  visible. Above-the-fold (hero) entrance uses CSS @keyframes (works before hydration, no flash, no JS).
- Animate transform and opacity (and clip-path for reveals) only. No width/height/top/left. will-change
  only during a tween (GSAP handles it; don't hard-code it).
- Refresh ScrollTrigger after fonts load (document.fonts.ready) and after the hero video metadata loads.
- All loops (video, clouds, star twinkle, marquee) obey `paused` and `reduced` and stop when the tab is
  hidden (visibilitychange) or the element is off-screen (IntersectionObserver).
- Reduced motion (prefers-reduced-motion OR the user's Pause toggle):
  no video playback (poster only), no Lenis, no pinning, no parallax, no marquee movement, no count-up
  (show final numbers), sky = one static "dusk" frame, reveals = instant (opacity only, ≤ 150 ms),
  hover tilt/magnetic off. Changing the OS setting mid-session must apply immediately (matchMedia listener).

════════════════════════════════════════════════════════════════════════
6. HOME BACKGROUND: VIDEO, THEN THE SKY
════════════════════════════════════════════════════════════════════════
6.1 Hero video (hero-video.tsx)
- Layout: the hero becomes a full-bleed rounded media panel (inset 12px, rounded-feature, .squircle,
  min-h 92svh) with the video filling it, the centred hero copy (eyebrow, h1, lead, CTAs from
  content/site.ts `home.hero`) on top, and the stats glass strip (`home.stats`) anchored to its bottom edge.
  The current hero photo panel is replaced by this.
- Markup: <video muted loop playsInline autoPlay preload="metadata" aria-hidden="true" disablePictureInPicture>
  with <source type='video/webm; codecs="av01.0.08M.08"'> (exact codec string, so browsers without AV1 skip
  it) then <source type="video/mp4">, plus a mobile 9:16 pair
  selected with a media query (or by JS before src is set). The poster is a next/image (`preload`) BEHIND the
  video, so the LCP element is the poster image, not the video. The video fades in (opacity 0→1, 0.6 s) on
  the "playing" event.
- Play only when: not reduced, not paused, not Save-Data (navigator.connection?.saveData), tab visible and
  hero on screen. Pause otherwise. Never play audio.
- WCAG 2.2.2: a visible glass Pause/Play button (44×44, bottom-right of the hero, aria-pressed, labels from
  content) controls the video AND is wired to the global `paused` preference.
- Scroll exit (GSAP, scrub): while the hero scrolls out, video opacity 1→0, scale 1→1.08, hero copy y 0→-60px
  and opacity 1→0.2, stats strip y 0→-24px. By the time the hero bottom leaves the viewport, the sky
  (sunrise frame) is fully visible behind the next section. The video's last tones must match the sky's
  blue-hour/sunrise colours (see §8 for the video brief).

6.2 Sky stage (sky-stage.tsx: fixed, behind all Home content, aria-hidden, pointer-events:none, z below content)
Layers, back to front:
  a) 9 gradient layers, one per phase (blue hour → night). Each is a full-viewport div whose gradient is a
     CSS class in globals.css (.sky-blue-hour, .sky-sunrise, … .sky-night) defined in OKLCH. GSAP crossfades
     their OPACITY (autoAlpha) along the master timeline, so no colour parsing in JS and no hex in components.
     Suggested stops (top → mid → horizon), keep sky-top L ≤ 0.34 so white text stays AA on glass:
       blue-hour  oklch(0.16 0.05 264) → oklch(0.22 0.07 268) → oklch(0.32 0.08 285)
       sunrise    oklch(0.20 0.06 264) → oklch(0.34 0.09 300) → oklch(0.62 0.14 45)
       morning    oklch(0.26 0.09 258) → oklch(0.36 0.10 250) → oklch(0.54 0.08 230)
       midday     oklch(0.30 0.11 258) → oklch(0.40 0.11 250) → oklch(0.58 0.08 235)
       afternoon  oklch(0.27 0.10 260) → oklch(0.37 0.10 255) → oklch(0.55 0.10 75)
       golden     oklch(0.23 0.08 270) → oklch(0.37 0.10 330) → oklch(0.66 0.15 60)
       sunset     oklch(0.19 0.07 275) → oklch(0.33 0.12 350) → oklch(0.58 0.17 35)
       dusk       oklch(0.14 0.05 270) → oklch(0.22 0.07 290) → oklch(0.32 0.09 320)
       night      oklch(0.10 0.02 264) → oklch(0.13 0.03 264) → oklch(0.18 0.04 264)
  b) Sun: a disc with a soft radial glow (CSS classes, OKLCH), moving on an arc from left horizon (06:30) to
     zenith (12:00) to right horizon (18:30) with MotionPathPlugin (or computed x/y), scaling slightly larger
     and warmer near the horizon (crossfade a warm glow layer). Hidden below the skyline after 18:40.
  c) Moon: rises from the right after 19:00, small halo; hidden before.
  d) Stars: one inline SVG with ~140 small circles (deterministic positions, seeded), group opacity 0 by day →
     1 at night; optional twinkle on 15% of stars (CSS animation, obeys paused/reduced).
  e) Clouds: 2–3 soft SVG cloud shapes, slow horizontal drift (CSS, 60–90 s loops, obey paused) plus a small
     scroll parallax; they tint warm at golden hour/sunset (crossfaded overlay, not colour tweening).
  f) Skyline: one inline SVG silhouette of modern office towers across the bottom (generic; no real
     landmarks or logos), 18–28 vh tall, in canvas colour. Windows are small rects whose group opacity rises
     from 0 (17:30) to 1 (21:00), with a few staggered "lights on" groups for life.
  g) Readability scrim: a constant layer oklch(0.105 0.018 264 / 0.35) above the sky (a CSS class), plus the
     existing .glass panels. Measure: every text/background pair must pass AA at EVERY phase (§11 tests).
Master timeline: one ScrollTrigger on Home <main> (start "top top", end "bottom bottom", scrub 0.8) driving a
paused GSAP timeline whose labels sit at each section's measured start (recompute on refresh). Mobile: same
logic, fewer stars (60), no clouds parallax, skyline 14 vh.
Performance: only opacity/transform tweens. Glass panels over a moving background re-blur every frame, so on
Home use a lighter blur (12px) and switch to `.glass-lite` (no backdrop-filter, slightly more opaque fill,
defined in globals.css) when tier = "lite".

6.3 Sky HUD (sky-hud.tsx)
A small fixed glass pill, bottom-left (above the safe area), shown after the hero: "06:30 · Sunrise" updating
with scroll (textContent, at most once per frame; the clock interpolates minutes between phases), and the
global Pause/Play motion toggle (aria-pressed, 44×44). The time text is decorative: aria-hidden="true".
Hidden in reduced motion (keep the toggle visible so users can turn motion back on if they paused it).

════════════════════════════════════════════════════════════════════════
7. SECTION CHOREOGRAPHY
════════════════════════════════════════════════════════════════════════
HEADER (all pages)
- header-motion: hide on scroll down after 120px (y -110%, 0.25 s), show on any scroll up; the glass becomes
  more opaque after 24px of scroll (crossfade a solid layer). Never hide while focus is inside the header or
  the mobile menu is open.
- Desktop nav: active-page pill indicator that slides between links (Motion layoutId) on hover/focus, resting
  on the current page.
- Mobile menu: AnimatePresence. The panel scales 0.96→1 + opacity, items stagger 0.04 s; close reverses at 0.7×
  duration. Keep Escape/focus-return behaviour and the e2e expectations.

HOME HERO (load, CSS keyframes, starts on first paint; total ≤ 1.4 s)
- 0.00 s poster visible; video fades in on "playing".
- 0.10 s eyebrow chip: y 12→0, opacity, blur 4px→0 (0.5 s).
- 0.20 s h1: words pre-split on the SERVER (map words to <span class="word" style="--i:n">, keep the h1 text
  intact for screen readers), each word rises in a mask (translateY 105%→0, 0.9 s expo.out, 0.04 s stagger).
- 0.55 s lead: opacity + y 16→0. 0.70 s CTAs: scale 0.94→1 + opacity, 0.06 s stagger.
- 0.85 s stats strip: y 24→0 + opacity; count-up starts when visible (count-up.tsx: 0 → value over 1.4 s,
  power2.out, tabular-nums, keep the "+" fixed; the final value is in the HTML for no-JS and screen readers;
  animate a separate aria-hidden span).
- Primary CTA: magnetic (≤ 8px) + press (scale 0.97, 0.12 s). Secondary: glass brightens on hover.

OUR ORACLE CLOUD EXPERTISE (09:00)
- Heading: SplitText lines with mask, rise on enter (start "top 80%"). Intro: fade-up.
- 6 cards: ScrollTrigger.batch, y 40→0, opacity, rotateX 8°→0 (transformPerspective 900), 0.08 s stagger.
- Card icons: DrawSVG 0%→100% (0.9 s) right after each card lands; bullets stagger 0.03 s.
- Hover (pointer: fine): tilt-card (≤ 6°, spring) + spotlight (radial glow following the pointer via CSS
  vars --mx/--my, set in rAF) + border brightens. Keyboard focus gets the same raised state, no tilt.

WHY CLOUD VANTAGE (12:00, the pinned scene)
- Desktop ≥1024px, motion on: pin the section for ~2.2 viewport heights. The three pillar cards start stacked
  (offset y and scale 0.92/0.96/1) and advance one by one: the front card slides up and back while the next
  rises (scrub 0.8). A progress rail (3 dots) shows the active pillar. The sky passes through midday during
  the pin.
- Below 1024px or reduced motion: no pin; cards reveal in normal flow (batch fade-up).
- Checkmarks inside each pillar draw in (DrawSVG) when that card becomes active.

LATEST INSIGHTS (15:00)
- Cards reveal with clip-path inset(100% 0 0 0 round 30px) → inset(0 round 30px) + y 24→0, stagger 0.1 s.
- Dates fade in 0.1 s after each card; title underline grows on hover.

EMPOWERING GLOBAL INDUSTRIES (17:30)
- marquee.tsx: two rows of the 10 industry chips moving in opposite directions (GSAP horizontalLoop), speed
  nudged by scroll velocity (ScrollTrigger.getVelocity, eased back to base). Pause on hover/focus-within and
  with the global toggle (WCAG 2.2.2). Duplicated clones are aria-hidden; the real list stays a semantic <ul>.
- Reduced motion: the current static wrapped chip layout.

OUR LEADERSHIP (18:30, sunset behind)
- Portraits: clip-path circle(0% at 50% 50%) → circle(50%) + slight scale 1.1→1, stagger 0.08 s; names and
  roles fade up after. Hover (pointer: fine): the card tilts ≤ 4°, the portrait ring glows (accent-line).
  Never alter the portrait images themselves.

COMMITMENT QUOTE (19:30, dusk)
- SplitText words; scrub each word from text-ink-3 to text-ink as the quote crosses the viewport
  (start "top 75%", end "bottom 45%"). Under reduced motion it is simply text-ink.

CONTACT CTA + FOOTER (21:00, night)
- Heading: SplitText chars rise with 0.015 s stagger. Primary button: magnetic + soft breathing glow ONLY
  while in view and not paused (opacity pulse on a pseudo-element, 3 s, stops after 3 cycles).
- Footer: fades up (y 24→0) when it enters.

INNER PAGES (About, Services, Service detail, Industries, Case studies, Insights, Careers, Contact, legal)
- No sky stage, no Lenis, no video (keep them light and under 170 KB).
- PageIntro: same CSS hero entrance as Home (eyebrow → words → lead), shorter (≤ 1 s).
- Collection cards: batch reveal + tilt/spotlight hover. Service detail: the capabilities list staggers in,
  the highlight chip pops (scale 0.9→1), and the "Other services" list slides in from x 24.
- About: story panel reveal; mission quote word scrub (as Home quote); values cards stagger; leadership as Home.
- Careers: openings rows stagger in; "Apply now" glass button hover.
- Contact: form fields fade up in sequence on load (0.05 s stagger) after the PageIntro. The receipt checkmark
  draws (DrawSVG 0.4 s). NEVER delay the status text, errors, focus moves or the 429 fallback; animations
  run alongside them. The e2e contact tests must still pass unchanged.
- app/template.tsx: page content fades in (opacity 0→1, 0.2 s). No slides, no route-blocking transitions.

════════════════════════════════════════════════════════════════════════
8. HERO VIDEO BRIEF (for the owner; Antigravity does not generate media)
════════════════════════════════════════════════════════════════════════
Generation prompt (image-to-video or text-to-video, e.g. Veo / Kling / Runway; owner's account and credits):
"Seamless 10-second loop. Slow, steady forward aerial glide over a modern district of glass office towers at
blue hour just before sunrise. Deep royal-blue sky, soft violet near the top, the first faint amber glow on
the horizon. Warm office lights twinkle in the towers, thin mist between buildings, gentle reflections on
glass. Calm, premium, cinematic, shallow haze, no lens flares. Composition: towers in the lower 40% and the
right two-thirds; quiet sky in the upper-centre for a headline. No people, no text, no logos, no signage,
no recognisable real landmarks. 16:9, 24 fps, continuous single shot, no cuts."
Also request a 9:16 version with the same look (towers in the lower third).
Encode (ffmpeg), audio stripped, faststart, ≤ 2.5 MB desktop / ≤ 1.2 MB mobile:
  ffmpeg -i hero.mp4 -an -vf "scale=1920:-2" -c:v libsvtav1 -crf 38 -preset 6 -g 48 public/media/hero/hero-1080.webm
  ffmpeg -i hero.mp4 -an -vf "scale=1920:-2" -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -movflags +faststart public/media/hero/hero-1080.mp4
  ffmpeg -i hero-mobile.mp4 -an -vf "scale=720:-2" -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -movflags +faststart public/media/hero/hero-mobile.mp4
  ffmpeg -i hero.mp4 -frames:v 1 -vf "scale=1920:-2" -c:v libwebp -quality 80 public/media/hero/hero-poster.webp
Record provider, model, prompt, seed and licence in public/media/hero/CREDITS.md.

════════════════════════════════════════════════════════════════════════
9. CONSTRAINTS (non-negotiable)
════════════════════════════════════════════════════════════════════════
- CSP (proxy.ts): nonce + 'strict-dynamic' for scripts, style attributes allowed, <style> tags need the nonce.
  GSAP/Motion/SplitText set style ATTRIBUTES (fine). Do not inject <style> elements; put all CSS in
  globals.css. Media comes from 'self' (/public). No external fonts, scripts or video hosts.
- Tokens: no hex/rgb/rgba in components, not even in arbitrary Tailwind values. New colours (sky phases, sun,
  glows) are CSS classes or custom properties in globals.css, in OKLCH.
- Copy: every visible word comes from content/site.ts (add a `motion` block for new labels).
- Accessibility (WCAG 2.2 AA): one h1, semantic HTML, visible focus, 44px targets, contrast at every sky phase,
  2.2.2 Pause/Stop/Hide for every auto-moving element (video, marquee, clouds, twinkle), reduced motion as §5,
  no flashing (> 3 per second), screen readers never hear duplicated marquee clones or split letters.
- No layout shift: reserve space for everything that animates in (CLS ≤ 0.1). Sticky header must not cover
  focused elements (scroll-padding-top already set).
- Server/Client split: pages stay Server Components; motion lives in small client leaves.

════════════════════════════════════════════════════════════════════════
10. PERFORMANCE
════════════════════════════════════════════════════════════════════════
- Targets on a mid-range Android (Chrome, 4× CPU throttle on desktop as a proxy): 55–60 fps while scrolling Home;
  no long task > 50 ms caused by animation; LCP ≤ 2.5 s (the poster), CLS ≤ 0.1, INP ≤ 200 ms.
- Quality governor (motion-preferences.tsx): tier "lite" if navigator.hardwareConcurrency ≤ 4,
  navigator.deviceMemory ≤ 4, Save-Data is on, or the measured frame time during the first 2 s of scrolling
  averages > 22 ms. Lite = no clouds, 50 stars without twinkle, .glass-lite, no tilt, video only on Wi-Fi-like
  connections (effectiveType "4g").
- Lazy-load Home-only modules after first paint (next/dynamic from a Client Component). GSAP plugins are
  imported only by the modules that use them.
- Measure bundle sizes with tests/e2e/budgets.spec.ts and report them per route.

════════════════════════════════════════════════════════════════════════
11. TESTS & VERIFICATION (must all pass before you log the stage)
════════════════════════════════════════════════════════════════════════
Commands: `npm run typecheck`, then `npm run test:e2e` (production build in .next-qa on port 3100; it
never touches the dev server). Do not run `npm run build` into .next while `npm run dev` is running.
Update tests:
- budgets.spec.ts: the D-M3 cap for "/" (240 KB) with a comment; other routes stay 170 KB.
- NEW tests/e2e/motion.spec.ts:
  1. Reduced motion (browser.newContext({ reducedMotion: "reduce" })): Home video is paused or absent and the
     poster is visible; there is no `.pin-spacer`; every section heading is visible (opacity 1) without
     scrolling; the stats show their final values; no horizontal overflow.
  2. Default motion: the hero Pause button toggles `video.paused` and aria-pressed; the marquee stops on
     hover; the HUD clock starts near "05:30"/"06:" at the top and shows "21:00" at the bottom.
  3. Contrast across the day: run axe (wcag2aa) on Home at scroll 0%, 25%, 50%, 75% and 100% (wait for the
     scrub to settle): zero serious/critical issues, including color-contrast.
  4. Global Pause toggle persists across a reload (localStorage) and stops the video, marquee and clouds.
- All existing tests (pages, contact, budgets) must stay green at 1440 and 375.
Manual checks (report them): 375 / 768 / 1024 / 1440 px, keyboard-only pass through Home and Contact,
OS reduced-motion toggled mid-scroll, tab hidden/visible, slow 3G + Save-Data (poster only), a Chrome
Performance trace of one full Home scroll (fps, long tasks), Lighthouse mobile for "/" and "/contact".
Screenshots for the log: Home at 0%, 30%, 50%, 75%, 100% scroll (desktop and phone), plus reduced motion.

════════════════════════════════════════════════════════════════════════
12. HANDOFF
════════════════════════════════════════════════════════════════════════
- AI_HANDOFF.md: add Stage 10 "Cinematic motion" to the Master Plan table (Owner: Antigravity), mark it
  COMPLETED when done and append "Entry 24 — Stage 10 Cinematic motion" in the existing format
  (Stage & Status, Author, Files Created/Modified, Summary of Changes, Verification with real numbers:
  bundle KB per route, fps, LCP/CLS, test counts; Notes / Next Step for Claude). Record D-M1…D-M4.
- LAUNCH_CHECKLIST.md: update the JS budget row for "/" with the measured value and D-M3.
- Do not edit or delete earlier log entries. Never commit secrets. Do not touch _archive/.

DON'TS
- No three.js/WebGL, no ScrollSmoother (it transforms the page and breaks the fixed sky), no scroll-jacking,
  no cursor-trail effects, no motion on legal-page body text, no animation on form validation messages.
- Don't animate the same element with GSAP and Motion. Choose one per element: GSAP for scroll, scrub,
  timelines and SplitText; Motion for React state, hover, press, presence and layout.
- Don't hide content in CSS waiting for JS. Don't use setState in scroll/pointer handlers (use refs, GSAP
  quickSetter/quickTo, or Motion values).

Start by reading the files in §0, then reply with: (1) your file-by-file plan, (2) the bundle-size strategy,
(3) any conflict you find with the codebase or this brief. Wait for approval before coding.
```
