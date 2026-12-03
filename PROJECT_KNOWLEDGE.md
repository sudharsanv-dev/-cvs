# Cloud Vantage Solutions website: project knowledge

One-file overview of the whole project: what it is, how it is built, how to run and test it, how it deploys, what is still open, and the traps to avoid. Written 2 December 2026 from the code and the existing docs.

- **Daily detail** lives in `docs/production-readiness/project-knowledge-YYYY-MM-DD.md` (first one: 2026-12-02).
- **Long history** lives in `AI_HANDOFF.md`.

> **State on 2 Dec 2026:** branch `ag/work`, last commit `e441047`. A large set of changes is uncommitted: the homepage reveal/declutter, the navigation fixes A–C, and another session's hero and Cloudflare work. Nothing is deployed to production.

---

## 1. What this is

**The site:** the corporate website for **Cloud Vantage Solutions**, an Oracle Fusion HCM Cloud consulting partner. It has delivery centres in Chennai and Madurai and clients in the Middle East and USA.

**What it does:**
- Presents services ("Expertise"), industries, case studies, insights, careers and the company.
- Collects project enquiries and job applications.
- Gives staff a small admin inbox to handle them.

**Languages:** English and Arabic (RTL). Arabic lives under `/ar/...`.

| Part | Tech | Where |
|---|---|---|
| Website | Next.js 16 App Router, React 19, Tailwind CSS v4, TypeScript 5.9, Node ≥ 22.12 | repo root (`app/`, `components/`, `content/`, `lib/`) |
| API | Spring Boot 4.1 on Java 21, Gradle, JDBC (no JPA), Flyway | `api/` |
| Database | MySQL 8.4 (RDS planned) | migrations in `api/src/main/resources/db/migration/` |
| Tests | Playwright (Microsoft Edge), axe-core; JUnit for the API | `tests/`, `api/src/test/` |
| Test hosting | Cloudflare Workers via OpenNext | `wrangler.jsonc`, `cloudflare/`, `open-next.config.ts` |
| Production plan | AWS: CloudFront → ALB → web container → API container → RDS | `DEPLOYMENT.md` |

Runtime dependencies are only `next`, `react` and `react-dom`. **Do not add dependencies without the owner's approval.**

---

## 2. Run it locally

```powershell
npm install
npm run dev
```
The site runs at http://localhost:3050. Dev mode compiles each page on its first visit, so the first click is slow; that is normal.

```powershell
npm run typecheck
npm run test:e2e
```
- **`npm run test:e2e`** builds into `.next-qa`, serves on port 3100 and runs all `tests/e2e` specs on desktop-1440 and mobile-375. It takes 10–16 minutes and is CPU heavy.
- **To judge real speed:** run `npm run build:qa; npm run start:qa` and open http://localhost:3100.

```powershell
cd api; .\gradlew.bat test
```
- **API tests** need a local MySQL database `cvs_inquiry_test`. `InquiryIntegrationTest` needs Docker (Testcontainers) and is skipped without it.

```powershell
npx playwright test -c playwright.staff.config.ts
```
- **Real staff journey.** It starts an SMTP sink (:9425/:9426), a test identity provider (:9400), the API (:8090) and a QA build (:3100).
- It needs local MySQL and the DB credentials in `api/.env.local`.
- **Never run it at the same time as `test:e2e`:** both use port 3100.

**Lint:** the ESLint CLI currently fails to start (config-format issue), so lint is not run. Typecheck works.

**Local env:** copy `.env.example`. Web variables:
- `INQUIRY_API_URL`
- `SITE_URL`
- `SITE_INDEXABLE`
- `EMPLOYEE_PORTAL_URL`

API variables are listed (commented) in `.env.example`, in `api/src/main/resources/application.properties` and in `DEPLOYMENT.md` §4. **Never commit real values.**

---

## 3. Website architecture

