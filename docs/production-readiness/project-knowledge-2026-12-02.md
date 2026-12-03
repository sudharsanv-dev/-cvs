# Project knowledge: 2 December 2026

What was built, decided and learned on 2 December 2026, so the next person (or AI agent) can pick up without re-reading the chat.

**Status at end of day:** everything below is **uncommitted** on branch `ag/work`, and nothing is deployed. The last commit is `e441047` (homepage refinements below the hero).

---

## 1. Ground rules still in force

These come from the owner's homepage brief and apply to all later work:

- Do not touch the hero banner, hero video, 3D logo, hero animations or the time-of-day lighting.
- Do not change theme colours, branding, stats, existing content or functionality without approval.
- Do not add content the owner hasn't approved.
- Do not change backend, APIs, database or routes.
- Keep English and Arabic (RTL) in step.
- Add no unnecessary dependencies, and never deploy automatically.

**Another chat works in the same folder** on the hero and the Cloudflare setup. Its files are uncommitted. Do not edit or commit them:

- Hero and video:
  - `app/homepage.css`
  - `components/home/skyline-hero.tsx`
  - `components/home/waterfront-video.tsx`
  - `lib/hero-lighting.ts`
  - `public/videos/`
  - `public/images/homepage/*`
- Cloudflare and deployment:
  - `proxy.ts`
  - `wrangler.jsonc`
  - `cloudflare/`
  - `public/_headers`
  - `DEPLOYMENT.md`
- Config and tests:
  - `tsconfig.json`
  - `.gitignore`
  - `.claude/launch.json`
  - `tests/e2e/motion.spec.ts`
- Generated folders:
  - `.playwright-mcp/`
  - `audit-reports/`

When committing, stage only your own files by name. Never use `git add -A`.

---

## 2. Homepage scroll reveal (everything below the hero)

**File:** `components/home/home-reveal.tsx`, rendered at the end of `app/page.tsx`. Styles are in the "Scroll reveal" block of `app/home-sections.css`.

- **One-shot, not scroll-scrubbed.** Each block fades and rises once when it first enters the viewport, then stays fully opaque.
  - A scroll-scrubbed fade (CSS `animation-timeline: view()`) was rejected: it leaves text half-transparent wherever the visitor stops, which fails the axe contrast test (`motion.spec.ts` test 3).
- **States** are set on `data-reveal`:
  - `hidden`: the block is off-screen at load.
  - `in`: the IntersectionObserver saw it (`rootMargin: 0px 0px -6% 0px`, `threshold: .08`), so the entrance animation plays.
  - `shown`: the animation ended. A block that is already on screen at load goes straight to `shown`, so nothing flickers.
- **Siblings are staggered** by 80ms each, capped at 4 steps, through `--reveal-delay`.
- **Targets:**
  - section titles
  - service cards
  - the stats heading
  - the lifecycle card and artwork
  - the delivery artwork, text and list items
  - the contact heading, contact list items and form
- **The hero is never selected**, because elements inside `.skyline-hero` are filtered out.
- **When nothing is hidden:**
  - Without JavaScript.
  - Under `prefers-reduced-motion: reduce`.
  - When IntersectionObserver is missing.
  - The footer "Pause animations" control (`data-motion-paused` on `<html>`) makes entrances jump to their end state.
- **Cleanup** un-hides anything still hidden on unmount, so a fast navigation never leaves invisible content.
- **Check:** after fix A, 22 blocks are revealed (27 before, minus the five credibility items). All end at opacity 1.

---

## 3. Site-wide "breathing room" (declutter)

- **Homepage:** `app/home-sections.css`
  - `--home-gap-block: clamp(4rem, 7.5vw, 8.5rem)` between sections.
  - Roomier service cards, Global Delivery list and contact list.
- **Other pages:** each of these has a block marked `Breathing room (2026-12-02)` at the end:
  - `app/about/about.css`
  - `app/careers/careers.css`
  - `app/case-studies/case-studies.css`
  - `app/insights/insights.css`
  - `components/collection/tabbed-collection.css`
- **What those blocks do:**
  - Band padding `clamp(3rem, 5.5vw, 5.75rem)`.
  - Lead text at line-height 1.65 with a 36ch measure.
  - More padding in cards and the FAQ.
