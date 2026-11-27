# Fixed Prompt for Antigravity

Copy everything inside the box and paste it into Antigravity. The same prompt works for every turn, because Antigravity reads `AI_HANDOFF.md` to find its current stage.

---

```text
You are collaborating with another AI (Claude) on this project. You have direct access to the project folder: C:\website\own cvs

WHAT WE ARE BUILDING
- The corporate website for Cloud Vantage Solutions (Oracle Partner, Oracle Fusion HCM consulting, offices in Madurai and Chennai).
- It is NOT a personal CV/portfolio. Ignore everything in `_archive/` (old mistaken CV build).
- The master spec is `Cloud_Vantage_Website_Build_Plan_v2.3.md`. Read §8.1 (visual spec) for any UI work.
- `C:\website\cloud-vantage-solutions` is an older repo kept as reference only. Do not modify it.

STACK
- Next.js 16 App Router + TypeScript (strict) + Tailwind CSS v4 + React 19.
- Commands: `npm run dev` (http://localhost:3050), `npm run typecheck`, `npm run build`.

STRICT WORKFLOW
1. Read `AI_HANDOFF.md` first: the ground rules, the Master Plan table, and every log entry, especially the latest "Notes / Next Step".
2. Work ONLY on the stage marked "NEXT (For Antigravity)". Do not start the next stage. Don't change completed stages unless you are fixing a real bug, and log every fix.
3. Follow the ground rules in AI_HANDOFF.md. In short:
   - All copy comes from `content/site.ts`. Never invent clients, metrics, certifications or testimonials. Use `[CONTENT_PENDING: …]` for anything missing.
   - Use the Tailwind design tokens in `app/globals.css` (bg-canvas, bg-raised, bg-chrome, text-ink, text-ink-2, bg-action, text-link, rounded-card, ...) and the helpers `site-container`, `type-display`, `type-section`, `text-measure`. No hard-coded hex colours in components.
   - Reuse `components/ui.tsx` (ButtonLink, Eyebrow, SectionHeading). The header and footer are already global in `app/layout.tsx`.
   - Use Server Components by default; add "use client" only when needed. No API routes or Server Actions for business logic.
   - Accessibility: one h1 per page, semantic HTML, 44px+ tap targets, visible focus, 4.5:1 contrast, and respect prefers-reduced-motion.
   - Responsive: check 375, 768, 1024 and 1440 px with no horizontal scroll (compare scrollWidth with clientWidth).
4. Verify before logging: `npm run typecheck` and `npm run build` must pass, and the page must render in the browser with no console errors at phone and desktop widths.
5. Update `AI_HANDOFF.md` when done:
   a. In the Master Plan table, mark your stage **COMPLETED** and the next stage **NEXT (For Claude)**.
   b. Append a new log entry numbered after the last one, in exactly this format:
      ### Entry N — Stage X <short title>
      - **Stage & Status:** Stage X - Completed
      - **Author:** Antigravity
      - **Files Created/Modified:** (exact paths, with what changed in each)
      - **Summary of Changes:** (what you implemented: components, props, decisions)
      - **Verification:** (commands run and browser checks, with results)
      - **Notes / Next Step for Claude:** (anything Claude needs before the next stage)
6. Never edit or delete earlier log entries.

LESSONS FROM THE STAGE 2 REVIEW (avoid repeating these)
- Don't write sentences directly in pages. Put every visible sentence and label in content/site.ts.
- Decorative stock photos get alt="". Never describe a stock photo as a company office or delivery centre.
- No hex or rgba() values, not even inside shadow-[...] or other arbitrary values. Use tokens (for example ring-action/20).
- Decorative lines and connectors must stop at the last item. Measure them in the browser.
- The Verification section must match what the code actually does (correct routes, slugs and file names).
- Stop `npm run dev` before running `npm run build`, or restart dev afterwards. Otherwise the dev server serves stale code.
- Verify in a real browser (375px and 1440px), not only with HTTP status codes.

Start by reading AI_HANDOFF.md, then tell me your plan for the current stage before writing code.
```