### 3.1 Routes
| URL | Source | Notes |
|---|---|---|
| `/` | `app/page.tsx` | Hero → service cards → stats strip → Employee Lifecycle → Global Delivery → Project Discovery form (`#contact`) |
| `/about` | `app/about/` | Vision/mission/values, story, capabilities, leadership (bio pop-up), stats, FAQ (with FAQ JSON-LD) |
| `/services`, `/services/[slug]` | `components/collection/collection-tabs-page.tsx` | "Expertise": one page with in-page tabs; the slug pre-selects a tab |
| `/industries`, `/industries/[slug]` | same | Industries as tabs (`lib/industries.ts`) |
| `/case-studies`, `/case-studies/[slug]` | `app/case-studies/`, `components/collection/entry-detail.tsx` | Illustrative scenarios, badged as such |
| `/insights`, `/insights/[slug]` | `app/insights/`, `entry-detail.tsx` | Topic filters; article bodies in `content/insight-articles.ts` |
| `/careers` | `app/careers/page.tsx` | Openings come live from the API and fall back to `content`; apply dialog with CV upload |
| `/contact` | `components/contact/discovery.tsx` | Reads `?service=` (pre-selects "Interested in") and `?from=` |
| `/privacy`, `/terms`, `/accessibility` | `components/legal-page.tsx` | All `approved: false`, so they show a "Draft for review" badge |
| `/admin`, `/admin/login` | `app/admin/`, `components/admin/` | Staff inbox; noindex; assistant hidden |
| `sitemap.xml`, `robots.txt`, `llms.txt` | `app/sitemap.ts`, `app/robots.ts`, `app/llms.txt/route.ts` | Built from content and `lib/seo.ts` |

- **Page transitions:** `app/template.tsx` uses React `<ViewTransition>`.
- **Error pages:** `app/error.tsx` and `app/global-error.tsx` keep their EN/AR text inline.

### 3.2 Arabic and routing (`proxy.ts`)
- **Next 16 uses `proxy.ts`** (`export function proxy`), not `middleware.ts`.
- **What the proxy does:**
  - Rewrites `/ar/...` onto the shared routes and sets the `x-locale: ar` header.
  - Redirects a bare `/` to `/ar` only when the `cvs-locale=ar` cookie is set. English deep links always stay English.
  - Rewrites unknown collection slugs to a real 404 inside the layout. Do not use `dynamicParams = false`.
  - Builds a fresh nonce Content-Security-Policy for every request.
- **Helpers:**
  - `lib/i18n.ts`: `LOCALE_COOKIE`, `localePath`, `localizeHref`. `localizeHref` leaves hash, external, `/api`, `/images` and `/_next` links alone.
  - `lib/i18n-server.ts`: `getLocale`, `getSite`, `localeAlternates`.
  - `components/localized-link.tsx`, `locale-context.tsx`.
  - `language-toggle.tsx` is the only writer of the locale cookie. It does a full page load, because both languages share one route.

### 3.3 Content model (all copy lives in code)
- **English** is in `content/site.ts`.
- **Arabic** is in `content/site.ar.ts`.
  - `content/index.ts` deep-merges it over English **by key and array index**.
  - Missing or wrong-typed values fall back to English.
  - **Keep array order identical** in both files.
- **Main keys:**
  - `brand`, `offices`, `primaryNav`, `contactCta`, `legalNav`, `leaders`
  - `home` (hero, serviceCards, trustStrip, globalDelivery, contactBand, journey, contact, …), `about`, `careers`
  - `collections` (services, industries, case-studies, insights), `collectionLabels`
  - `*Page` objects, `legalPages`, `ui`
- **Editing from the admin panel** ("Phase 2") exists only in the API. It is disabled (`CONTENT_EDITING_ENABLED=false`), so the site still reads `content/*.ts`. See `docs/production-readiness/phase-2-content-editing.md`.
- **Contact CTA rule** (from the 2 Dec audit):
  - **"Talk to an Expert"** (`collectionLabels.consultCta`, the homepage hero) is for **project enquiries**:
    - On the homepage it jumps to `#contact`.
    - On Expertise pages it goes to `/contact?service=<slug>` (built by `contactHref` in `lib/contact-link.ts`).
  - **"Contact Us"** (`contactCta`) is for **general enquiries** and always goes to `/contact`.

### 3.4 Design system: "Signature Blue"
- **Tokens:** in `app/globals.css` (`@theme`).
  - Colours: background `#081321`, action `#0066CC`, accent `#008BFF`, plus surface, chrome, link, focus and hairline.
  - Radii: control 14, card 20, feature 28.
  - Shadows, and a 1280px site container.