- **Lessons from tuning:**
  - **Careers "Ask about careers" band:** adding inline padding there made the button overflow at 1440px, so only block padding was added. At 1920px and up the button already overflowed with the original CSS. A gap rule at `min-width: 1440px` fixes it.
  - **Leader cards (About):** only block padding was added. More inline padding wrapped the names. Names also wrap at 1920px with the original CSS; that was left as is.
  - **Global Delivery:** a wider column gap made the text column too narrow, so it was reverted.
  - **Stats strip at 560px and below:** the icon tiles lose their frame (padding, border, background). Otherwise labels clip at 320–375px; `ux-regressions.spec.ts` "trust strip labels are never clipped" checks this.

---

## 4. Navigation and content audit (2 Dec 2026)

**Scope:** 40 pages, all returning 200. Every link and button was recorded with its section, label and destination.

**Approved and implemented:** A, B and C (section 5).

**Still pending; each needs the owner's separate approval:**

| # | Finding | Suggested fix |
|---|---|---|
| D | The header "Employee Corner ▾" holds only "Admin Login". The portal item stays hidden until `EMPLOYEE_PORTAL_URL` is set. | Hide Employee Corner until the portal exists; move Admin Login to the footer's bottom row. |
| E | Four names for the services area: "Expertise", "Oracle Fusion HCM Solutions", "Oracle Fusion HCM Practice", "All services". About → "Our Capabilities" has a different, unlinked list. | Use "Expertise" everywhere; link or explain About's Capabilities. |
| F | About repeats offices and regions four times. The stats (20+, 30+, 10+, 5+) also appear on Case Studies, next to scenarios the page calls fictional. Three FAQ answers name a page without linking to it. | Drop the stats from Case Studies; add the links in those FAQ answers. |
| G | The footer lists Case Studies twice and Insights twice (Quick Links and Resources). | Remove the Resources column or give it different content. |
| H | Labels that promise something else: Careers "Life at Cloud Vantage" ▶ only scrolls; the Insights "Stay Ahead" band looks like a newsletter signup but isn't one; About "View Profile ↗" opens a bio pop-up; Case Studies are fictional; the carousel dot labels are confusing. | "Why join us" without the ▶; retitle the band; "Read bio"; business call on "Example projects"; clearer dot labels. |
| ↗ | The ↗ "external link" arrow appears on internal links. Only the privacy-policy link opens a new tab. | Use → for internal links and ↗ only for external ones. |

**Repetition that is intentional and fine:**
- the header "Contact Us"
- teaser text reused on detail pages
- "Other case studies" and "Other insights" lists
- the Expertise service-preselect button
- the Careers city filters
- office addresses on Contact and the homepage form section

---

## 5. Fixes A, B and C (implemented, uncommitted)

### A. Homepage repetition
- **Removed:** the credibility row (`components/home/CredibilityRow.tsx` deleted, plus the `home.credibility` content in both locales). Its three facts are explained in Global Delivery.
- **Kept:** Global Delivery, the stats strip and all four service cards.
- **"Oracle Partner" was not added to the stats strip,** because it is not unique: the hero eyebrow, the stats heading and the footer blurb already say it. `brand.partnerLabel` stays, because `llms.txt` uses it.
- **CSS gotcha:** stats rules now use `.reference-home > section:has(#hero-stats)`.
  - The old selector `section:has(+ .home-journey)` targeted the credibility row.
  - Without that row it would silently match the stats section instead.

### B. Contact navigation: two labels, two meanings
- **"Talk to an Expert"** (AR "تحدث إلى خبير") is for **project enquiries**:
  - The homepage hero button is now `href="#contact"`: it scrolls to the Project Discovery form on the same page. `localizeHref` leaves hash-only links alone, so `/ar` works too.
  - Expertise panels → `/contact?service=<slug>&from=…`, which preselects "Interested in" (built by `contactHref` in `lib/contact-link.ts`).
  - Industries panels → `/contact?from=…`.
  - The CTA on case-study and insight detail pages.
  - The Insights "Stay Ahead" band.
  - The About CTA.
- **"Contact Us"** (AR "تواصل معنا") is for **general enquiries**:
  - The header, mobile menu and footer → `/contact` (unchanged).
  - The Privacy page CTA.
- **Careers** has exactly one email action:
  - The button "Email the Recruitment Team" (AR "راسل فريق التوظيف بالبريد الإلكتروني"), with subject "Careers inquiry".
  - The address beside it is plain text, not a second link.
- **Casing:** the site's existing title case was kept ("Talk to an Expert", "Contact Us"). The owner's brief wrote sentence case; switching is a content-only change if wanted.

