# Experiments (outside the app build)

Code here is **not** part of the website. Next.js never builds it, `tsconfig.json` excludes it,
and Playwright does not discover its tests. Nothing in `app/`, `components/` or `lib/` may import it.

| Folder | What | Why it is parked |
|---|---|---|
| `voice-pilot/` | Gemini Live voice assistant: `/api/assistant/live-token` route, `voice-view.tsx`, its system prompt (`knowledge.ts`), token rate limiter and the route test | Deferred. The public assistant is the local text "Site navigator" with no external AI, no API key and no microphone (`Permissions-Policy: microphone=()` in `next.config.ts`). The pilot depended on `@google/genai`, which is not a declared dependency. |
| `gsap-motion/` | GSAP/ScrollTrigger scenes (`hero-video`, `pinned-stack`, `journey-motion`, `split-heading`, the GSAP plugin registry and the lazy `DynamicPinnedStack` wrapper) | Superseded. No route imports them, `tests/e2e/motion.spec.ts` asserts no GSAP pin-spacers, and they referenced content fields (`home.stats`, `home.why`, `motion`) that no longer exist. `gsap` is not a declared dependency. |

To revive one, move it back under the app tree, declare its runtime dependency in `package.json`
(and the lockfile via `npm install`), fix it against the current content contracts, and make sure
`npm run typecheck` and `npm run build` pass from a clean `npm ci`. Reviving the voice pilot also
needs an owner decision on the microphone policy and an external-AI privacy review.