- **Fonts:** local Inter (variable) and IBM Plex Arabic, in `app/fonts` with their OFL licences.
- **Shared classes:** `.site-container`, `.sig-cta-pill`, `.sig-ghost-pill`, `.sig-glass-card`, `.sig-trust-band`, `.sig-h1-accent`, `.sig-footer`.
- **Shared components:** `components/ui.tsx` (ButtonLink, Eyebrow, BadgeLabel) and `components/sig-icon.tsx` (about 30 inline icons).
- **Page CSS:**
  - `app/homepage.css`: the hero and base homepage.
  - `app/home-sections.css`: everything below the hero.
  - One file per page (`about.css`, `careers.css`, …).

### 3.5 Motion and 3D feel
- **Reduced motion and the pause control:** `components/motion/motion-preferences.tsx` honours `prefers-reduced-motion` and provides the footer "Pause animations" toggle.
  - The toggle sets `data-motion-paused` on `<html>` and is remembered in localStorage `cvs_motion_paused`.
  - Reduced motion and pause both collapse animations to 0.01ms.
  - A "lite" tier applies on weak devices or Save-Data.
- **Inner-page reveals:** `components/motion/reveal.tsx` uses scroll-driven CSS (`.reveal-group`, `animation-timeline: view()`).
- **Homepage reveal below the hero:** `components/home/home-reveal.tsx` is a one-shot IntersectionObserver.
  - Blocks fade in once and stay fully opaque, which keeps the contrast tests passing.
  - It never touches the hero.
- **TiltScope** (`components/home/tilt-scope.tsx`): one pointer listener drives `[data-tilt]` 3D hover. It runs only with a fine pointer and without reduced motion.
- **Hero:** `components/home/skyline-hero.tsx`, `waterfront-video.tsx` and `lib/hero-lighting.ts`.
  - **Time-of-day lighting:** an inline nonce'd script paints the visitor's local time of day (9 phases) before the app loads.
  - **Video:** two looping layers crossfade (`public/videos/clips/phase-XX-{720p,1080p}.mp4`). Under reduced motion, Save-Data or pause, stills are shown instead.
  - **The hero, hero video and 3D glass logo are owner-approved. Do not change them** without explicit approval.

### 3.6 Other key components
- **Header** (`site-header.tsx`):
  - Nav, search dialog, language toggle and live clock (Doha/Chennai sun-and-moon dial).
  - Employee Corner: Admin Login, plus a portal link only when `EMPLOYEE_PORTAL_URL` is set.
  - The "Contact Us" pill and the mobile menu.
- **Footer** (`site-footer.tsx`):
  - Link columns and socials.
  - The visitor counter: it calls `app/api/visitors/route.ts`, which proxies the API, and hides itself if the API is down.
  - Back-to-top, the pause toggle and legal links.
- **Assistant, the "Site navigator"** (`components/assistant/`, `app/api/assistant/chat/route.ts`, `lib/assistant/site-navigator.ts`):
  - A local keyword and fuzzy matcher over the site content, covering English, Arabic, Tamil and Tanglish.
  - **No external AI, no API key and no microphone.**
  - An optional lead form inside the chat posts to the inquiry API, with consent.
- **Forms:**
  - **Contact:** `contact/inquiry-form.tsx` → `lib/inquiry.ts` → `POST /api/v1/inquiries`, with a honeypot field `website` and an `Idempotency-Key` header.
  - **Careers:** `careers/apply-dialog.tsx` → `POST /api/v1/careers/apply` (multipart, CV up to 5 MB).

### 3.7 SEO (`lib/seo.ts`)
- **Indexing:**
  - With `SITE_INDEXABLE=true`, a real `SITE_URL` is required (the build throws without one).
  - Otherwise every page is noindex and robots disallows everything. This is the current test-hosting state.
- **Alternates:** canonical plus en, ar and x-default on every page.
- **Open Graph:** `en_IN` and `ar_QA` locales.
- **JSON-LD:**
  - Organization and WebSite in the layout.
  - BreadcrumbList plus Service or Article on detail pages.
  - FAQ on About.
- **Sitemap:** covers both locales, with hreflang.

---

## 4. API, data and admin

### 4.1 API (`api/`, package `com.corporate.inquiry`)
**Public endpoints:**
- `POST /api/v1/inquiries`: contact form. Needs an `Idempotency-Key` UUID; checks the honeypot.
- `POST /api/v1/careers/apply`: job application with CV.
- `GET /api/v1/careers/openings?locale=en|ar`
- `POST /api/v1/visitors/ping`: cookieless counter.
- `GET /api/v1/public/health`