### C. Employee Lifecycle
- **All six stages are kept.** The button names the real destination, `{journey.cta} {service.shortTitle}`:
  - Hire and Talent Growth → "See Talent & Recruiting (ORC)" → `/services/talent`
  - Core HR → `/services/core-hr`
  - Time & Absence → `/services/time-and-absence`
  - Payroll → `/services/payroll`
  - Arabic buttons start with "تعرّف على".
- **Retirement has no button.** Its stage has `link: false` in `content/site.ts`, because the Core HR page has no retirement or offboarding content yet.
  - `record-journey.tsx` maps the flag to `link: boolean`.
  - `journey-interactive.tsx` renders the button only when `link` is true.
  - Remove the flag once offboarding content exists.

### Files changed for A, B and C
- `app/page.tsx`
- `app/home-sections.css`
- `components/home/home-reveal.tsx`
- `components/home/CredibilityRow.tsx` (deleted)
- `content/site.ts`
- `content/site.ar.ts`
- `components/collection/collection-tabs-page.tsx`
- `app/careers/page.tsx`
- `components/home/record-journey.tsx`
- `components/home/journey-interactive.tsx`
- `tests/e2e/navigation.spec.ts` (new)

---

## 6. Content model notes

- **English and Arabic content:**
  - English lives in `content/site.ts`.
  - Arabic lives in `content/site.ar.ts`. It is merged onto the English structure **by key and by array index**, so keep array order identical.
  - Arabic lifecycle stages carry no `service` or `link` field; those come from English.
- **CTA keys:**
  - `contactCta` (`{ label: "Contact Us", href: "/contact" }`): the general-enquiry link, used by the header, footer and mobile menu.
  - `collectionLabels.consultCta`: the project-enquiry label on Expertise and Industries panels.
  - `home.contact.cta`: also feeds `collectionLabels.inquiry.cta` on case-study and insight detail pages.
- **`llms.txt` depends on `brand.partnerLabel`.**

---

## 7. Testing

- **Commands:**
  - `npm run test:e2e` builds into `.next-qa`, serves on port 3100 and runs Playwright with the installed Microsoft Edge, on desktop-1440 and mobile-375.
  - The dev server (port 3050) is not used by the tests.
- **New spec: `tests/e2e/navigation.spec.ts`.** In English and Arabic it covers:
  - the homepage form jump
  - removal of the credibility row
  - the header "Contact Us" link
  - the lifecycle labels and links, including Retirement having no button
  - the single Careers email action

  In English only, it also covers the Expertise service preselect and the Industries label.
- **Results on 2 Dec:**
  - **Targeted run:** 78 of 78 passed.
  - **Full suite:** 302 passed, 2 failed, 12 skipped.
  - **The 2 failures** were `assistant.spec.ts` timeouts on desktop while the machine was at 97% CPU. The spec passed 14 of 14 when re-run alone.
- **Visual and layout checks:**
  - **Hero:** its markup is identical to the previous baseline, apart from the requested `href="#contact"`. Its size is unchanged.
  - **Overflow:** no horizontal scroll on any page, in English or Arabic.
  - **Page heights:** some pages are 26px shorter at 375px. That's only the footer's live "online now · visits today" counter, which needs the backend and didn't render; it is not a layout change.
- **Evidence** in `.qa-evidence/`:
  - `declutter/`: before and after screenshots, comparison sheets and the e2e log.
  - `nav-fixes/`: test logs, full-page screenshots and stats-to-lifecycle crops.
- **Checking scripts** (`shoot-site`, `reveal-check`, hero hash, row diff) lived in the session scratchpad and are not in the repo. Recreate them if needed.
- **ESLint CLI:** it fails to start because of a config-format issue, so lint was not run. Typecheck (`npx tsc --noEmit`) passes.

---

## 8. "The site feels slow" (2 Dec)

When the owner reported slow page opens on `localhost:3050`:

- **CPU was at 97%:** the full Playwright suite was building and running 2 Edge workers, alongside other heavy apps.
- **Dev mode compiles each route on its first visit,** which takes 2–5 seconds. Later visits are fast.
- **To judge real speed:** run `npm run build:qa; npm run start:qa` and open `http://localhost:3100`, or test the deployed site.

---

## 9. Open items

1. **Commit** the declutter/reveal work and fixes A–C, staging only the files listed in sections 2, 3 and 5. Not done yet.
2. **Owner decisions:**
   - audit items D–H and the ↗ arrow item
   - label casing
   - Retirement/offboarding content for the Core HR page
3. **Still paused from earlier:** the P0-01 board update and its `[BOARD]` commit (`docs/production-readiness/00-master-prompt.md` workflow).
