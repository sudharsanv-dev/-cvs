# Sources and attribution

This skill is an original synthesis written on 2026-11-20. It paraphrases and combines
ideas from the projects below; it does not copy their text. Check each project's license
before redistributing this skill with any of their code.

| Source | What it contributed | License |
|---|---|---|
| anthropics/skills — `frontend-design` | Subject-grounded direction, plan → critique → build process, "spend boldness once", generic-tell list, UI copy rules | See its LICENSE.txt |
| microsoft/skills — `frontend-design-review` | Two modes (build/review), three quality pillars, Blocking/Major/Minor severity, review report shape, review types | See repository |
| nextlevelbuilder/ui-ux-pro-max-skill | Priority-ranked rule categories, numeric thresholds (contrast, targets, timing, breakpoints, CLS), pre-delivery checklist | MIT |
| shadcn-ui/ui | Semantic token pairs, OKLCH, Tailwind v4 `@theme inline`, radius scale, `data-slot`, `cva` + `cn`, open-code registry model | MIT |
| magicuidesign/magicui | Effect and section component catalog, registry install via `@magicui/*` | MIT |
| Aceternity UI | Effect, scroll, and card patterns built on Tailwind + Motion, `@aceternity/*` registry | See its site |
| motiondivision/motion | `motion/react` API: variants + `stagger`, presence, layout/`layoutId`, scroll hooks, `MotionConfig reducedMotion` | MIT |
| greensock/GSAP | `useGSAP` scoping and cleanup, ScrollTrigger pin/scrub, `gsap.matchMedia`, SplitText | GSAP standard license (free) |
| darkroomengineering/lenis | Smooth-scroll options, `lenis/react`, GSAP ticker sync, reduced-motion behavior, `data-lenis-prevent` | MIT |
| pmndrs/react-three-fiber | Canvas `dpr`/`frameloop`, `useFrame` rules, instancing, demand rendering, performance pitfalls | MIT |
| mrdoob/three.js | `setAnimationLoop`, disposal, WebGPU renderer status | MIT |

APIs were checked against the projects' docs in November 2026. Re-verify version-specific
details (import paths, option names) when the installed versions differ.