**Auth:** `/api/v1/auth/*` handles password login, optional OIDC single sign-on and logout.

**Admin endpoints** (`/api/v1/admin/*`), by role:
- **STAFF:** own profile; inquiries (list, view, claim, status).
- **MANAGER:** assign inquiries; staff list; job applications (status, activity, CV download).
- **ADMIN:** users; mail status and test; job openings (CRUD); content (Phase 2); media; audit log.

**Protection:**
- An `Origin` allow-list (`SITE_ORIGINS`) and strict JSON parsing.
- Size caps: 64 KiB for inquiries, 6 MB for applications.
- Per-IP rate limits of 5/min and 20/h. Admin login is 10/min, with a 15-minute lockout after 5 failures.

**Email:**
- Sent through a transactional outbox over SMTP, set up for Amazon SES on port 587 with STARTTLS.
- The production profile refuses to start without working mail settings.
- With mail off, messages are marked `SKIPPED`.

**CVs:**
- PDF or DOCX, checked by file content.
- Stored in MySQL and emailed to `CAREERS_MAIL_TO`.
- **Optional ClamAV scan** (`CLAMAV_HOST`, fails closed). It is off while the host is empty.

**Optional and off by default:**
- **Retention purge** (`RETENTION_ENABLED`): runs daily at 03:15. Keeps inquiries 730 days, applications 183, audit log 730.
- **CAPTCHA:** do **not** enable it. The form sends no token, so every inquiry would be blocked.

**How the website reaches the API:**
- `next.config.ts` rewrites `/api/v1/*` to `INQUIRY_API_URL`. The value is fixed at build time.
- Careers openings are fetched server-side with a 2.5 s timeout, falling back to content.

### 4.2 Database
- MySQL 8.4 with Flyway migrations **V1–V10**.
- **Tables:**
  - inquiries: `inquiry`, `inquiry_activity`, `outbox_event`
  - staff and admin: `staff_member`, `admin_user`, `admin_audit_log`
  - careers: `job_application`, `application_activity`, `job_opening`
  - content: `site_content`, `site_content_revision`, `media_asset`
  - counter: `visitor_daily`
- **Databases:** dev `cvs_inquiry`, tests `cvs_inquiry_test`.
- **Backups:**
  - `api/db-backups/` has one local dump from 2026-11-29. It is git-ignored and **may contain personal data, so never share or commit it.**
  - There are no automated backups yet.

### 4.3 Admin panel (`/admin`)
- **Sign-in:** email + password (bcrypt) and/or OIDC single sign-on.
  - Server-side session cookie `CVS_STAFF_SESSION`: HttpOnly, SameSite=Lax, Secure, 8 hours, in memory.
  - CSRF uses an `XSRF-TOKEN` double-submit cookie.
- **Roles:** STAFF, MANAGER, ADMIN.
- **First admin:** comes from `ADMIN_BOOTSTRAP_*` env vars, only when no active admin exists, and must change the password at first sign-in.
- **Sections:** inquiries, applications (MANAGER+), profile, and openings/users/mail (ADMIN).
- **Not built yet:** the content-editing UI, and MFA (the column is reserved).

---

## 5. Security

- **Website headers:**
  - `proxy.ts` sets the per-request nonce CSP: `strict-dynamic`, `connect-src 'self'`, `frame-ancestors 'none'`, and only `style-src-attr 'unsafe-inline'`.
  - `next.config.ts` adds HSTS, nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options and COOP.
  - `public/_headers` sets caching only.
- **Consequences of the CSP:**
  - Every page renders dynamically (`await connection()` in the layout).
  - Every inline `<script>` (JSON-LD, the hero lighting) needs the `x-nonce` value.
  - No inline `<style>` blocks.
  - Plain `<img>` is used instead of `next/image`.
- **API headers:** `default-src 'none'`, HSTS, `no-store`.
- **Still open** (`SECURITY_REVIEW_REPORT.md`, verdict "Conditional GO"):
  - Verify proxy hops and CIDRs in staging.
  - The CDN must not cache HTML.
  - CloudFront must forward `Idempotency-Key`, `Origin` and `Content-Type`.
  - SES production access, plus DKIM/SPF.
  - IPv6 rate-limit rotation is an accepted risk.
