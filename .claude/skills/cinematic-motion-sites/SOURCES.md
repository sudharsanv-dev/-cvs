# Sources

Learned on 2026-11-20 from seven Instagram reels the user shared, plus the references
below. Reels were analysed frame by frame (contact sheets of 12 frames each, plus close-ups);
captions were read as context only.

## The reels

| # | Reel | Creator | What it shows | Pattern |
|---|---|---|---|---|
| 1 | /reel/DcRkjmRjKO6 | viktoroddy | "Premium. Accessible." light hero; a private jet glides in and separates into an exploded view as the page scrolls. Promotes MotionSites prompts run in an AI code editor. | A |
| 2 | /reel/DfqCD2xsTGE | (unknown) | Not analysed: the account restricts viewers under 25 and requires login. | - |
| 3 | /reel/DfCaq01Mgtm | designbyshiv._ | Orange hero, Pixar-style mascot with headphones whose head follows the cursor; built with Lovart generating every head angle plus idle/blink states, exported as HTML. | C |
| 4 | /reel/Dfh6DZ3xe5Z | omnyalab | Scroll story of a house: blueprint lines over a plot -> framing -> brick -> finished exterior -> porch -> interior; serif caps + italic gold headings, step dots, "Claude + Higgsfield". | B |
| 5 | /reel/DeyE7HxgOs_ | weblance.studios | Logistics company as an isometric miniature 3D city; camera glides between warehouse, port, rail yard, offices; one brand red on every vehicle; frosted copy card. | D |
| 6 | /reel/DfmGp5ZSFKK | twocode.nl | "Dynamic Island for Windows": a glass pill with two dots morphs into music / focus timer / agent cards, tinted by album art. | F |
| 7 | /reel/DeyIeriTiRM | nikhilcorespace | "A Day": low-poly valley scrubbed from dawn to night, live clock, timeline labels, birds by day, stars and moon by night, "And then, the moon." | E |

## Technique references

- Zajno, "Creating Smooth Scroll-Synchronized Animation for OPTIKKA: From HTML5 Video to
  Frame Sequences", Codrops, 2025-10-16. Why frames beat `<video>` scrubbing, staged
  preloading, canvas cover-fit, an idle loop handing over to scroll, separate mobile sets.
  (Their cover-fit snippet omits the vertical offset; the template computes both axes.)
  https://tympanus.net/codrops/2025/10/16/creating-smooth-scroll-synchronized-animation-for-optikka-from-html5-video-to-frame-sequences/
- Joseph Santamaria, "How to Build Cinematic 3D Scroll Experiences with GSAP", Codrops,
  2025-11-19. Fixed canvas behind tall scroll content, camera and look-at refs animated by
  a scrubbed timeline, chapter text keyed to scroll ranges.
  https://tympanus.net/codrops/2025/11/19/how-to-build-cinematic-3d-scroll-experiences-with-gsap/
- MengTo/Skills (MIT): `agent-skills/web-design/scroll-scrubbed-visual-sequence`,
  `scroll-world-storytelling`, `build-threejs-scroll-worlds`. Ideas adapted, not copied:
  native scroll as the single conductor, one renderer per page, beat ledger and style bible
  before assets, short-GOP encoding for video scrubbing, per-device budgets.
  https://github.com/MengTo/Skills
- MotionSites.ai: paid library of prompts for animated hero sections (prompts, not code).
  Third-party listings disagree on pricing and counts; check the site.

## Verification of the templates

- `npm view` on 2026-11-20: three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei
  10.7.9, motion 14.14.0, fast-average-color 9.6.0, gsap 3.15.1, lenis 1.3.27.
- All seven templates pass `tsc --strict --noUnusedLocals --noUnusedParameters` against
  those versions with React 19.
- A throwaway demo page (SVG stand-in assets, Tailwind v4) was scrolled in a browser:
  frame index matched scroll (progress 0.6 -> frame 54/90), stage layers stacked and the
  rail tracked, gaze followed the pointer, the island morphed and took the artwork's tint,
  the iso camera moved between shots with visible shadows, the day cycle ran 06:00 -> 22:00
  with sun at midday and moon at night, reduced motion gave poster + static list, and a
  375 px viewport had no horizontal overflow with 44 px timeline targets.
- Found and fixed during testing: removed `PCFSoftShadowMap` warnings (three 0.187), shadows
  hidden behind objects (key light at the camera azimuth), sun/moon outside the camera's
  view, sub-44 px timeline targets on phones, and a keyboard trap in the glass island (the
  focused pill unmounted on open, dropping focus to `<body>`). After the fix: Tab opens,
  ArrowRight switches card and tint, Escape closes with focus kept, Enter reopens, blur closes.
- Not verified: `make-sequence.mjs` against a real ffmpeg binary (ffmpeg was not installed
  on the authoring machine; the generated commands were checked with `--dry-run`).
