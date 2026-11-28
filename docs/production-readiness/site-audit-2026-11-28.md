# Site audit: 2026-11-28

Read-only audit of the web app and API across the 9 requested areas. Rollback point: tag `checkpoint/pre-site-audit` (commit 2c6a5f4). Every finding carries file:line evidence; nothing has been changed yet.

## Contents
- [1-duplicates Duplicate content](#1-duplicates-duplicate-content)
- [2-dead-code Dead code and pages](#2-dead-code-dead-code-and-pages)
- [3-links Broken links and unlinked CTAs](#3-links-broken-links-and-unlinked-ctas)
- [4-nav Expertise and Industries navigation](#4-nav-expertise-and-industries-navigation)
- [5-ui UI consistency](#5-ui-ui-consistency)
- [6-assistant AI assistant](#6-assistant-ai-assistant)
- [7a-admin Admin login and panel (frontend)](#7a-admin-admin-login-and-panel-frontend)
- [7b-backend Leads, SMTP and Phase 2 schema (API)](#7b-backend-leads-smtp-and-phase-2-schema-api)
- [8a-perf Visuals and performance](#8a-perf-visuals-and-performance)
- [8b-copy Copy quality](#8b-copy-copy-quality)
- [9-analytics Real-time visitor counter](#9-analytics-real-time-visitor-counter)

## 1-duplicates Duplicate content

### Findings

**A. The same trust stats appear on 3 pages, plus an unused fourth copy**
- `/` uses `TrustStrip` with `home.trustStrip.stats` (app/page.tsx:24, content/site.ts:179-187).
- `/case-studies` uses the `CaseHero` stats with `stats={home.trustStrip.stats}` (app/case-studies/page.tsx:39, components/case-studies/case-hero.tsx:27).
- `/about` uses the `.abt-stats` closing list with `home.trustStrip.stats` (app/about/page.tsx:157-164).
- `home.stats` (site.ts:219-224, site.ar.ts:178) is never rendered. It also uses different labels ("Years in operation" vs "Years of Experience"). site.ts:178 still points to it.

**B. Content keys that are never rendered** (nothing in app/, components/ or lib/ reads them)
- `home.why` (site.ts:269), `home.insights` (site.ts:293; its 3 posts repeat `collections.insights` slugs and titles), `home.delivery` (site.ts:373), `home.transfer` (site.ts:379).
- `home.leadership` (site.ts:368) is read only by lib/assistant/site-navigator.ts:259. `about.leadership` (site.ts:444) has the identical subtitle and nothing reads it. The About page shows `aboutPage.leadLead` instead (app/about/page.tsx:150).
- `about.mission` (site.ts:417) and `about.drivingForce` (site.ts:422) are superseded by `aboutPage.vision` and `aboutPage.mission` (site.ts:1134-1135, rendered at app/about/page.tsx:65,73).
- `careers.heading` (it repeats the "Why Cloud Vantage Solutions?" title of `home.why`), `careers.body`, `careers.openingsTitle`, `careers.locationsTitle` and `careers.emailCta` (site.ts:484-528) are never read.
- `contactPage.heading` (=`home.contact.title`) and `contactPage.eyebrow` (site.ts:1178-1179), plus `directContact.title`, `directContact.subtitle` and `directContact.officesTitle`, are never read. components/contact/discovery.tsx uses only `direct.emailLabel`.
- Arabic copies of all of these exist (site.ar.ts:178, 227, 251, 313, 318, 323, 355, 360, 382, 421).

**C. Services have two data sources**
- The header "Expertise" dropdown is built from `home.expertise.areas` (components/site-header.tsx:26-30, site.ts:230-268).
- `/services`, the header search and the noscript list use `collections.services.entries` (app/services/page.tsx:16-34, site-header.tsx:63-68).
- The two sources cover the same 6 slugs with different descriptions, so the dropdown and the page describe the same service differently.

**D. "Case studies" nav item is defined twice**
- `primaryNav` already has "Case Studies" at /case-studies (site.ts:59). `caseStudiesNav` (site.ts:66) is a second copy, and its comment ("moved out of main nav") is out of date.
- Because of this, header search lists the Case Studies page twice (site-header.tsx:39-50 and 51-56).
- `caseStudiesNav` is imported from the English `@/content/site` (site-header.tsx:5), not from `getSite()`. In Arabic the extra search entry therefore shows English "Case studies", although site.ar.ts:83 has a translation.

**E. The footer links to the same pages twice**
- "Quick Links" includes /case-studies and /insights (components/site-footer.tsx:18).
- "Resources" repeats them as "Articles & Insights" and "Client Stories" (site-footer.tsx:20, site.ts:1431-1432).
- Both columns sit in one `<nav>`, so screen readers announce the same destination twice.

**F. Two industry lists on one page, and the menu and page don't match**
- `/industries` renders `Industries3D`, which has 10 sectors from `home.industries.names` and `descriptions` (app/industries/page.tsx:21-28, site.ts:324-329).
- The same page then renders `CollectionIndex`, which has 3 entries from `collections.industries` (Manufacturing, Financial services, Retail; app/industries/page.tsx:29-33, site.ts:713-750).
- The header dropdown and search show only the 3 (site-header.tsx:31-35, 69-74). "Investment" overlaps "Financial services".
- The headings also repeat: the PracticeHeading h1 "Architected for complex sectors." is hardcoded (components/practice-heading.tsx:5) and is the same text as the `home.industries.title` key (site.ts:325). The `/services` h1 likewise repeats `collections.services.title` (practice-heading.tsx:4, site.ts:575).

**G. The same location facts appear 3 times on the homepage**
- `credibility.items` "Delivery Centres in Chennai & Madurai" and "Clients across the Middle East & USA" (site.ts:195-196).
- `globalDelivery.points` 1 and 3 say the same thing (site.ts:206-208).
- The contact band then lists both offices again (components/contact/discovery.tsx:31).

**H. The About page repeats itself**
- "Dedicated exclusively to Oracle Fusion HCM" appears in `aboutPage.storyLead` (site.ts:1143), in the "Fusion HCM focus" milestone (site.ts:1150) and in `about.story.paragraphs[2]` (site.ts:412), which sits inside `<details>` on the same section (app/about/page.tsx:100-103).
- `aboutPage.lead` (site.ts:1130) repeats milestones 2 and 4.

**I. Contact details repeat on several pages**
- Email and phone appear in the footer on every page (site-footer.tsx:44-45), in the contact band and the /contact page (discovery.tsx:32-33 and 41), and in the careers "ask" block (app/careers/page.tsx:139-140).
- The careers block builds `tel:` by hand instead of using `brand.phoneHref`.
- The Arabic "Local time" string is hardcoded twice in discovery.tsx:34 and 40.
- No byte-identical image files were found under public/ (md5 check).

### Proposed changes (in order)
1. **Remove unused content keys** from both site.ts and site.ar.ts together: `home.stats`, `home.why`, `home.insights`, `home.delivery`, `home.transfer`, `about.mission`, `about.drivingForce`, `about.leadership`, `careers.heading`, `careers.body`, `careers.openingsTitle`, `careers.locationsTitle`, `careers.emailCta`, `contactPage.heading`, `contactPage.eyebrow`, `directContact.title`, `directContact.subtitle`, `directContact.officesTitle`.
   - Point site-navigator.ts:259 at `aboutPage.leadLead`, then remove `home.leadership`.
   - Fix the out-of-date comments at site.ts:178, 199 and 1146.
   - Risk: low. Leaving keys behind in site.ar.ts can break `tsc` (index.ts `Translation<T>`). Run tsc afterwards.
2. **Remove `caseStudiesNav`**: delete its search entry (site-header.tsx:51-56) and the export plus `ar` key. The footer can use `byHref("/case-studies")`. Risk: low. This fixes the duplicate search result and the untranslated Arabic label.
3. **Footer**: remove the "Resources" column, or replace its links with targets not already listed. Risk: low. The footer grid template (`lg:grid-cols-[1.6fr_1fr_1fr_1fr_1.1fr]`) needs one fewer column.
4. **Expertise dropdown**: build it from `collections.services.entries` (title, description, `/services/${slug}`), the same way search does, then drop `home.expertise.areas`. Keep `home.expertise.title`, `intro` and `cta`, which the services page uses. Risk: med. Dropdown text gets longer, and Arabic `home.expertise.areas` (site.ar.ts:184) must be removed too.
5. **Trust stats**: keep the homepage `TrustStrip` as the main version, since it has a heading and the best layout. Remove the stats from `CaseHero` on `/case-studies`, where company claims sit next to content labelled "illustrative". Risk: low/med. The CaseHero props and CSS `.cs-stats` become unused. The About copy depends on owner decision 1.
6. **Homepage locations**: replace `credibility.items[2..3]` with credentials not said elsewhere, or drop them. Keep the GlobalDelivery points, because that section exists for this. Risk: low. This is a visual layout change (4 items become 2).
7. **About**: drop the "Fusion HCM focus" milestone or reword `storyLead`. Remove `about.story.paragraphs[2]`. Risk: low. The timeline goes from 5 nodes to 4, so check about.css nth-child offsets.
8. **Headings**: move the PracticeHeading titles into content (`collections.*`) so the h1 text has one source. Risk: med. This touches the Arabic `arabic` map in practice-heading.tsx:12-20.
9. **Contact details**: use `brand.phoneHref` in careers, and move the "Local time" string to `ui`. Risk: low.

### Needs owner decision
1. **Stats on About**: keep the About closing stats (next to the CTA) as well as the homepage strip, or show them on the homepage only?
2. **Industries**: which list should `/industries` and the menu use, the 10-sector `Industries3D` or the 3 detailed `collections.industries` entries? Should they be merged into one? This also affects item 4 of the user's request, the planned single-page Industries layout.
3. **Old About copy**: may the original long vision and mission text (`about.drivingForce`, marked CONTENT_PENDING at site.ts:1133) be deleted, or must it stay until the shorter lines are approved?

## 2-dead-code Dead code and pages

### Findings

How I checked: I built the import graph for app/, components/, lib/ and content/, matched 458 CSS class selectors against all TS/TSX (template strings, `classList` and test selectors included), mapped dynamic image paths (`/images/${x}.webp`) back to their content keys, and ran `tsc --noEmit`, which passes. I changed nothing.

**A. Components and modules nothing imports (safe to delete)**
- `components/practice-collection.tsx`: no importers. Its exports `PracticeCollection` and `Brief` are never used.
- `components/motion/magnetic.tsx`: no importers. It only shows up in AI_HANDOFF.md:1012 and ANTIGRAVITY_MOTION_PROMPT.md:102.
- `components/motion/motion-tokens.ts`: only `dur` is used (count-up.tsx:5). `ease` (GSAP ease names like "expo.out"), `stagger` and `scrub` have no users. `distance` is used only by magnetic.tsx. **Probably dead.**

**B. Dead branches inside live code (probably dead)**
- `components/collection/collection-index.tsx:12-15,43,47,57`: `isCases`, `casePhotos`, and the `badge`/`note`/`eyebrow` props. Its only caller is app/industries/page.tsx:30, which passes `basePath="industries"` and `hideIntro`. /case-studies uses CaseExplorer instead.
- Because of that, the `photo` branch in `components/page-intro.tsx:31-46` never runs. The `.inner-hero*`, `.inner-kicker`, `.inner-title` and `.inner-lead` rules (globals.css:642-689) are dead with it.
- `components/site-header.tsx:39-56`: the search list adds `primaryNav` (which already has /case-studies, site.ts:59) and then `caseStudiesNav` again. Search shows "Case Studies" twice. The comment at site.ts:65 ("moved out of main nav") is out of date.

**C. Unused CSS: all in `app/globals.css`; the page CSS files are clean (106 classes)**
- 113-131: `.type-hero`, `.type-display`, `.type-statement`, plus the reference at 616 (`.type-section` is used).
- 189-200: `.haze-top`, `.haze-center`, `.photo-grade`.
- 276-308: `.pn-*` and its keyframes. The comment points to components/home/people-network.tsx, which does not exist.
- 309-342: `.jr-*` (rail, node, marker, card, stage and so on). The markup no longer uses them.
- 344-403: `.hv-*`, `.cv-joiner`, `.gv-*`, `.rv-*`, `.ev-*`, `.pv-*`, `.tv-*`, `.dv-*` and `[data-visual]`. The comment points to journey-visuals.tsx, which does not exist.
- 405: `.split-word`, a GSAP-era leftover.
- 422-468: `.hero-transparent-text`, `.hero-float-card`, `.hero-bokeh-light`, `.hero-haze-drift`, `.hero-tether-beam` and their keyframes.
- 470-487: `.expertise-panel-enter` and `.expertise-bar-grow` with their keyframes.
- 491-512 and 536-543: `.hero-eyebrow-enter`, `.hero-lead-enter`, `.hero-cta-enter`, `.hero-stats-enter`, and the `hero-cta-in`/`hero-stats-in` keyframes.
  - **Keep** `.word-mask`, `.word-rise` and `.form-field-enter`.
  - **Keep** the `hero-eyebrow-in`/`hero-lead-in` keyframes: `.practice-heading` uses them at 764-766.
- 690-708: `.story-layout`, `.story-more`, `.faq-list`, `.faq-item`. About now uses `.abt-faq-item`.
- 709-720: `.principle-panel`, `.inquiry-panel`, `.leader-profile`, `.leader-portrait`, `.leader-trigger`. **Keep** `.sector-explorer`, which shares the 709 selector list.
- 768-870: old practice/brief styles, all unused:
  - `.brief-*` and `.chart-guide`/`.chart-line`
  - `.topic-choices`
  - `.office-pair`
  - `.job-list`/`.job-tools`
  - `.delivery-network`/`.delivery-points`
  - `.network-map`/`.map-key`
  - `.careers-intro`
  These sit in selector lists with live classes (`.blueprint-*`, `.discovery-*`, `.office-address`, `.office-hours`, `.sector-*`, `.practice-*`), so remove them from inside those lists rather than deleting whole rules.
- 893-910: `.sig-hero`, `.sig-h1`. **Keep** `.sig-h1-accent`, which is used in 13 places.
- 1051-1059: `.hero-water-shimmer` and its keyframes.
- 1061-1103 and 1109-1113: `.cloud-hero`, `.cloud-stage`, `.cloud-scene`, `.cloud-core`, `.cloud-stats`, `.cloud-accent`, `.cloud-module`, `.journey-grid`, `.journey-stage`, `.journey-plan`.
- 1197 and 1200-1206: `.journey-tile` (including `.is-active`), `.gd-orbit`, `.gd-orbit-b`, `@keyframes gd-sway`.

**D. Unused content keys (in site.ts and their Arabic overlays in site.ar.ts)**
| Key | site.ts | site.ar.ts |
|---|---|---|
| `motion` export (whole object) | 1373-1380 | 1057 |
| `home.transfer` | 379-387 | 323 |
| `about.drivingForce` | 422 | 360 |
| `careers.openingsTitle` | 488 | 424 |
| `careers.locationsTitle` | 527 | 476 |
| `careers.emailCta` | 528 | 477 |
| `collectionLabels.outputLabel` | 895 | 712 |
| `collectionLabels.jumpToLabel` | 907 | 723 |
| `ui.homeLinkLabel` | 1388 | 1067 |
| `ui.contactOptionsLabel` | 1440 | 1117 |

**E. Unused images in public/ (about 3.3 MB)**
- Not referenced anywhere (safe): `hero-office-bg.jpg` (495 KB), `expertise-office-desk.jpg` (615 KB), `journey-office-6rooms.jpg` (686 KB), `why-laptop-office.jpg` (645 KB), `insight-roi.jpg` (650 KB), `architecture.webp` (147 KB, root folder), `hcm-cloud-core.svg`.
- Referenced only by the dead `isCases` branch (probably dead): `why-enterprise-visual.jpg`, `insight-redwood.jpg`, `insight-migration.jpg`.
- Everything under `about/`, `case-studies/`, `insights/` and `homepage/` is **in use** through dynamic paths (site.ts:153-174, 962-998, 1043-1048, 1159-1162; ServiceCardsGrid.tsx:49).

**F. npm dependencies and unused exports**
- `framer-motion` (package.json:19): nothing imports it. **Safe to remove.**
- `AR_PREFIX` (lib/i18n.ts) is only used inside its own file and can be un-exported. That one is cosmetic only.

**G. Routes**
- None are orphaned.
- All four `[slug]` routes set `dynamicParams = false` and call `notFound()`.
- /admin/login is linked from employee-corner.tsx:48.
- The industries index renders the same three sectors twice: once in Industries3D and again in the CollectionIndex grid (app/industries/page.tsx:22-33).

**H. Docs nothing references**
- Nothing references: ANTIGRAVITY_PROMPT.md, ANTIGRAVITY_MOTION_PROMPT.md, SECURITY_REVIEW_REPORT.md, docs/production-readiness/signature-blue-3d-prompt.md.
- Only other docs reference: AI_COLLAB_BOARD.md, CHATGPT_AUDIT_REPORT.md, CLAUDE_ROADMAP_AND_AI_NAVIGATOR_SPEC.md, PROJECT_ARCHITECTURE_ANALYSIS.md.
- **Keep** DEPLOYMENT.md (referenced by StaffSso.java and playwright.staff.config.ts) and LAUNCH_CHECKLIST.md (referenced by tests/e2e/budgets.spec.ts).
- **Keep** tools/: smtp-sink.mjs, test-idp and test-release-guard.mjs are used by CI and Playwright.

### Proposed changes
1. **Delete** practice-collection.tsx and magnetic.tsx, and remove `framer-motion`, then run `npm i` so the lockfile updates. **Risk: low.** Typecheck and build would catch any missed import.
2. **Delete** the 7 unreferenced images. **Risk: low.** External hotlinks to those files would start returning 404.
3. **Remove the dead CSS** in section C, one commit per block. **Risk: med.** In shared selector lists, removing a live class by mistake would restyle the blueprint, discovery or sector sections. Check with the axe/visual run in tests/e2e/pages.spec.ts on `/`, `/services`, `/industries`, `/contact`, `/careers` and `/about`, in both EN and AR.
4. **Remove the unused content keys** from site.ts and site.ar.ts together. **Risk: low.** If the Translation overlay type is strict, leaving an orphaned Arabic key will fail tsc.
5. **Strip the `isCases` branch, the unused props and the `PageIntro` photo branch**, then delete `.inner-*` and the 3 JPGs. **Risk: med.** Hold this until the Industries tab redesign (task 4) is settled, because that work may rewrite CollectionIndex anyway.
6. **Trim motion-tokens.ts down to `dur`.** **Risk: low.**
7. **Remove the duplicate case-studies search item** (site-header.tsx:51-56) and fix the stale comment at site.ts:65. **Risk: low.**
8. **Move the unreferenced agent-prompt and report docs to `docs/archive/`** rather than deleting them. **Risk: low.**
9. The `checkpoint/pre-site-audit` tag already covers rollback. Keep each step above as its own commit.

### Needs owner decision
- When Industries becomes a single page with tabs (task 4), should `/industries/[slug]` (3 thin pages, all in the sitemap through lib/seo.ts:27) permanently redirect (308) to `/industries#<slug>` or `?tab=<slug>`? And should the 6 `/services/[slug]` pages stay as they are?
- Should the agent-prompt and audit `.md` files at the repo root be archived or deleted?

## 3-links Broken links and unlinked CTAs

### Findings

**Placeholder or misleading targets (visible to users)**
1. **"Internal Login" goes to example.com.** `content/site.ts:533-540` `employeePortalUrl()` falls back to `https://example.com/`. `.env.example:14` also sets `EMPLOYEE_PORTAL_URL=https://example.com/`. No real `.env` exists in the repo. The link is rendered at `components/employee-corner.tsx:47` (header `site-header.tsx:22`, and the mobile menu `mobile-menu.tsx:125`), in both EN and AR.
2. **The four leaders' "LinkedIn" buttons all open the company page.** `content/site.ts:92,100,108,116` all point to `linkedin.com/company/cloud-vantage-solutions/`, but the aria-label says "View {name} on LinkedIn" (`components/leader-grid.tsx:213-216`, `site.ts:1470`).
3. **"Subscribe to updates" opens the general contact form.** `app/insights/page.tsx:66` uses `contactHref({from:"/insights"})`. No subscribe flow exists and no inquiry type is pre-selected (`site.ts:1050-1055`).
4. **The "Life at Cloud Vantage" CTA has a play-video icon but only jumps to the perks section.** See `app/careers/page.tsx:59-62` → `#why-join`. No video exists.
5. **"Contact Recruitment Team" sends to the general inbox.** It mails `info@` with subject "Careers inquiry" (`app/careers/page.tsx:43,143`) and does not open the apply dialog or use a careers mailbox.
6. **The X social icon draws a close-style cross.** `components/site-footer.tsx:8`. The URL still uses `twitter.com` (`site.ts:25`). None of the 5 social URLs (`site.ts:24-28`) can be verified from the repo.

**Anchors that would point at missing ids (not reachable today, but they will break)**
7. **Insights `#slug` fallback has no target.** `site-header.tsx:78` (search) and `lib/assistant/site-navigator.ts:177` fall back to `/insights#<slug>` when an entry has no sections. `components/insights/insights-board.tsx:144` gives its `<li>` elements no `id`, so that anchor would go nowhere. Right now all 6 insights have articles (`content/insight-articles.ts:10,84,141,203,257,306`), so the fallback never runs.
8. **Industries `#slug` fallback works today but depends on the list layout.** `/industries#<slug>` (`site-header.tsx:34,71`) needs `id={entry.slug}` from `components/collection/collection-index.tsx:59`. All 3 industries have detail pages today. If the Industries page is rebuilt as tabs (item 4 of the request), these ids must be kept.

**Navigation gaps and inconsistencies**
9. **The 10 industry sectors on `/industries` have no pages and nothing links to them.** They are buttons only (`components/home/industries-3d.tsx:185-219`, names at `site.ts:332`). The header dropdown, search and assistant list only the 3 collection industries (`site.ts:718,729,740`), so the same page shows two different industry lists.
10. **The "Contact" link on a sector does not say which sector.** `industries-3d.tsx:213` sends `from:"/industries"`, so the form does not know which sector the visitor picked.
11. **The assistant's "Leadership" card opens the top of `/about`.** See `site-navigator.ts:259`. It should go to `/about#leadership` (the id exists at `app/about/page.tsx:146`). The "Offices" card (`:267`) should go to `/contact#contact` (id at `components/contact/discovery.tsx:23`).
12. **Search does not include case studies or job openings.** `site-header.tsx:38-80` indexes services, industries and insights only. The 5 case studies (`site.ts:962-998`) and 4 roles (`site.ts:522-525`) cannot be found.
13. **Privacy links in open forms make the visitor leave the page.** `chat-view.tsx:335`, `careers/apply-dialog.tsx:163` and `contact/inquiry-form.tsx:632` open `/privacy` in the same tab, so a half-filled assistant, apply or contact form is lost.
14. **Dropdowns have no "View all" link.** `allLabelTemplate` is passed (`site-header.tsx:110`) but never used in `components/nav-links.tsx:29`.
15. **The careers phone link is built differently from everywhere else.** `app/careers/page.tsx:140` builds `tel:` inline instead of using `brand.phoneHref` (`site.ts:19`). It resolves to the same number.
16. **Home CTA labels are defined but never rendered.** `home.insights.cta` (`site.ts:296`), `home.industries.cta` (`:340`) and `home.leadership.cta` (`:371`) are not used by `app/page.tsx:20-31`. (Overlaps with dead-code cleanup.)
17. **The footer links Insights and Case Studies twice.** They appear under both "Quick Links" and "Resources" (`site-footer.tsx:18,20`). The comment at `site.ts:65` says Case Studies left the main nav, but it is still in `primaryNav` (`:59`). (Overlaps with duplicate-content cleanup.)

**Checked and working (no change needed)**
- Every internal link uses `components/localized-link.tsx`, which adds the `/ar` prefix. The only internal plain `<a>` tags are hash anchors and `/api` links, which are correctly left unprefixed (`lib/i18n.ts:50-58`).
- Hash targets exist: `#our-story` and `#leadership` (`about/page.tsx:96,146`), `#why-join` and `#open-positions` (`careers/page.tsx:85,102`), `#main` (`layout.tsx:73`), and the form error-summary `#<field>` ids (`inquiry-form.tsx:398-620`).
- Expertise dropdown ids, service-card slugs and journey `service` values all match real service slugs (`site.ts:149-262,342-347` vs `580-690`).
- The admin "Sign in" button points to `/api/v1/auth/login`, which is proxied (`next.config.ts:101`) and handled by `StaffInboxController.java:23`.
- No `href="#"` remains anywhere outside the admin area.

### Proposed changes
1. **Hide "Internal Login" when `EMPLOYEE_PORTAL_URL` is not set.** Make `employeePortalUrl()` return `null` and drop the item in `employee-corner.tsx:47`; stop shipping example.com. Risk: low. What could break: the Employee Corner menu would show only Admin Login.
2. **Point the assistant cards at their sections:** Leadership → `/about#leadership`, Offices → `/contact#contact` (`site-navigator.ts:259,267`). Risk: low. What could break: `tests/e2e/assistant.spec.ts` may assert on the exact routes.
3. **Make the latent anchors safe.** Add `id={p.slug}` to the insights `<li>` (`insights-board.tsx:144`). Also, in any Industries tabs redesign, keep each slug as an `id` or turn `#slug` into a tab-select hash. Risk: low (med during the redesign). What could break: header dropdown, search and assistant targets.
4. **Add case studies and job openings to search** (`site-header.tsx:38`). Risk: low. What could break: search result counts in tests.
5. **Open privacy links from forms in a new tab** (`target="_blank" rel="noopener"`) at the 3 places listed in finding 13. Risk: low. What could break: the axe and link checks in tests.
6. **Pass the selected sector to the contact form** from the industry Contact link (for example `contactHref({from:\`/industries#${sectorKey}\`})`). Risk: low. What could break: the `from` value must stay under the `SAME_SITE_PATH` length limit.
7. **Change `twitter.com` to `x.com` and replace the X icon** with the real X logo (`site-footer.tsx:8`). Risk: low. What could break: nothing functional.
8. **Use `brand.phoneHref`** at `careers/page.tsx:140`. Risk: low. What could break: nothing.
9. **Remove the unused `allLabelTemplate` prop, or render "View all {label}"** as the last dropdown item (`nav-links.tsx`). Risk: low. What could break: dropdown height and the header layout tests.
10. **Remove the duplicate footer links and the orphaned CTA labels.** Coordinate this with the duplicate-content and dead-code work, and remove the matching keys from `site.ar.ts` too. Risk: low. What could break: the TypeScript `Translation` type if the AR keys are left behind.

### Needs owner decision
- What is the real Employee Portal URL, or should "Internal Login" be removed?
- What are each leader's personal LinkedIn URLs, or should the per-person LinkedIn button be removed?
- Should "Subscribe to updates" become a real newsletter opt-in (it needs a backend and consent records), be relabelled "Get in touch", or be removed?
- Should "Life at Cloud Vantage" link to a real video or gallery, or should the play icon go?
- Is there a dedicated careers or HR email for "Contact Recruitment Team", or should it open the apply dialog instead?
- Should the 10 sectors become their own industry pages or tabs (this ties into item 4 of the request), or should the industries be reduced to the 3 that have pages today?
- Are the 5 social URLs current and owned by the company?

## 4-nav Expertise and Industries navigation

### Findings

**How the dropdowns work today**
- `content/site.ts:53,57-58`: `NavItem.dropdown?: "expertise" | "industries"`. Only Expertise (`/services`) and Industries (`/industries`) set it.
- `components/site-header.tsx:188-199` builds `NavDropdowns` and passes it to `NavLinks` (`:270-276`) and `MobileMenu` (`:293`). Expertise items come from `home.expertise.areas` (`/services/${area.id}`). Industries items come from `collections.industries.entries`. An entry with no detail page gets `/industries#slug` instead.
- Desktop, `components/nav-links.tsx:92-156`: a split control. The label is a `Link` and next to it sits a chevron `<button aria-expanded aria-controls>`. The panel opens on hover (`:96-97`) and closes on outside pointer, Escape or blur (`:48-62,98-100`). The `allLabelTemplate` prop (`:29`, passed at `site-header.tsx:273`) is accepted but never used.
- Mobile, `components/mobile-menu.tsx:96-124`: a disclosure button that has no `aria-controls`.
- Two sources for the same items. The Expertise dropdown labels come from `home.expertise.areas` (`site.ts:230-262`). The `/services` page reads `collections.services.entries[].shortTitle` (`app/services/page.tsx:23-28`) instead. The text matches today, but the two lists can drift apart.

**The pages**
- `/services` (`app/services/page.tsx:20-29`) already works like a tab switcher. `ExpertiseShowcase` (`components/home/expertise-showcase.tsx:16-21`) uses `aria-pressed` buttons that all point at `#active-service`, and a CTA links out to `/services/${id}` (`:32`). It uses `capabilities.slice(0,4)` only.
- `/services/[slug]` (`app/services/[slug]/page.tsx:84-133`) is a separate static page (`dynamicParams=false`) built from `EntryDetail`. It has its own metadata and alternates (`:105`), and the contact deep link `contactHref({service, from})` (`components/collection/entry-detail.tsx:40-43`).
- `/industries` (`app/industries/page.tsx:62-74`) shows **two different datasets**:
  - `Industries3D` uses the 10 sectors in `home.industries.names` (`site.ts:328`), with no slugs or detail pages. Its sector-to-service mapping is hardcoded (`industries-3d.tsx:146-150`). It offers both a `<select>` and an `aria-pressed` button group for the same state (`:156-171`).
  - `CollectionIndex` uses the 3 entries in `collections.industries` (`site.ts:713-750`: manufacturing, financial-services, retail-and-distribution).
  - The nav dropdown, sitemap, llms.txt and the assistant all use only the 3 collection entries.
- `/industries/[slug]` (`app/industries/[slug]/page.tsx:142-191`) follows the same `EntryDetail` pattern. All 3 entries have `sections` (`site.ts:721,732,743`), so `hasDetailPage` (`site.ts:567`) is true for each.

**Every place that links to `/services/<slug>` or `/industries/<slug>`**
- SEO: `lib/seo.ts:22-29` (`publicPaths`) feeds `app/sitemap.ts:9`, `tests/e2e/pages.spec.ts:33` and `tests/e2e/i18n.spec.ts:29`. `app/llms.txt/route.ts:12-17`.
- UI:
  - Header: `site-header.tsx:191,196` (dropdowns) and `:229,235` (search).
  - Home: `components/home/ServiceCardsGrid.tsx:59`, `expertise-showcase.tsx:32`, `industries-3d.tsx:212-213`, `journey-interactive.tsx:73`.
  - Services page: the noscript list at `app/services/page.tsx:34`.
  - Detail pages: "Other …" links inside `EntryDetail`.
- Assistant: `lib/assistant/site-navigator.ts:174,176-177,203,221,295`.
- Contact and API:
  - `lib/contact-link.ts:10-28`: `from` is any same-site path.
  - `api/src/main/resources/application.properties:71-73`: `inquiry.services` must match the service slugs.
  - `origin_path` in `V2__service_interest_and_staff_inbox.sql:8`.
  - CI smoke: `.github/workflows/ci.yml:347,411` assert `Came from: /services/payroll`.
- Tests:
  - `assistant.spec.ts:62,94`, `budgets.spec.ts:12`, `i18n.spec.ts:56,103,185,199-200`.
  - `motion.spec.ts:12,100-115,139-142`. Test 6 checks the view-transition morph `entry-services-payroll` going from `/services` to `/services/payroll`.
  - `service-interest.spec.ts:37,52,76`, `tests/staff/staff-inbox.spec.ts:54,105`, `api/.../StaffInboxIntegrationTest.java:110-186`.
- Redirects: `next.config.ts` has only `rewrites()` (`:98`), no `redirects()`. `proxy.ts:27` rewrites `/ar/*` to the stripped path.

### Proposed changes

Recommended URL strategy: **keep `/services/[slug]` and `/industries/[slug]` as real, server-rendered tab-state URLs.** Clicking a tab swaps the panel on the client and updates the URL. Every existing deep link, `origin_path`, the API allow-list, the CI smoke test, the sitemap and hreflang then keep working, with no redirects and no `?tab=` (query strings index poorly and break `localeAlternates`).

1. **Unify the data sources (risk: low).** Expertise tabs read only `collections.services.entries` (`shortTitle ?? title`). Stop using `home.expertise.areas` in the header. Industries tabs read `collections.industries.entries`. The 10-sector question is listed below. Could break: the Arabic overlay merges by index/key (`content/index.ts`), so verify `site.ar.ts` has matching entries.
2. **Build `components/collection/practice-hub.tsx`, a server wrapper plus a client `PracticeTabs` (risk: med).**
   - Props: `area`, `entries` (each panel's content serialized), `active: slug | null`.
   - Markup:
     - `role="tablist"` with `aria-label` set to the collection title.
     - Each tab is `<a href={localePath('/services/'+slug)} role="tab" id="tab-{slug}" aria-selected aria-controls="panel-{slug}" tabIndex={selected?0:-1}>`.
     - One `role="tabpanel" aria-labelledby` panel.
   - Behaviour:
     - Roving tabindex. Arrow keys move focus and follow `dir` (reverse them in RTL). Home and End jump to the ends.
     - Selection is manual: Enter, Space or click activates a tab.
     - On click, `preventDefault`, then `history.pushState` to the slug URL (supported, `node_modules/next/dist/docs/01-app/01-getting-started/04-linking-and-navigating.md:344-348`), then update `document.title`.
     - Read the active slug from `usePathname()` so Back and Forward re-sync.
     - Without JS, the `href` does a normal navigation.
   - The panel holds the EntryDetail body: sections, capabilities, a contact CTA with `contactHref({service, from:'/services/'+slug})`, and JSON-LD only for the server-rendered active slug.
   - Could break: the single-`h1` rule (`pages.spec.ts`), so keep the panel heading at `h2`. Also axe checks and `ViewTransition` names (`entryMorphName`).
3. **Swap in the hub on the existing routes (risk: med).**
   - `app/services/page.tsx` renders `<PracticeHub active={null}>`, with an "Overview" panel as the default. That keeps `/services` from duplicating `/services/core-hr`.
   - `app/services/[slug]/page.tsx` renders `<PracticeHub active={slug}>` and keeps `generateStaticParams`, `generateMetadata` and canonical.
   - Do the same for industries.
   - Retire `ExpertiseShowcase` and `CollectionIndex` on these two pages. `EntryDetail` stays for case-studies and insights.
   - Could break: `motion.spec.ts` tests 4 and 6, and budgets for `/services/core-hr`. All panel data ships to the client, so re-measure JS size.
4. **Make the header nav plain links (risk: low).**
   - Remove `dropdown` from `site.ts:57-58` and the `NavItem` type.
   - Delete `NavDropdowns` and the dropdown branch (`nav-links.tsx:9-18,40-62,88-156`), the mobile disclosure (`mobile-menu.tsx:31,78-79,96-124`), `dropdowns` and the dead `allLabelTemplate` (`site-header.tsx:188-199,272-275,293`), and the `ui.nav.openSubmenu`, `closeSubmenu` and `allLabel` strings (`site.ts:1396-1398` plus the AR equivalents).
   - Keep `aria-current` with prefix matching (`nav-links.tsx:67`) so Expertise stays highlighted on `/services/*`.
   - Search entries (`site-header.tsx:226-237`) still work as they are.
5. **Industries page (risk: med):** either fold `Industries3D` into the hub as the panel visual, or remove it, depending on the decision below. Drop the duplicate `<select>`, or keep it as the mobile-only control with the tablist hidden below `sm` (one control visible at a time).
6. **Update the tests (risk: low).**
   - `motion.spec.ts` test 4: change the selector from `#active-service` to `[role=tabpanel]`.
   - `motion.spec.ts` test 6: click `role=tab` "Payroll", assert the URL is `/services/payroll`, `aria-selected=true`, and `h2` text. Replace the morph assertion, or drop it if the morph is retired.
   - `motion.spec.ts:12`: keep (home cards).
   - Add a new tabs spec covering: keyboard arrows (LTR and RTL), Back button resyncing the tab, a direct load of `/services/payroll` preselecting Payroll, `/ar/services/payroll`, and no-JS following the `href`.
   - `i18n.spec.ts:199-203`: keep, but the `h1` may change.
   - `service-interest.spec.ts` and staff/CI: no change if the panel CTA keeps the `contactHref` format.
7. **Lower-priority fixes:**
   - Remove the unused `collectionLabels` destructure in `app/services/[slug]/page.tsx:98` and `industries/[slug]/page.tsx:156`.
   - The assistant `entryRoute` (`site-navigator.ts:176-177`) needs no change.

### Needs owner decision
- **Industries list:** which set becomes the tabs? The 3 collection entries (each with a URL and content), the 10 sectors in `home.industries.names` (no slugs or content yet, Arabic needed), or both merged? The 10-sector option needs new slugs, copy and an `inquiry`-neutral contact `from`.
- **Default `/services` and `/industries` view:** an "Overview" tab (recommended for SEO), or open on the first item, with `/services/core-hr` canonicalised to `/services`?
- **Keep the card-to-heading view-transition morph**, which `motion.spec.ts` test 6 covers? Or accept an in-page panel swap animation instead?

## 5-ui UI consistency

### Findings

**Buttons: 4 different primary-CTA looks, plus about 14 pill or chip variants**
- **Glossy "Signature" primary.** The same gradient and shadow literal (`linear-gradient(175deg,#138cff,#005dcc 34%,#003d95 68%,#066bd8)` + `inset 0 1px 4px #9deaffb5…`) is copied five times: app/homepage.css:22-25 (home `.sig-cta-pill`, header CTA, home form submit), app/about/about.css:47-48 (`.abt-cta`), app/careers/careers.css:30-31 (`.car-cta`), app/insights/insights.css:78-79 (`.ins-cta`) and app/globals.css:1223 (header CTA on `.sig-page`). Hover is also repeated: about.css:49, careers.css:32, insights.css:80.
- **Base `.sig-cta-pill`** (app/globals.css:921-940) is a different gradient (`180deg #0074E8→#0058BD`). Because of that, the header CTA (components/site-header.tsx:125) looks glossy on Home and the 4 sig pages, and flat-gradient on Services, Industries, Contact, legal, detail and 404 pages.
- **Flat `bg-action` pill**, written as one-off Tailwind strings:
  - components/ui.tsx:7-8 (`ButtonLink` primary)
  - components/contact/inquiry-form.tsx:292 and :671 (`px-8 py-3 min-h-12`)
  - components/careers/apply-dialog.tsx:115 and :171
  - app/admin/login/page.tsx:16 (`px-5`, no shadow)
  - components/admin/staff-inbox.tsx:141, 400, 409
  - app/globals.css:770 `.practice-action` and :731 `.sector-contact`. These two are the same button under two names.
- **`rounded-xl` (non-pill) primaries in the assistant:** components/assistant/chat-view.tsx:231 and :350. The admin search submit uses `rounded-control` (components/admin/staff-inbox.tsx:220).
- **Ghost/secondary, 5 versions:**
  - `.sig-ghost-pill` (globals.css:1194)
  - `.abt-ghost` (about.css:50)
  - `.ins-ghost` (insights.css:81, the same as abt-ghost except border alpha .55 vs .6)
  - `ButtonLink` secondary `glass squircle` (ui.tsx:10)
  - hairline outline buttons (apply-dialog.tsx:174, staff-inbox.tsx:171, 362, 436)
- **Filter/tab chips, 7 versions:** `.cs-filter` (case-studies.css:56), `.ins-topic-btn` (insights.css:46), `.car-cat` (careers.css:130, **min-height 40px**), `.topic-choices button` (globals.css:803), `.sector-choices button` (:723), `.blueprint-menu button` (:777), and admin view tabs (staff-inbox.tsx:200).
- **Sizes drift.**
  - Min-height: 42px (homepage.css:20 `.skyline-actions a`), 40px (site-header.tsx:125 `min-h-10`, careers.css:130), and 44/48px elsewhere.
  - Font size: fixed `.9rem` on home vs `clamp(.82–.86rem, .86–.95vw, .95–1rem)` on about.css:47, careers.css:30 and insights.css:78.
  - Padding: from `.5rem 1.4rem` to `.62rem 1.2rem`.
- **Focus ring.** `outline:2px solid #56B8FF; outline-offset:3px` is copied 6 times: globals.css:937 and :1197, about.css:53, careers.css:33, insights.css:83, case-studies.css:63. `--color-focus` already holds this value (globals.css:32).

**Heading scale: no shared scale in use**
- **h1, max size on desktop:**
  - home 3.75rem (homepage.css:16)
  - case studies 3.6rem (case-studies.css:38)
  - insights 3.6rem (insights.css:42)
  - careers 3.2rem (careers.css:25)
  - about 2.8rem (about.css:42)
  - Services/Industries/Contact `.practice-heading h1`: 4.9rem, then 4.2rem at ≥1000px (globals.css:760 and :885). The same rule is set twice.
  - detail, legal and 404 `.inner-title`: 5rem (globals.css:676-684)
  - admin `.type-section`: 3.25rem (app/admin/login/page.tsx:11)
- **Section h2:**
  - about.css:90 2.2rem; careers.css:76 2.1rem and :78 2.25rem; insights.css:71 2.1rem and :92 1.8rem; about.css:168 1.8rem
  - home journey and delivery: arbitrary `text-[clamp(1.9rem,3.4vw,2.6rem)]` (components/home/journey-interactive.tsx:37, components/home/global-delivery.tsx:20)
  - home contact band h2: picks up `.practice-heading > h2` at up to 4.9rem (components/contact/discovery.tsx:27 via globals.css:760). That is about 2x its sibling sections.
  - detail and legal: Tailwind `text-2xl md:text-3xl` (components/collection/entry-detail.tsx:80, components/legal-page.tsx:36)
- **Dead type classes:** `.type-hero`, `.type-display` and `.type-statement` (globals.css:113-131) have no usages. `.sig-h1` (globals.css:900-911) is unused; only `.sig-h1-accent` is used.
- **Eyebrow/kicker, 8 versions:**
  - `.sig-eyebrow` (globals.css:1191)
  - `.abt-eyebrow` (about.css:18)
  - `.car-eyebrow` (careers.css:18, the same as abt except clamp ±.02rem)
  - `.cs-eyebrow` (case-studies.css:35)
  - `.ins-eyebrow` and `.ins-kicker` (insights.css:20, 41, 70)
  - `.inner-kicker` (globals.css:667)
  - `.practice-label`, monospace (globals.css:758)
  - `Eyebrow` glass pill (ui.tsx:34)

**Containers and spacing**
- **Content wrap width:**
  - `.site-container` = 1280px + 64px gutters (globals.css:99-109; `--container-site` :47)
  - home: 84.5%/1490, 85.5%/1500, 91%/1590, 95%/1640, 93%/1560 (homepage.css:15, 30, 40, 45, 63)
  - about: `--wrap` 89%/1480 (about.css:5)
  - careers: 88%/1480 (careers.css:5)
  - insights: 87%/1460 (insights.css:5)
  - case studies: 89.5%/1500 (case-studies.css:34, 53, 139)
  - closing bands: 94%/1560 (about.css:151) and 94%/1580 (careers.css:172)
- **Header max-width:**
  - 1740px on home and sig pages. Both selectors set the same thing: homepage.css:10 and globals.css:1222.
  - 1480px at ≥1280 elsewhere (globals.css:1109)
  - so the header jumps width between page families.
- **Page tokens:** `--navy:#021426` and `--edge` are redeclared in 5 page roots (homepage.css:2, about.css:3, careers.css:3, case-studies.css:3, insights.css:3). The page background is `#021426` on home/sig pages (homepage.css:8, globals.css:1220) and `#081321` elsewhere (`--color-bg`, globals.css:15).
- **Section rhythm:**
  - sig pages use `margin: clamp(.4rem,.8vw,.9rem)` through `clamp(2rem,3vw,3rem)` (about.css:71, 167; insights.css:54, 90, 134).
  - practice pages use `padding-block: clamp(2rem,4vw,4.2rem) clamp(4rem,7vw,7rem)` (globals.css:755).
  - inner hero: `clamp(2.5rem,5vw,5.5rem)` (:666).
- **Conflicting duplicate rules:**
  - `.sector-explorer` radius: 1.4rem (globals.css:721) vs 1rem (:798)
  - `.sector-detail` padding: 33% (:730) vs 31% (:799)
  - `.sector-choices button[aria-pressed]`: :729 vs :780
- **Hard-coded hex:** `#EAF2FF`/`#56B8FF` appear 39 times in TSX and 13 times in globals.css, instead of `text-ink`/`--color-focus` (for example components/site-footer.tsx:23, components/home/journey-interactive.tsx:61).
- **Dead component:** components/practice-collection.tsx is not imported anywhere. Its CSS (`.topic-choices`, `.brief-*`) is dead too.
- **No visual regression tests:** tests/e2e has no `toHaveScreenshot`, so a change to the approved looks would not be caught automatically.

### Proposed changes
1. **Add tokens to `@theme`/`:root` in globals.css (no consumers yet).** Risk: low; nothing changes visually.
   - Colors: `--color-navy:#021426`, `--color-edge:rgb(86 170 255/.36)`
   - Glossy CTA: `--grad-cta` (the 175deg literal), `--shadow-cta`, `--shadow-cta-hover`
   - Sizing: `--btn-h:44px`, `--btn-px:1.3rem`, `--btn-fs:clamp(.84rem,.9vw,.98rem)`, `--focus-ring:2px solid var(--color-focus)`
   - Widths: `--wrap-sig:min(88%,1480px)`, `--wrap-band:min(94%,1560px)`
   - Type scale: `--fs-h1:clamp(2.2rem,3vw,3.6rem)`, `--fs-h2:clamp(1.45rem,1.9vw,2.2rem)`, `--fs-h3:clamp(1.05rem,1.3vw,1.45rem)`, `--fs-eyebrow:clamp(.66rem,.74vw,.82rem)`
2. **Add 3 button classes in `@layer components`:**
   - `.btn-primary`: the glossy look, the same values as `.abt-cta`/`.car-cta`/`.ins-cta`
   - `.btn-ghost`: = `.abt-ghost`
   - `.btn-chip`: = `.cs-filter`/`.ins-topic-btn`, using `[aria-pressed=true]`

   Then point `.abt-cta, .car-cta, .ins-cta` and the homepage.css:22 selector at those token values, keeping the old class names as aliases. Risk: low. Values are copied exactly, so only rounding differences can appear (for example `.skyline-actions a` keeps its own 42px and .9rem).
3. **Change the base `.sig-cta-pill` (globals.css:921) to the glossy tokens,** then delete the overrides at homepage.css:22 and globals.css:1223. Risk: med. The header CTA on Services, Industries, Contact, legal and detail pages changes from flat-gradient to glossy, and so do the mobile menu (components/mobile-menu.tsx:138) and the journey CTA. This is the intended unification but needs a visual check.
4. **Make `ButtonLink` primary/secondary (components/ui.tsx:6-11) render `btn-primary`/`btn-ghost`,** then replace the inline `bg-action` pills in inquiry-form, apply-dialog, the admin pages, `.practice-action` and `.sector-contact`. Risk: med. The form submit, 404 and legal CTAs move from flat `#0066CC` to the gradient. Check axe contrast for white text on `#138cff` at the top stop (about 3.6:1 at the 175deg highlight). Keep the assistant's `rounded-xl` buttons for now (that belongs to Area 6).
5. **Normalize the remaining chips to `.btn-chip`:** raise `.car-cat` to 44px (careers.css:130) and the header CTA from `min-h-10` to 44px. Risk: low/med; the careers filter row and the header get about 4px taller.
6. **Type scale:**
   - Set sig-page h1s to `--fs-h1`: about grows from 2.8 to 3.6rem, careers from 3.2 to 3.6rem.
   - Cap `.inner-title` and `.practice-heading h1` at 3.6–4rem.
   - Set the home contact band h2 to `--fs-h2` with a `.discovery-band .practice-heading > h2` rule.
   - Replace the arbitrary `text-[clamp(...)]` in journey-interactive.tsx:37 and global-delivery.tsx:20.

   Risk: med–high. These visibly change the approved hero compositions, especially the about hero copy column at `max-width:min(33rem,39%)` (about.css:41), so do them page by page with screenshots.
7. **Collapse the eyebrows** into `.sig-eyebrow` plus a `-line` modifier, keeping the `.practice-label` mono variant. Risk: low–med; the about/careers letter size shifts by ±.02rem.
8. **Replace `--navy`/`--edge` in the page roots** with the global tokens. Risk: low.
9. **Merge the duplicate rules** at globals.css:721/798, 730/799, 729/780 and 760/885, keeping the later (winning) values so nothing renders differently. Risk: low.
10. **Delete dead CSS and components:** `.type-hero/.type-display/.type-statement`, `.sig-h1`, `.sig-card-mini/.sig-card-arrow`, `.hero-transparent-text`, and `components/practice-collection.tsx` with its CSS. Keep `.type-section`, which admin uses. Risk: low after a grep and the e2e run.

Migration order: 1 → 9 → 8 → 2 → 10 → 5 → 7 → 3 → 4 → 6. Do each step as its own commit from tag `checkpoint/pre-site-audit`, and add Playwright `toHaveScreenshot` baselines for home, the 4 sig pages, /services, /contact and one detail page before step 3.

### Needs owner decision
- Should the glossy Signature CTA become the single primary button on **every** page, including forms, admin and the 404 page, or should flat `bg-action` stay for forms and admin?
- Should Services, Industries, Contact, legal and detail pages move to the sig-page shell (`#021426` background, 1740px header, ~1480px wrap)? Or should the two page families keep different widths?
- What should the target h1 size be: the about/careers scale (≈2.8–3.2rem), the case studies/insights scale (3.6rem), or the larger detail/practice scale (4.2–5rem)?
- Is `components/practice-collection.tsx` meant to come back as part of the Industries single-page work (Area 4), or can it be deleted?

## 6-assistant AI assistant

## AREA 6: AI assistant

### Findings
- **It is not an LLM. It is a rule-based keyword and fuzzy matcher.** `lib/assistant/site-navigator.ts:1-9` and `:56-77` do token matching with Levenshtein distance 1 or 2 and Arabic prefix stripping, then `:291-330` scores a fixed list of intents. Every answer is built from `content/site.ts` and `site.ar.ts` through `siteFor(locale)`.
- **It needs no environment variables or API keys and works fully offline.** No model or network is involved (`route.ts:7-11`). The e2e test checks that the page makes no Google or Gemini requests and never uses the microphone (`tests/e2e/assistant.spec.ts:36-51`). Lead capture is the only part that touches the backend: it posts to `/api/v1/inquiries` through `submitInquiry` (`chat-view.tsx:279-293`), so chat leads depend on the Spring API and its SMTP outbox (AREA 7).
- **Labels promise "AI" while the panel says it is not.** The launcher's accessible name is "Ask Cloud Vantage AI Assistant" (`content/site.ts:1474`, Arabic `site.ar.ts:1145` "المساعد الذكي"), and the loading text says "Thinking..." (`site.ts:1492`). The panel itself says "Site guide" and "not sent to any outside AI service" (`site.ts:1477,1480`).
- **Error handling is good.** The request body is capped at 8 KB (`route.ts:18-37`), the question at 500 characters (`:61`), and errors come back as visitor-friendly localized messages (`:12-15`). The client falls back to `ui.errorGeneric` (`chat-view.tsx:100-103`).
- **No streaming.** Answers return as one JSON response. That is fine for a deterministic matcher.
- **No rate limiting.** The route has none, and `proxy.ts:81` excludes `/api`. Each request rebuilds every intent (`site-navigator.ts:300`, `intentsFor` at `:168`), so the cost is CPU only. Exposure is low.
- **Prompt injection does not apply because there is no model.** Links in message text are restricted to `/` paths and `https:` URLs; other schemes are dropped (`chat-view.tsx:35-41`). The server never logs or stores what visitors type (`route.ts:39-67`). Personal data leaves the browser only through the lead form, after explicit consent (`chat-view.tsx:271-275`). That transcript includes the page path and the full conversation (`:49-56`), so anything typed into the chat goes to the team mailbox. This is disclosed at `site.ts:1502`.
- **Several accessibility problems:**
  - The panel is marked as a modal (`aria-modal="true"`, `assistant-panel.tsx:195`), but the rest of the page is not made inert and there is no backdrop. The focus trap relies only on the Tab key (`:174-189`).
  - The whole scrolling area is a live region (`chat-view.tsx:150`), so the lead form, the suggestion buttons and the user's own messages are all read out. The correct role for a chat log is `role="log"`.
  - The question field is disabled while an answer loads (`:222`), which drops keyboard focus each turn. It is put back afterwards (`:106`), so screen readers hear focus jump.
  - The Escape key handler sits on `window` (`assistant-panel.tsx:163-170`) and can fire alongside other open dialogs, such as the leader modal or the apply dialog.
  - Text sizes of 10–11px appear at `assistant-panel.tsx:207,224` and `chat-view.tsx:137`.
- **Mobile:**
  - The question field uses 14px text (`text-sm`, `chat-view.tsx:225`), so iOS Safari zooms in when it is tapped.
  - The panel has a fixed 580px height with `max-h-[84dvh]` (`assistant-panel.tsx:199`) and sits above the launcher. Nothing handles the on-screen keyboard, and there is no full-screen sheet on small screens.
- **RTL:**
  - The arrow on navigation cards is not flipped (`chat-view.tsx:139`), unlike the arrows at `:176` and `:209`.
  - Everything else uses direction-aware layout. Phone numbers and emails are kept left-to-right (`site-navigator.ts:163`).
- **Theme does not match Signature Blue.** The colour tokens are shared (`globals.css:18-36`), but the shapes are not:
  - The site's buttons are pills (`rounded-full`, `components/ui.tsx:8`); the assistant's send, lead and suggestion buttons use `rounded-xl` (`chat-view.tsx:174,231,350`).
  - The cards do not use the site's `sig-glass-card` style or its hover arrow (`globals.css:941-985`).
  - The header badge is a plain square chip (`assistant-panel.tsx:207`).
- **Answers that went stale or are too shallow after the redesigns:**
  - The leadership answer links to `/about` (`site-navigator.ts:259`), but the section is at `/about#leadership` (`app/about/page.tsx:146`).
  - Case studies and insights only link to their listing pages (`:231,242`). Detail pages exist for all case studies (`app/case-studies/[slug]/page.tsx:12`) and for insights that have content (`app/insights/[slug]/page.tsx:12`), but no intent covers individual entries.
  - Industry links use `/industries/{slug}` (`:176-177,199`). These will break or need an anchor if requirement 4 replaces industry pages with tabs.
  - The offices answer links to `/contact` (`:267`). Offices are listed in `components/contact/discovery.tsx:31`, with no anchor to jump to.
  - The careers answer reads the live job list (`site.careers.openings`, `:205,250`), so it stays current.
- **Brittle test.** It finds answers by a styling class (`.rounded-es-xs`, `assistant.spec.ts:82`), so any visual restyle breaks it.

### Proposed changes
1. **Make the labels honest.** Change the launcher name to "Ask Cloud Vantage – site guide" (with the Arabic equivalent) and "Thinking..." to "Finding the right page…". Update `assistant.spec.ts:23` together with it, because the test looks the button up by that label. Risk: low. Could break: the e2e locators, and the WCAG 2.5.3 rule that the accessible name must start with the visible text.
2. **Fix accessibility.**
   - Use `role="log"` with `aria-live="polite"` on a wrapper around the messages only, outside the suggestions and lead form.
   - Keep the question field enabled while loading and just block sending (`readOnly` or an `isLoading` guard).
   - Put the Escape handler on the panel instead of `window`.
   - Either make the page behind it inert (`inert` on `main`, header and footer while open) or drop `aria-modal` and treat the panel as a non-modal window.
   - Raise the 10–11px text to at least 12px.

   Risk: med. Could break: the focus-trap test (`assistant.spec.ts:97-104`), and Escape behaviour inside the lead form.
3. **Mobile.**
   - On screens under 640px, open the panel as a full-height bottom sheet (`inset-x-0 bottom-0 h-[100dvh]` with `rounded-t-card`) and hide the launcher while it is open.
   - Make the question field 16px on mobile.

   Risk: low–med. Could break: the open animation (`globals.css:623-628`).
4. **Bring it into the Signature Blue theme.**
   - Pill-shaped send and lead buttons, reusing the `ui.tsx` primary styles.
   - Navigation cards restyled as small `sig-glass-card` cards with a `sig-card-arrow` that flips in RTL.
   - A pill-shaped badge, a blue-glow header line, and a reduced-motion-safe entrance.

   At the same time, change the test to find replies with `data-role="reply"` instead of a styling class. Risk: low. Could break: the `.rounded-es-xs` locator and axe contrast checks on the glass background.
5. **Refresh the content and routes.**
   - Leadership link becomes `/about#leadership`; offices link becomes `/contact#offices` (add that id in `discovery.tsx`).
   - Add one intent per case study and per insight. Insights link to their detail page if it has content, otherwise to the listing anchor. Use the existing `hasDetailPage` check.
   - Add an e2e test that every route the assistant returns resolves (return 200 or a working anchor).

   Risk: low. Could break: weaker matches if the new entry titles overlap existing keywords, so re-run the Tanglish and typo tests.
6. **Coordinate with requirement 4.** Generate industry links from one route helper shared with the new tabbed page, for example `/industries?tab=slug` or `#slug`. Risk: med. Could break: industry cards linking to removed routes.
7. **Small functional upgrades.**
   - Send the current page with each question so answers can be ranked for where the visitor is.
   - Keep the conversation for the browser session with `sessionStorage` (wrapped in try/catch).
   - Add "Start over" and "Copy reference" buttons.
   - Offer follow-up suggestion chips after each answer.

   Risk: low.
8. **Optional rate limit.** Add a lightweight in-memory limit per IP on `/api/assistant/chat`, for example 30 requests a minute. Risk: low–med. Could break: e2e runs that hit the route in quick succession, and a multi-instance deploy would make the in-memory limit unreliable. `proxy.ts:10` notes that the proxy must not work out client IPs, so this would have to go in the route itself.

### Needs owner decision
- Keep the in-house matcher, which is private, free and needs no keys, or add a real LLM backend? An LLM needs an API key, a privacy notice and CSP changes, and the existing security-header test (`assistant.spec.ts:106-112`) would no longer hold.
- Should the product be called "AI Assistant" at all, given that it is a rule-based site guide?
- What URL scheme will the new Enterprise/Industries tabs use, so the assistant can link to them?

## 7a-admin Admin login and panel (frontend)

### Findings
1. **Admin login does not work locally because SSO is not set up.** `api/.env.local` sets only `DB_URL`, `DB_USERNAME` and `DB_PASSWORD`. No `STAFF_OIDC_*` value is set anywhere outside `playwright.staff.config.ts:186-193`, and `application.properties:77-79` defaults them to empty. Because of that, `StaffSso.configured()` (`StaffSso.java:60-62`) returns false. `GET /api/v1/auth/login` then redirects to `/admin/login?error=setup` (`StaffInboxController.java:43-46`), so the user sees "Company sign-in hasn't been configured yet" (`app/admin/login/page.tsx:12-13`). Separately, no `oauth2Login` is registered (`StaffSecurityConfiguration.java:76-91`), so every `/api/v1/admin/**` call returns 401. This is configuration, not a code bug. There is no password login by design, because the page only offers company SSO.
2. **A secure cookie on any non-localhost http host causes a sign-in loop.** `server.servlet.session.cookie.secure=${STAFF_COOKIE_SECURE:true}` (`application.properties:94`). `proxy.ts:77-78` explicitly supports http preview hosts (`SITE_INDEXABLE=false` + `http://`). On such a host the browser drops `CVS_STAFF_SESSION`, the OAuth state is lost, and the user lands on `/admin?error=signin`. Retrying repeats the same failure.
3. **The redirect URI is tied to one host.** It defaults to `http://localhost:3050/...` (`application.properties:81`). Any other host or port (QA `:3100`, staging, production) fails at the IdP with `redirect_uri mismatch` unless `STAFF_OIDC_REDIRECT_URI` is set and registered.
4. **An unreachable IdP shows a raw 500 page.** Discovery runs lazily (`StaffSso.java:77`). If it throws, the OAuth2 redirect filter returns a 500 page instead of a friendly message. The same thing happens when the API is down: the `/api/v1/auth/login` link (`login/page.tsx:16`, `staff-inbox.tsx:140`) hits the Next rewrite (`next.config` rewrites, `/api/v1/:path*`) and returns a 500/502 page.
5. **Sign-in errors are split across two pages.** The failure handler redirects to `/admin?error=forbidden|signin` (`StaffSecurityConfiguration.java:86-89`), which `staff-inbox.tsx:78-80` renders. `/admin/login` only understands `error=setup` (`login/page.tsx:8`). That gives two sign-in UIs with different copy. `/admin/login` also never checks for an existing session. The Employee Corner links to `/admin/login` (`components/employee-corner.tsx:48`).
6. **The routing between site, proxy and API is sound.** The proxy matcher excludes `/api` (`proxy.ts:102`), and `connect-src 'self'` covers same-origin fetches. CORS is disabled on the staff chain (`StaffSecurityConfiguration.java:51`), which is correct for same-origin. CSRF uses SPA double-submit, and the `XSRF-TOKEN` cookie is issued by `/me` (`StaffInboxController.java:53-54`; `client.ts:8-22`). Relative redirects are on (`application.properties:98`). I found no CSP, CORS or redirect-loop defect in code.
7. **Contact inquiries and Careers applications are both stored and both shown, but applications are manager-only.** Inquiries use `/admin/inquiries` (`staff-inbox.tsx:94`). Applications use `/admin/applications` (`application-inbox.tsx:23`), but the "Career applications" tab only renders for `me.manager` (`staff-inbox.tsx:177-184`) and the API enforces `hasRole("MANAGER")` (`StaffSecurityConfiguration.java:62`). Ordinary staff never see Careers submissions (the test asserts this at `tests/staff/staff-inbox.spec.ts:135`).
8. **The applications inbox is much weaker than the inquiry inbox.**
   - No search, filter or count: the list endpoint takes only `page` (`ApplicationInboxController.java:29-40`).
   - No audit trail: status changes record no actor (`:42-48`), whereas inquiries write `inquiry_activity` (V2 migration, lines 32-42).
   - No email-delivery status is shown.
   - Dates use `toLocaleString()` (`application-inbox.tsx:49`) instead of the inbox's `en-GB` formatter (`staff-inbox.tsx:52-53`).
   - The pagination buttons are unstyled and lack `min-h-11` (`application-inbox.tsx:62-64`).
9. **No profile or settings feature exists.**
   - `Me` contains only subject, name, email and manager (`StaffInboxController.java:26`).
   - `staff_member` has no preference columns (V2 migration, lines 19-26).
   - There is no settings UI in `components/admin`.
   - Notification recipients are fixed by environment: `INQUIRY_MAIL_TO` (`application.properties:50`) and `CAREERS_MAIL_TO` (`:108`).
   - Password management is not applicable, because identity lives at the IdP.

### Proposed changes
1. **Configure local SSO with no code change** (risk: low). Add `STAFF_OIDC_ISSUER_URI=http://localhost:9400`, `STAFF_OIDC_CLIENT_ID`, `STAFF_OIDC_CLIENT_SECRET`, `STAFF_OIDC_REDIRECT_URI=http://localhost:3050/api/v1/auth/login/oauth2/code/staff` and `STAFF_COOKIE_SECURE=false` to `api/.env.local` (gitignored, `api/.gitignore:3`), and run `node tools/test-idp/server.mjs`. Production needs real IdP values per `DEPLOYMENT.md:310-319`. Could break: nothing; this is local only.
2. **Handle a missing IdP or API gracefully** (risk: low). In `StaffInboxController.login()`, call `sso.repository().findByRegistrationId("staff")` inside try/catch. On failure, redirect to `/admin/login?error=unavailable`. Could break: nothing beyond the login entry point.
3. **Use one sign-in page** (risk: med). Change the failure handler (`StaffSecurityConfiguration.java:89`) to redirect to `/admin/login?error=<code>`. Make `login/page.tsx` render `setup`, `unavailable`, `forbidden` and `signin`. In `staff-inbox.tsx`, replace the signed-out card (lines ~122-145) with `window.location.replace("/admin/login")`. Optionally, add a client check on `/admin/login` that calls `/api/v1/admin/me` and forwards to `/admin` on 200. Could break: `tests/staff/staff-inbox.spec.ts:80-90` assertions on the `/admin` signed-out text need updating.
4. **Warn at startup about insecure cookies** (risk: low). When `STAFF_COOKIE_SECURE=false` and the redirect URI is `https`, log a warning, and document the setting for http previews. Could break: nothing.
5. **Bring the applications inbox up to inquiry-inbox parity** (risk: med).
   - Add a V5 migration with an `application_activity` table (actor_subject FK `staff_member`, from/to, at).
   - Record the actor on status changes.
   - Add `q` (name, email, position) and `status` filters to the list.
   - Use the shared `formatTime`, give the pagination buttons `min-h-11`, and add a count badge to each section tab.

   Could break: application status tests at `staff-inbox.spec.ts:139-176`.
6. **Add Admin Profile Control (settings)** (risk: med).
   - DB: V5 migration with a `staff_preference` table. Columns: `subject` (PK, FK `staff_member`), `notify_inquiries` BOOL default 1, `notify_applications` BOOL default 0, `digest` ENUM('INSTANT','DAILY','OFF'), `time_zone` VARCHAR(64), `updated_at`.
   - API: `GET` and `POST /api/v1/admin/me/preferences` (ROLE_STAFF, CSRF). Expose `firstLoginAt` and `lastLoginAt` from `staff_member` in `Me`.
   - Notifications: change the outbox recipients to the configured env address plus opted-in staff emails.
   - UI: a "Settings" section in `staff-inbox.tsx` showing the read-only profile (name, email, role and last login, all IdP-managed), with a "Manage account / password at your company account" link, notification toggles and time zone.
   - Managers: add a read-only staff list using the existing `GET /admin/staff`.

   Could break: email recipients if the outbox change is wrong, so keep the env recipient as the guaranteed baseline.
7. **Phase-2 readiness** (risk: low). Reserve `ROLE_EDITOR` as a third claim value (`STAFF_OIDC_EDITOR_VALUES`) in `StaffSso.roleFor` and `StaffSecurityConfiguration`, so content editing can be gated separately from inbox roles. Schema work for content belongs to the CMS area.

### Needs owner decision
- Should ordinary staff (not only managers) see Careers applications, given that CVs contain personal data?
- Which IdP will production use (Entra, Okta or Google), and what are the group names? Should a local username/password fallback be added? The current design deliberately has none.
- Should staff opt in to email notifications individually, or stay on the fixed `INQUIRY_MAIL_TO` / `CAREERS_MAIL_TO` inboxes?

## 7b-backend Leads, SMTP and Phase 2 schema (API)

### Findings

**Persistence and notifications: both flows work end to end in code**
- Contact: `InquiryService.java:72-85` inserts the `inquiry` row and an `outbox_event` row (`INQUIRY_EMAIL_NOTIFY`) in one transaction. Idempotency and replay are handled at `:40-66`.
- Careers: `JobApplicationService.java:61-75` inserts `job_application` (CV as MEDIUMBLOB, `V3:20`) and an `outbox_event` row (`JOB_APPLICATION_NOTIFY`) in one transaction.
- `OutboxDispatcher.java:34-35` sends each event type to `SmtpConsumer.deliver` or `deliverApplication`. Both submission types persist and both queue an email.
- Admin visibility: inquiries come from `StaffInboxController.java:59-97`. Applications come from `ApplicationInboxController.java:30-62`, which is **manager only** (`StaffSecurityConfiguration.java:62`). The UI renders applications only for `me.manager` (`components/admin/staff-inbox.tsx:184`). Staff without the manager role never see careers submissions.
- `inquiry_activity` audits changes to inquiries (`V2:32-43`). Application status changes (`ApplicationInboxController.java:43-48`) have **no audit trail and no actor**.
- The careers endpoint skips CAPTCHA. Contact calls `captcha.verify` at `InquiryFacade.java:54`, but `JobApplicationService.submit` (`:44-83`) never does.

**SMTP configuration is incomplete**
- `application.properties:59-65` sets only timeouts. It has no `spring.mail.host/port/username/password`. Those come from the env vars `SPRING_MAIL_*` (`api/Dockerfile:53`, `DEPLOYMENT.md:103-106`).
- **`mail.smtp.auth`, `mail.smtp.starttls.enable` and `starttls.required` are set nowhere.** The documented target is Amazon SES on port 587 (`DEPLOYMENT.md:103-104`). Without STARTTLS, Jakarta Mail stays in plaintext, and SES rejects with "530 Must issue a STARTTLS command first".
- `classifyError` (`OutboxDispatcher.java:56-77`) has no case for 530, so that error is stored as the generic `DELIVERY_ERROR`.
- `api/.env.local` sets only `DB_URL`, `DB_USERNAME` and `DB_PASSWORD`. So `INQUIRY_MAIL_ENABLED` falls back to `false` (`application.properties:48`). `SmtpConsumer.java:70-73` / `:115-117` then only log, and the dispatcher marks the row **SENT** (`OutboxDispatcher.java:43`). The admin inbox shows "Sent" (`staff-inbox.tsx:52`, from `StaffInboxService.java:43-44`) when no email was sent.
- No way to verify SMTP exists: `management.health.mail.enabled=false` (`:32`), and there is no test-send endpoint. The only check is a startup guard in the `production` profile (`SmtpConsumer.java:52-66`), and it does not open a connection. `tools/smtp-sink.mjs` exists for local capture.
- The inquiry email has no Reply-To (`SmtpConsumer.java:91-103`). The application email does (`:138`).
- If `CAREERS_MAIL_TO` is empty, applications go to `INQUIRY_MAIL_TO` (`SmtpConsumer.java:119`). That falls back to `info@cloudvantagesolutions.com` (`application.properties:50`).
- `api/backend.log` and `api/backend_err.log` are 0 bytes, so there are no runtime errors to inspect.

**Admin auth is OIDC only**
- There are no passwords and no local users. `StaffSso.configured()` needs `STAFF_OIDC_ISSUER_URI` and `STAFF_OIDC_CLIENT_ID` (`StaffSso.java:60-62`), and neither is in `api/.env.local`.
- So `/api/v1/auth/login` always redirects to `/admin/login?error=setup` (`StaffInboxController.java:43-47`), and every admin API call is denied. **This is why admin login fails locally.** A local provider exists in `tools/test-idp/server.mjs`.
- Roles come from the IdP claim (`application.properties:84-86`, `StaffSecurityConfiguration.java:96-108`). The session cookie defaults to `Secure` (`:94`).

**Other**
- Job openings are kept twice: `application.properties:103-106` and `content/site.ts` `careers.openings`.
- `OutboxRepository.claim()` (`:79-94`) is used only by tests. `replayFailed` (`:101`) has no caller in the app.

### Proposed changes
1. **Low risk.** Add `spring.mail.properties.mail.smtp.auth=${SMTP_AUTH:true}`, `...starttls.enable=${SMTP_STARTTLS:true}` and `...starttls.required=${SMTP_STARTTLS_REQUIRED:false}`, and document `SMTP_STARTTLS_REQUIRED=true` for production. Could break: local smtp-sink if `required=true` is set there.
2. **Low risk.** Add `530` and "starttls" to `classifyError` → `TLS_REQUIRED`. Add Reply-To (the visitor's address) to the inquiry email. Could break: assertions in `SmtpConsumerTest`.
3. **Low risk.** Add a manager-only `POST /api/v1/admin/mail/test` that sends one message to the configured inbox and returns the classified result. Add an opt-in mail health indicator on management port 8081 only (`INQUIRY_MAIL_HEALTH=false` by default). Could break: nothing public.
4. **Medium risk.** V5: `ALTER outbox_event` to add `'SKIPPED'` to the status ENUM. Use it when mail is disabled, so the admin shows "Not sent (mail disabled)". Could break: the UI's `EMAIL_LABEL` type, `OutboxMonitor` counts, tests.
5. **Low risk.** V5: add `application_activity` (same shape as `inquiry_activity`) and a `row_version` column on `job_application`. Record the actor on status changes. Additive.
6. **Low risk.** Add CAPTCHA verification to careers, using the same `CaptchaVerifier` (a no-op when not configured).
7. **Low risk, Phase 2 readiness.** V6, additive only, with nothing reading these tables yet:
   - `admin_profile(subject PK FK staff_member, preferred_locale ENUM('en','ar'), timezone, notify_inquiries BOOL, notify_applications BOOL, display_name_override, row_version, updated_at)`
   - `content_entry(id, section_key VARCHAR(60), locale CHAR(2), version INT, status ENUM('DRAFT','PUBLISHED','ARCHIVED'), body JSON, schema_version SMALLINT, checksum BINARY(32), created_by FK, created_at, published_by, published_at, UNIQUE(section_key,locale,version), KEY(section_key,locale,status))`. `section_key` = the keys in `content/index.ts:12-34` (home, about, careers, careersPage…). For `ar`, the body is a partial overlay merged the same way as `site.ar.ts`.
   - `content_published(section_key, locale, entry_id FK, row_version, PK(section_key,locale))`, so publish and rollback are one atomic pointer swap.
   - `media_asset(id, public_id BINARY(16), storage_key, filename, content_type, byte_size, width, height, alt_en, alt_ar, sha256 UNIQUE, uploaded_by, created_at, deleted_at)`
   - `admin_audit_log(id, actor_subject FK, action VARCHAR(40), entity_type, entity_id, detail JSON, created_at)`, append-only.
   - Later (V7): `job_opening(slug PK, title_en, title_ar, status, sort_order)` to replace `careers.jobs.*`.
8. **Medium risk.** API under `/api/v1/admin/**` (already covered by the staff chain; add matchers before line 63):
   - `GET/PUT /profile`
   - `GET /content` (list)
   - `GET/PUT /content/{section}/{locale}/draft`, with `If-Match` on version
   - `POST .../publish` (MANAGER)
   - `POST .../rollback/{version}`
   - `GET .../history`
   - `POST/GET/DELETE /media`
   - `GET /audit` (MANAGER)
   - Public: `GET /api/v1/public/content/{section}?locale=` with ETag. This touches `common/SecurityConfiguration.java:55`, so it is medium risk.
   - Validate bodies against a JSON Schema generated from `site.ts` types.
9. **Medium risk.** A Next loader reads published content with ISR and falls back to `site.ts` when the DB is empty or unreachable. Current behaviour stays the same until something is published. Could break: build-time API dependency, Arabic merge.

### Needs owner decision
- Which SMTP provider (SES on 587, or another), and the real `INQUIRY_MAIL_FROM`, `INQUIRY_MAIL_TO` and `CAREERS_MAIL_TO` addresses?
- Should admin sign-in stay company SSO (and if so, which IdP: Entra, Okta or Google), or do you want a local username and password admin? The second needs a new `admin_user` table with password hashes and MFA, which is a significant change to the security design.
- Should non-manager staff see careers applications? CVs are personal data.
- Content granularity: one JSON document per section (proposed), or one row per leaf key?
- Media storage: database BLOB or object storage (S3)? Also, how long should CVs be kept? Today they are stored forever.

## 8a-perf Visuals and performance

### Findings

**Images**
- All page art is **raw `<img>`** with one fixed file and no `srcset`. Examples: `components/home/skyline-hero.tsx:11-12`, `app/about/page.tsx:42,136`, `app/careers/page.tsx:68`, `components/case-studies/case-hero.tsx:15`, `components/case-studies/case-explorer.tsx:81`, `components/insights/insights-board.tsx:73,100,146`, `components/home/ServiceCardsGrid.tsx:60`, `global-delivery.tsx:16`, `journey-interactive.tsx:81`. `next/image` is used only for the logo, leader photos, `page-intro.tsx:35` and `collection-index.tsx:68`.
- **The mockup crops are below 1x on desktop.** Sizes were measured with sharp. Rendered sizes come from the CSS:
  - `homepage/hero.webp` is 1671×430. It is drawn at full width × `clamp(22rem,26vw,33rem)` with `scale(1.06)` (`app/homepage.css:11-13,125`). At a 1920px viewport that is about 2055 CSS px, so the image is stretched 1.23× at 1x and about 2.5× at 2x.
  - `homepage/hero.webp` cannot get sharper from repo material. Its only source is `docs/production-readiness/reference/homepage-reference.webp` at **1671×941**, and the crop already uses the full width.
  - `about/hero.webp` is 700×246. It covers about 1000×320 CSS px (`about.css:24-32`), so it is stretched about 1.4× at 1x.
  - `case-studies/skyline.webp` is 842×330. It is drawn at 54% width × 1.06 (`case-studies.css:21,26`), about 1100px at 1920.
  - Other crops: cards are 480×106, insight thumbnails 190×103, `featured-tiles` 856×229, the globes 622×280, 640×264 and 503×258, lifecycle 586×326, service art about 190–219×117, and cap art 110×80. Tilt hover adds another `scale(1.1–1.14)` (`case-studies.css:96`, `insights.css:121`, `homepage.css:159`).
  - Source mockups for the crops added in commit 2c6a5f4 (about, careers, case studies, insights) are not in the repo.
- **7 files in `public/` are never referenced (about 3.1 MB):** `architecture.webp`, `expertise-office-desk.jpg`, `hero-office-bg.jpg`, `insight-roi.jpg`, `journey-office-6rooms.jpg`, `why-laptop-office.jpg`, `hcm-cloud-core.svg`. The cap, case, service and insight files are used through template paths, so they are not dead.
- **Browser caching of images is not set up.**
  - `next.config.ts:95-97` sets only security headers, so `/images/*` reaches the browser with Next's default `max-age=0`.
  - The CDN table has no `/_next/image*` entry (`DEPLOYMENT.md:42-48`), so optimized images fall into the default "CachingDisabled" rule.

**JS and CSS** (from `.next-qa/diagnostics/route-bundle-stats.json`, gzipped by me)
- First-load JS is **153–159 KB gz on every route** (`/` 158.8, `/privacy` 153.1). About 115 KB of that is shared framework (70.0 + 45.4 KB chunks). All routes miss the 130 KB target in `budgets.spec.ts:44-47`; all pass the 170 KB hard cap.
- `0f7r1mc4_6cgv.js` (11.5 KB gz, loaded on every route) contains the live clock and the assistant panel. The assistant panel is imported statically (`assistant-launcher.tsx:5`); it is only mounted late (`created`). `SearchDialog` is also imported statically (`site-header.tsx:11`). There are no `next/dynamic` imports anywhere.
- **framer-motion is not used.** It is in `package.json:16` but has zero imports. `node_modules/@react-three` is left over and not in `package.json`.
- Global CSS chunk is 123.6 KB raw / 24.4 KB gz and blocks rendering on every route. Page CSS adds 4.3–5.8 KB gz each.
- Dead CSS in `globals.css` (no TSX uses these classes):
  - `.hero-float-card`, `.hero-bokeh-light`, `.hero-haze-drift`, `.hero-tether-beam` (436-470)
  - `.expertise-panel` (471-487)
  - `.photo-grade` (197)
  - `.hero-water-shimmer` (1051-1060)
  - `.cloud-core`, `.cloud-stats` (1070-1071)

**Animation cost**
- **Page-sized SVGs are repainted on every frame.** `.abt-waves`, `.car-waves`, `.cs-waves` and `.ins-waves` are `inset:0` over the whole page (`about.css:16`, `careers.css:16`) and animate `stroke-dashoffset` forever (`about.css:186-188`, `careers.css:195-196`, `case-studies.css:146`, `insights.css:157`).
- `.abt-wave-glow` animates the dash under a `drop-shadow` filter (`about.css:106,188`).
- Infinite `box-shadow` or `filter` keyframes (each one repaints):
  - `abt-node` (`about.css:189`)
  - `car-step-glow` (`careers.css:206`)
  - `cs-glow` (`case-studies.css:159`)
  - on every page: `assistant-pulse` (`globals.css:632`) and `robot-breathe` (`globals.css:1176,1184`)
- Infinite animations run off-screen too. The only pause is the global `data-motion-paused` switch (`globals.css:546-550`); nothing uses an IntersectionObserver or `document.hidden` to pause them.
- `.sig-glass-card` uses `backdrop-filter: blur(18px)` (`globals.css:947`) and is tilted per card. The homepage already turns the blur off for its cards (`homepage.css:153`); the case-study and insight grids keep it.

**LCP and fonts**
- The likely LCP image on each page has `fetchPriority="high"` (`skyline-hero.tsx:12`, `about:42`, `careers:68`, `case-hero:15`, `insights-board:73`). That part is fine.
- `await connection()` in `app/layout.tsx:56` renders every route on each request (nonce CSP), so HTML is never cached (`DEPLOYMENT.md:36`). Server time therefore adds directly to LCP.
- Inter variable font is 47 KB. The Arabic fonts are 4 weights of 33–35 KB each with `preload:false` (`layout.tsx:18-25`). An Arabic page using all 4 weights would load about 185 KB, above the 100 KB font budget, but the budget test covers English routes only.

**Budget test**
- `budgets.spec.ts:12` leaves out `/insights`, `/careers` and `/industries`, and checks English only.
- `maxImage ≤ 200 KB` (line 51) would fail if a single 3840w hero file were served without `srcset`.

### Proposed changes
1. **Delete the 7 unused `public/` images.**
   - Risk: low. Could break: external links or emails pointing to those files. `grep` shows no internal references.
2. **Calm the paint-heavy animations.**
   - Stop animating the page-wide `*-waves` dashes, or limit them to the hero.
   - Replace the `box-shadow` and `filter` keyframes with an opacity or transform animation on a pseudo-element glow.
   - Make `robot-breathe` a one-shot animation.
   - Expected: steadier scrolling at 60 fps and less main-thread paint, mainly on About and Careers and on low-end mobiles.
   - Risk: low. Could break: small visual differences.
3. **Pause infinite animations off-screen and in hidden tabs.** Use one IntersectionObserver plus `visibilitychange` that sets an attribute, reusing the existing `animation-play-state` rule.
   - Risk: low.
4. **Load the assistant panel and search dialog only when first opened** (`next/dynamic` or `import()` on click).
   - Expected: about 5–10 KB gz less JS on every route.
   - Risk: med. Could break: a short delay on first open, focus handoff, and assistant/search e2e tests.
5. **Remove `framer-motion` from `package.json` and prune `@react-three`.**
   - Risk: low. Bundle size does not change; it is install and dependency hygiene.
6. **Remove the dead `globals.css` rules listed above.**
   - Expected: about 1–3 KB gz of render-blocking CSS.
   - Risk: low. Could break: verify with the axe and visual e2e run.
7. **Add browser cache headers for `/images/*`** in `next.config.ts` `headers()`, for example `max-age=86400, stale-while-revalidate`. Use `immutable` only if file names include a hash.
   - Risk: low. Could break: replaced art stays stale until the cache expires, unless the file is renamed.
8. **Prepare the HD swap (only once new art exists).**
   - Ship 1x/2x WebP or AVIF through `<picture srcset sizes>`, or through `next/image`. If `next/image` is used, a `/_next/image*` CDN rule must be added.
   - Turn off the blur on the case-study and insight glass cards, as the homepage already does.
   - Risk: med. Could break: layout or art-direction crops (the `object-position` values tuned per breakpoint), and the 200 KB image budget.
9. **Update `budgets.spec.ts`.**
   - Add `/insights`, `/careers`, `/industries` and one Arabic route.
   - Make the 130 KB target match reality, or keep it as a warning only.
   - Risk: low.

**Images that need new source art** (no repo source is larger; the target is 2x at a 1920 desktop):
- `homepage/hero.webp`: **3840×990**
- `homepage/cloud.webp` (mobile): 1400×660
- `lifecycle`: 1280×712
- `homepage/globe`: 1080×554
- Service art (hr, talent, payroll, reporting): 440×240
- `case-studies/skyline`: **2200×860**
- Case-study cards: 960×212
- `insights/hero-globe`: 1280×528
- `featured-tiles`: 1712×458
- Insight thumbnails: 400×216
- `careers/hero-globe`: 1244×560
- `about/hero`: **2000×703**
- `cap-*`: 230×168

These are fine as they are: the logo, the OG image, and the leader portraits (626px, served through `next/image`).

### Needs owner decision
- Should HD art be new renders or exports of the mockups at 2x? AI upscaling the current crops risks blurry text and UI shapes.
- Keep per-request rendering for the nonce-based CSP, or move to static pages with a hash-based CSP? That decision is the biggest TTFB/LCP lever left.
- Accept about 155 KB gz as the JS baseline (React 19 and Next 16 alone are about 115 KB), or keep 130 KB as the target?
- Is it acceptable to reduce decorative motion (the wave dashes and pulsing glows) for performance?

## 8b-copy Copy quality

### Findings

**(a) Owner-sourced copy taken from the onrender site. Rewrites need the owner's OK.** Provenance comes from the comments at `content/site.ts:123-127`, `:397`, `:480`, `:571`, `:827`, `:1174` and `:4` (leaders).

1. `site.ts:410`: "the most reliable and preferred partner in Oracle's illustrious realm of HCM Cloud… prestigious headquarters… radiates commitment… amplify our global reach and prowess". This is shown on /about (`app/about/page.tsx:103`). It makes an unverifiable superlative claim and the tone is overblown. Suggested rewrite: "Cloud Vantage Solutions is an Oracle Partner focused on Oracle HCM Cloud, serving clients in the Middle East and the USA. Our registered office is in Madurai, and our offshore delivery centres in Madurai and Chennai, India, run our project work."
2. `site.ts:411`: "Unleashing the power… we facilitate organisations streamline… for unparalleled efficiency". The grammar is broken ("facilitate organisations streamline", "encompassing from employee Experience"). Suggested rewrite: "We help organisations simplify their HR processes on Oracle HCM Cloud, covering employee experience, HR and benefits, talent and recruiting, workforce management, HR analytics and payroll."
3. `site.ts:411-412`: paragraphs 2 and 3 repeat the same module list. `:412` repeats again at `:1143` and `:1151`. Suggestion: merge 2 and 3 into one paragraph.
4. `site.ts:414`: "Unlock the potential of innovation and discover the transformation with us." This is filler. Suggested rewrite: "Talk to us about your next Oracle HCM project."
5. `site.ts:427` and `:431`: "globally preeminent", "unrestrained commitment… unparalleled contentment within an ambiance of unbridled joy". This text is **not rendered**: `about.drivingForce` and `about.mission` have no consumers outside site.ts, and /about uses `aboutPage.vision/mission` at `:1134-1135`. Suggestion: remove it or replace it with the `:1134-1135` lines.
6. `site.ts:275`: "20+ Years of Oracle Cloud Mastery". This contradicts the facts: Oracle Fusion Cloud is younger than 20 years, and the 20+ years is the founder's career (`:91`). Suggested rewrite: "20+ Years of Oracle HCM Experience". (`home.why` is also not rendered, since it has no consumer.)
7. `site.ts:220`: "Years in operation", while `:182` says "Years of Experience". "In operation" implies the company is 20+ years old; `aboutPage.milestones` at `:1149` says only "Founded by industry veterans". Suggestion: use "Years of experience" everywhere. Note that `home.stats` appears unused, because pages read `trustStrip.stats`.
8. `site.ts:282`: "state-of-the-art… guarantees enterprise-grade… highly cost-effective, round-the-clock". Suggested rewrite: "Strategy and architecture are led from Madurai, with delivery and support teams in Chennai and Madurai working across client time zones." The "24/7" claim at `:283` and `:208` is unconfirmed.
9. `site.ts:276`: the text says "real estate, healthcare, and logistics", but the points at `:289` list Real Estate, Oil/Gas/Automotive and Pharmacy/Healthcare. The industries are inconsistent.
10. `site.ts:575`: "Precision-engineered cloud architecture." This is the /services H1. Suggested rewrite: "Oracle Fusion HCM services, module by module."
11. `site.ts:228`: "Comprehensive fusion solutions tailored to elevate your enterprise architecture." Suggested rewrite: "Six Oracle Fusion HCM practices, from Core HR to integrations and reporting."
12. `site.ts:588`: "unparalleled clarity… robust… seamless". Suggested rewrite: "…manage the workforce from hire to retire. Our functional consultants configure enterprise structures, position hierarchies and compliance rules, set up employee and manager self-service, and build guided journeys for everyday HR tasks."
13. `site.ts:610`: "integrate seamlessly with third-party banking networks". "Setup" is also misused as a verb. Suggested rewrite: "set up retroactive pay processes and build payment file integrations with your banks."
14. `site.ts:632`: "effortlessly… frictionless". Suggested rewrite: "…approval workflows and delegation rules keep manager decisions moving."
15. `site.ts:599`, `:621`, `:665`, `:676`, `:685` and `:687` contain unsupported metrics: "100% Redwood Compatible", "99.98% Calculation Accuracy", "AI-Powered Candidate Match", "100% upgrade safety", "Zero Upgrade-Impact" and "Sub-Second Page Telemetry". The last one is meaningless. Suggested replacements: "Built on Redwood pages", "Parallel-run reconciliation", "Upgrade-safe extensions" and "Extensions built in VBS".
16. `site.ts:651`, `:673` and `:695` use "high-caliber… intelligent HCM", "elevate" and "robust". Suggested rewrites: "Hire, develop and retain people with Oracle Recruiting and Talent", "Extend Oracle HCM pages with Redwood and VBS", and "Plan data migrations, schedule extracts and build BI reports".
17. Leader bios. At `:91`, "over 20+ years" is redundant. At `:107`, "C. S. ILAMPOORANAN" is in all caps, "technical lead" conflicts with the role "Technical Head" at `:105`, and "experience" is doubled. At `:115`, "clients needs" is missing an apostrophe. The names are formatted inconsistently across `:88`, `:96` and `:104`. All LinkedIn links (`:92`, `:100`, `:108`, `:116`) point to the company page.
18. `site.ts:405` uses "Architecting enterprise futures". `:441` uses "unsurpassed technical quality"; suggested rewrite: "Delivering careful, well-tested work". `:1176` uses "can transform your organization"; suggested rewrite: "Tell us what you want to change in Oracle Fusion HCM."
19. `site.ts:877`: "Discover proven strategies to optimize…". `:859` says "comprehensive roadmap", but the title at `:857` says "Practical Roadmap".

**(b) Copy written during the redesign. This can be fixed directly.**

20. `site.ts:204`: "connected delivery model… enterprise-grade support to deliver consistent results". Suggested rewrite: "Consultants in Chennai and Madurai work as one team with your HR and IT staff, across regions and time zones."
21. `site.ts:1161`: "Seamless integrations and secure data migration." Suggested rewrite: "Integrations, data migration and reporting."
22. `site.ts:1018` and `:1036`: "practical insights to modernize HR, drive adoption, and create lasting business impact". Suggested rewrite: "Articles on trends, architecture, migration and Redwood for Oracle Fusion HCM teams."
23. `site.ts:1052-1054` makes a false promise. It says "delivered to your inbox", but "Subscribe to updates" links to /contact (`app/insights/page.tsx:66`) and no newsletter exists. Suggested rewrite: "Want new articles? Ask us to add you to our update list." with the button "Request updates".
24. `site.ts:1066` uses "Innovate, grow, and make an impact". `:1077` adds "AI" as a growth area, which is not sourced. `:1078` uses "Be at the forefront". `:1106` uses "accelerate your career". Suggested lead rewrite: "Work on Oracle Fusion HCM projects with functional, technical and Redwood specialists in Chennai and Madurai."
25. `site.ts:1135`: "innovative, reliable and scalable… drive business value". `:1167`: "driving our vision, strategy and delivery excellence". Suggested rewrite for `:1167`: "The people who lead our delivery, technology and client work."
26. `site.ts:715`, the /industries meta description, reads abstract: "A system only makes sense in the context of…". Suggested rewrite: "How we configure Oracle Fusion HCM for the workforce rules of each sector." The industry entries at `:718-748` (Manufacturing, Financial services, Retail) do not match the sector list at `:328` (Real Estate…Health).
27. `site.ts:1340` (Terms) says "the careers link opens a separate recruitment service". This contradicts the on-site application form at `:489-491`. The privacy notice at `:1296-1319` covers only the inquiry form, yet the careers form at `:504` and the assistant lead form at `:1508` both link to it.
28. Assistant naming. `site.ts:1474` uses "Ask Cloud Vantage AI Assistant", and `components/assistant/chat-view.tsx:50` uses "Lead from the website AI assistant". However, `:1480` says the assistant uses no AI service and `:1477` calls it a "Site guide". Suggested rewrite for `:1474`: "Ask Cloud Vantage site guide". Also, "Thinking..." at `:1492` and "services..." at `:1494` use three dots, while the rest of the site uses "…".
29. Spelling is mixed: centre/centres appears 8 times and center/centers 3 times (`:282`, `:462`, `:1185`); organis- appears 3 times and organiz- 7 times. `:462` mixes both spellings in one sentence.
30. The insight article bodies (`content/insight-articles.ts:10-360`) are measured and specific, with no buzzword hits. The hard-coded component strings (`components/contact/discovery.tsx:21,34`, `lib/assistant/site-navigator.ts:112-133`) are plain and fine.

### Proposed changes

1. Fix the category (b) items 20-29 in `site.ts` and the matching keys in `site.ar.ts`. Risk: low. The Arabic overlay merges by key and index, so do not reorder arrays. Playwright text assertions may need updating; grep `tests/e2e` for the old strings.
2. Fix the Terms and Privacy text (item 27) as a draft. Pages stay `approved: false`. Risk: low, but it needs legal review.
3. Remove the unrendered `about.drivingForce`, `about.mission` and `home.why` (or tidy them up), and confirm `home.stats` is unused. Risk: low to medium, because the Arabic overlay keys must be removed too or type merging may break. Run `tsc --noEmit`.
4. Present the category (a) rewrites (items 1-19) to the owner as a side-by-side list, and apply them only after approval. Risk: low technically. The content risk is changing owner wording.
5. Normalise to one spelling, after the owner picks one. Risk: low. Watch the search index and the assistant matching on "centre".

### Needs owner decision

- Can the superlatives and metrics be kept, or do they need evidence? These are "most reliable and preferred partner", "99.98% Calculation Accuracy", "100% Redwood Compatible", "24/7 support" and "Certified HCM Consultants".
- Does "20+ years" mean the company's age or the founder's experience?
- Which industries are definitive: the 10-sector list at `:328` or the three entries at `:713-750`?
- British or American spelling (centre/organisation vs center/organization)?
- Is there a real newsletter? If not, approve removing "Subscribe".
- Do you approve fixing the leader bio grammar and the all-caps name, and do you have personal LinkedIn URLs?

## 9-analytics Real-time visitor counter

### Findings
- **No analytics, consent banner or visitor tracking exists.** No analytics package or script anywhere in `app/`, `components/`, `lib/`. Decision D7 (analytics + CMP) is still open: `LAUNCH_CHECKLIST.md:44` and `next.config.ts` (the comment above `securityHeaders`) both say "add analytics hosts only when D7 is made". `Cloud_Vantage_Website_Build_Plan_v2.3.md:98` and `:380` say analytics must be "pseudonymous; consent-dependent".
- **Only one cookie exists for visitors.** It is `cvs-locale` (`lib/i18n.ts:5`, set in `proxy.ts` near the end of `proxy()`). The only browser-storage use is the clock zone in `components/live-clock.tsx:42-46` and `components/motion/motion-preferences.tsx`. Staff get a session cookie (`application.properties`, `CVS_STAFF_SESSION`), but public visitors never do.
- **The CSP already allows a same-origin counter.** `proxy.ts` sets `connect-src 'self'`, and the matcher excludes `/api`. `proxy.ts:10-11` says the proxy "must NOT derive client IPs", so any IP handling has to stay in the API.
- **`/api/v1/*` goes to Spring through a rewrite** (`next.config.ts`, `rewrites()`), or straight from the ALB (`DEPLOYMENT.md:27`). There are N API tasks (`DEPLOYMENT.md:289`), so in-memory counting would undercount. Redis is not in `api/build.gradle:22-34`, but MySQL with Flyway is (latest migration is `V4__inbox_query_indexes.sql`).
- **The API blocks everything not explicitly listed.** `SecurityConfiguration.java:54-62` ends with `anyRequest().denyAll()`, so a new endpoint needs a `permitAll` rule. The staff chain (`StaffSecurityConfiguration.java:47-49`, `@Order(1)`) matches only `/admin/**` and `/auth/**`, so it does not interfere.
- **The existing rate limiter is too strict to reuse.** `RateLimiter` allows 5 per minute and 20 per hour per IP (`RateLimiter.java:25-27`), and `IntakeFilter` only acts on the inquiry and careers POSTs (`IntakeFilter.java:47-51`). A heartbeat sharing that bucket would block real form submissions. Client-IP resolution through `TrustedProxies` and the proxy-hops setting (`IntakeFilter.java:63`) can be reused.
- **Scheduled jobs are already enabled** (`InquiryApplication.java:8`, `@EnableScheduling`), which a cleanup job can use.
- **The footer is a server component** (`components/site-footer.tsx:14`) rendered on every request (`app/layout.tsx:56`, `connection()`). The bottom bar (`site-footer.tsx:68-77`) is where a counter would sit. Footer strings live at `content/site.ts:1421-1433` and the Arabic overlay at `content/site.ar.ts:1098-1110`.
- **The privacy notice covers only the inquiry form** (`content/site.ts:1295-1320`, Arabic at `site.ar.ts:987+`) and is still `approved: false`. It does not mention the locale cookie or visit statistics. The careers form's consent text also points to this notice (`site.ts:503-505`), but the notice says nothing about storing CVs. That gap already exists today.
- **Playwright runs the site without the API** (`playwright.config.ts:26-27`) and runs axe on every page. The counter must render nothing, with no console errors, when the API is unreachable.

### Proposed changes
1. **Database (risk: low; additive, rollback = drop the tables).** Add `V5__site_presence.sql` with three tables:
   - `site_presence(visitor_hash BINARY(32) PK, last_seen DATETIME(3), KEY(last_seen))`
   - `site_visit_daily(day DATE PK, visits INT UNSIGNED)`
   - `site_presence_salt(day DATE PK, salt BINARY(32))`, so every API task uses the same daily salt
2. **API: `presence/PresenceController` and `PresenceService` (risk: med; a mistake could load the DB or open an endpoint).**
   - **Endpoint:** `POST /api/v1/presence`, body `{}`, returns `{live, today}` with `Cache-Control: no-store`. One call both sends the heartbeat and reads the count.
   - **Visitor ID:** `HMAC-SHA256(dailySalt, clientIp + UA + Accept-Language)`. Salts older than today are deleted, so hashes cannot be linked across days. No cookie, no browser storage, nothing stored in raw form.
   - **Writes:** an upsert on `site_presence`. `site_visit_daily` goes up by one only when the hash is new for that day.
   - **Live count:** `COUNT(*) WHERE last_seen > now() - 90s`, cached in memory for 10 seconds per task.
   - **Cleanup:** an `@Scheduled` job every 60 seconds deletes presence rows older than 5 minutes.
   - **Abuse limits:** check `Origin` against `site.origins`. Use a separate in-memory bucket of about 6 per minute per IP, and when it is exceeded return the cached counts without writing.
   - **Bot filtering:** skip writes for UA matching `bot|crawl|spider|slurp|headless|lighthouse|preview` or an empty UA, and for `Sec-Purpose: prefetch`. The client also skips when `navigator.webdriver` is true. Heartbeats need JavaScript, so non-JS crawlers are never counted.
   - **Security config:** add `permitAll` for `POST /presence` in `SecurityConfiguration.java:55`. Add unit tests for hashing, the bot filter and the limiter.
3. **Web: `components/visitor-counter.tsx`, a client island (risk: low).**
   - **Polling:** send the first beat after `requestIdleCallback`, then every 60 seconds only while `document.visibilityState === "visible"`. Pause on `visibilitychange`, and stop after 30 minutes without input. Use plain polling, not SSE: SSE would hold connections open through the Next rewrite and the ALB across N tasks.
   - **Failure behaviour:** on any error, timeout (5 seconds with AbortController) or non-2xx, render nothing and back off. The footer never waits on the API.
   - **Layout:** reserve the height with a `min-h-11` slot so there is no layout shift. Format numbers with `Intl.NumberFormat(locale)`.
   - **Accessibility:** use `aria-live="off"` with plain visible text, for example "12 people browsing now · 340 visits today". A polite live region updating every minute in the footer would keep interrupting screen readers. The pulse dot is `aria-hidden` and only animates under `prefers-reduced-motion: no-preference`, following the pattern at `app/globals.css:210`.
4. **Footer placement (risk: low).** Add `<VisitorCounter>` in `site-footer.tsx` inside the bottom bar, between the copyright line and the legal links (around lines 70-71).
5. **Content (risk: low).** Add `ui.footer.liveNow`, `ui.footer.visitsToday` and `ui.footer.counterLabel` to `content/site.ts:1421` and `content/site.ar.ts:1098`. The overlay merges by key, so a missing Arabic key falls back to English.
6. **Privacy notice text (risk: low; it is still a draft).** Add a section to `legalPages.privacy.sections` in `site.ts` and `site.ar.ts`. Suggested wording:
   > **Website visit statistics.** To show how many people are using the site, the server keeps a one-way code made from your connection address and browser type, combined with a random value that changes every day. It does not set cookies or store your address. Live entries are deleted after five minutes, the daily code becomes unlinkable at midnight UTC, and only daily totals are kept.

   Also bump `privacyNoticeVersion` at `site.ts:1187`.
7. **Tests (risk: low).** Add an e2e spec that stubs `/api/v1/presence` with `page.route`:
   - the counter renders, and passes axe
   - with the API missing, nothing renders and there are no console errors
   - RTL text renders correctly on `/ar`
8. **Optional, phase 2.** Add `GET /api/v1/admin/stats` (STAFF role) that reads `site_visit_daily`, for the admin panel.

**Rollback.** Remove the component import and the `permitAll` line. Leave V5 in place, since it is additive, or add a V6 that drops the tables.

### Needs owner decision
1. **What the footer shows:** "live now" only, or live now plus "visits today" or "total visits"? Small numbers (0–2) can look weak. Should it hide below a threshold (for example under 3)?
2. **Consent and legal basis.** Is cookieless hashing under legitimate interest acceptable without a consent banner, given the plan's "consent-dependent" wording (`Build_Plan:380`) and Qatar PDPPL / GDPR audiences? If not, the counter must wait for D7 and a CMP.
3. **Global Privacy Control.** Should the counter honour `Sec-GPC: 1` by not counting that visitor?
4. **Admin and Do Not Track.** Should staff and admin sessions be excluded from counts?
5. **Privacy notice scope.** Should the notice also be extended now to cover the `cvs-locale` cookie and careers CV storage? Both gaps exist today, separate from the counter.