- **Housekeeping:**
  - CI actions use `@v4` tags, not pinned SHAs.
  - The root `.dockerignore` does not exclude `api/db-backups/`, `*.tar.gz` or `api/*.log`.

---

## 6. Deployment

- **Production (planned, not built):**
  - AWS: CloudFront → ALB → Next.js standalone container (:3050) → Spring API (:8080, management :8081) → RDS MySQL, on ECS.
  - Full guide: `DEPLOYMENT.md`.
- **Images:**
  - Web: root `Dockerfile` (Node 22). Build args `SITE_URL`, `SITE_INDEXABLE`, `INQUIRY_API_URL`, `RELEASE_IMAGE`.
  - API: `api/Dockerfile` (Temurin 21, non-root, healthcheck).
- **Release guards:**
  - `docker-entrypoint.sh` and `next.config.ts` refuse a production start with a missing, malformed or localhost `SITE_URL`.
  - `tools/test-release-guard.mjs` tests this.
- **Test hosting on Cloudflare:**
  - Worker `cloud-vantage-test` on workers.dev, from `cloudflare/worker.ts`. It wraps OpenNext and adds `video-range.ts` for video byte ranges.
  - npm scripts: `cf:build`, `cf:preview`, `cf:deploy`.
  - Workers Builds deploys **every push to `main`** without waiting for CI. Item R-21 (gate deploys on CI) is still open.
  - The API is not hosted there, so forms, careers openings and the visitor counter fall back or degrade.
- **CI** (`.github/workflows/ci.yml`):
  - Web: typecheck, release guard, Playwright e2e.
  - API: Gradle tests on MySQL 8.4, then the staff journey.
  - Docker: build plus a full web→API→MySQL→SMTP-sink journey.
  - The deploy job is disabled (`if: false`).
- **EC2:** `cloud-vantage-ec2-source.tar.gz` is only an archive of an older EC2 checkout. No current EC2 setup is documented.
- **Never deploy automatically.** Deploys need the owner's go-ahead.

---

## 7. How work is organised

- **Owner rules for every change:**
  - Keep the theme, hero, video, 3D logo and approved content.
  - Add no unapproved copy, no backend or route changes unless asked, and no new dependencies.
  - Keep English and Arabic in step.
  - Copy, UI, dependency, budget and production changes are `NEEDS_OWNER`.
- **Two-agent workflow** (`docs/production-readiness/00-master-prompt.md`):
  - Antigravity implements and tests on `ag/work`.
  - Claude Code reviews. Only Claude fast-forwards `main` and commits board updates as `[BOARD]`.
  - One working tree with a LOCK line; a lock older than 3 hours goes to the owner.
  - Commit format `[TASK-ID] type: summary`.
- **Staging:** stage files **by path**, never `git add -A`. Several sessions edit the same folder.
- **Branches:** `main` and `ag/work` (current).
- **`AI_COLLAB_BOARD.md` is out of date.** It still shows P0-01…P0-05 as TODO and "no git repository yet", but the baseline commit `0aff4e3 [P0-01]` exists. The P0-01 board update and its `[BOARD]` commit are still paused.

---

## 8. Known traps

1. **Next 16 differs from older versions.** Read `node_modules/next/dist/docs/` before writing Next-specific code (`AGENTS.md`). Use `proxy.ts`, not middleware.
2. **CSP:** inline scripts need the nonce, and there are no inline `<style>` blocks. Hydration warnings are deliberately suppressed on the hero and `.waterfront`, because the first-paint script changes them. The live clock renders only after mount.
3. **Never wrap pages in an `opacity: 0` container** for animations. Pages must be readable without JavaScript (`motion.spec.ts` test 2).
4. **Scroll-scrubbed fades on text fail the axe contrast test.** Use one-shot reveals.
5. **Arabic content merges by array index.** Reordering an English array without the Arabic one mismatches translations.
6. **CSS sibling selectors on the homepage are fragile.** After the credibility row was removed, `section:has(+ .home-journey)` began matching the stats section. Prefer ID-anchored selectors such as `:has(#hero-stats)`.
7. **Port 3100** is shared by `test:e2e` and the staff suite. Run them one at a time.
8. **The full e2e suite is heavy.** Running it while using the dev server makes the site feel slow, and can make the assistant tests time out. Re-run a failed spec on its own before treating it as a real failure.
9. **Assistant language (not tested):** `app/api/assistant/chat/route.ts` appears to prefer the locale cookie over the request. A visitor on an English page with an `ar` cookie may get Arabic answers.
10. **Personal data:** `api/db-backups/`, `api/*.log` and the EC2 tarball must never be shared, committed or baked into images.

---

## 9. Open items before launch

**Content (owner):**
- Arabic copy: the whole of `site.ar.ts` is a draft machine translation and needs native review.
- Insight articles.
- The stats, "20+ years" and the 99.98% accuracy claim.
- Lifecycle draft text, and Retirement/offboarding content for the Core HR page.
- Leader LinkedIn URLs and the employee portal URL.
- Recruitment hours, About vision/mission lines and the timeline.
- Social profiles in JSON-LD.
- `docs/production-readiness/copy-suggestions.md`.
- Approving the three legal pages.

**Navigation audit (2 Dec):** fixes A–C are done (uncommitted). Still awaiting approval:
- **D:** hide "Employee Corner" until the portal exists.
- **E:** one name, "Expertise", for the services area.
- **F:** About and Case Studies repetition, and FAQ links.
- **G:** duplicate footer links.
- **H:** labels that promise something else.
- **↗ arrow:** use it only for external links.

Details are in `docs/production-readiness/project-knowledge-2026-12-02.md`.

**Launch checklist** (`LAUNCH_CHECKLIST.md`; partly out of date, since Flyway is now V1–V10 and SMTP is real):
- Analytics and consent.
- AI crawler policy.
- Redirects from old URLs.
- WAF and CloudFront.
- Security testing (ASVS/SAST/DAST/pen test).
- Lighthouse and real-device checks.
- API load test.
- Backups and a restore drill.
- Setting `SITE_URL` with `SITE_INDEXABLE=true`.
- RDS with a least-privilege user.
- Real email tested end to end.

**Engineering:**
- Commit the pending work.
- Gate the Cloudflare deploy on CI (R-21).
- Fix the ESLint CLI.
- Pin CI actions.
- Tighten `.dockerignore`.
- Refresh `AI_COLLAB_BOARD.md`, `README.md` and `LAUNCH_CHECKLIST.md`.

---

## 10. Document map

| File | What it is | Status |
|---|---|---|
| `PROJECT_KNOWLEDGE.md` | This overview | Current (2 Dec 2026) |
| `docs/production-readiness/project-knowledge-2026-12-02.md` | Day log: reveal, declutter, audit, fixes A–C, tests | Current |
| `AGENTS.md` | Next.js 16 warning for AI agents | Current |
| `docs/production-readiness/00-master-prompt.md`, `agent-prompt-*.md` | Two-agent rules and role prompts | Current |
| `DEPLOYMENT.md` | AWS and Cloudflare deployment guide, env vars | Mostly current |
| `SECURITY_REVIEW_REPORT.md` | Security review (27 Nov) | Open items listed in §5 |
| `LAUNCH_CHECKLIST.md` | Go-live checklist | Partly out of date |
| `AI_HANDOFF.md` | History log, entries 1–38 | Behind recent work |
| `AI_COLLAB_BOARD.md` | Task board | Stale (frozen at P0) |
| `docs/production-readiness/site-audit-2026-11-28.md` | Site audit | Largely actioned |
| `docs/production-readiness/copy-suggestions.md` | Copy for owner approval | Waiting on owner |
| `docs/production-readiness/phase-2-content-editing.md` | Admin content editing | Backend only, disabled |
| `docs/production-readiness/signature-blue-3d-prompt.md` | Homepage design prompt | Reference |
| `docs/CLAUDE_UIUX_FIXES.md` | UX brief (29 Nov) | Done; covered by tests |
| `Cloud_Vantage_Website_Build_Plan_v2.3.md` | Original build plan | Colours superseded; still cited by § number |
| `CLAUDE_ROADMAP_AND_AI_NAVIGATOR_SPEC.md` | Navigator spec | Implemented; historical |
| `PROJECT_ARCHITECTURE_ANALYSIS.md` | Older architecture analysis | Stale (mentions GSAP, Gemini) |
| `CHATGPT_AUDIT_REPORT.md`, `ANTIGRAVITY_*.md` | Older audit and prompts | Historical |
| `README.md` | Two-line stub | Needs rewriting |
