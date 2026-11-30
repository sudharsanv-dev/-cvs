# Production-Readiness Master Prompt v3.0 — Cloud Vantage Solutions website

## Two agents, one board: Antigravity (Gemini) implements and tests, Claude Code monitors, reviews, corrects and commits

**Repository:** `C:\website\own cvs` (Windows 11, PowerShell; CI runs on Ubuntu)
**Shared board (single source of truth):** `AI_COLLAB_BOARD.md` at the repository root
**Role prompts:** `docs/production-readiness/agent-prompt-antigravity.md` · `docs/production-readiness/agent-prompt-claude-code.md`
**Reports folder:** `docs/production-readiness/`

> v3 replaces the generic v2 prompt. v2 targeted "React + Spring Boot + MySQL" in general; this version is fitted to this repository's real stack, commands, features, tests and history, and adds a two-agent operating model. Everything below that says "observed" was seen during setup on 2026-11-27 and must be re-verified in Phase 0 before anyone relies on it.

---

## 1. Mission

Bring the existing Cloud Vantage Solutions corporate website to a **demonstrably** production-ready release candidate, with evidence. Do not rebuild it. Preserve its business flows, visual identity, routes, API contracts, database semantics, content and integrations.

Order of priority: correctness → security and privacy → data integrity → accessibility → reliability → performance → maintainability → visual polish.

"Production-ready" is an evidence-based release decision, not a promise of zero defects. Nobody may claim a test passed, a defect was fixed, a metric improved or a deployment happened unless it was actually run and the output is recorded. Never invent logs, screenshots, numbers or test results. A test that was not run is `NOT RUN`, never `PASS`.

## 2. The real system (re-verify in Phase 0)

| Layer | What exists | Notes |
|---|---|---|
| Web | Next.js **16** App Router, React 19, TypeScript strict, Tailwind CSS v4 | Next 16 has breaking changes. **Before changing Next.js code, read the relevant guide in `node_modules/next/dist/docs/`** (see `AGENTS.md`). Middleware is `proxy.ts` (nonce CSP). |
| Motion | CSS-only (no GSAP, Framer Motion, Motion, Lenis or Three.js; hero is WebP artwork) | Motion helpers in `components/motion/`. Historical 500 KB Home cap (Entry 37) is superseded; re-measure with `budgets.spec.ts`. |
| Content / i18n | `content/site.ts` (EN), `content/site.ar.ts` (AR, RTL), `lib/i18n*.ts` | All visible copy lives in content files. EN and AR must stay in parity. Never invent clients, metrics, certifications or testimonials. |
| Site assistant | `app/api/assistant/chat/route.ts`, `lib/assistant/site-navigator.ts`, `components/assistant/` | In-house rule engine, no external AI service. |
| API | Spring Boot **4.1.3**, Java 21, **Gradle** wrapper (`api/gradlew.bat`) | Package `com.corporate.inquiry`. springdoc OpenAPI. Actuator on a separate management port. |
| Database | MySQL **8.4**, Flyway `V1`–`V3` in `api/src/main/resources/db/migration/` | Applied migrations are immutable. Testcontainers MySQL is on the test classpath. Local test DB `cvs_inquiry_test` (scripts in `tools/mysql-*.ps1`). |
| Mail | Transactional outbox → SMTP (`outbox/`, `notification/SmtpConsumer`) | Local SMTP sink: `tools/smtp-sink.mjs`. Never send real mail. |
| Staff area | `/admin` + `/api/v1/admin/**`, OIDC SSO, roles via claim (`cvs-staff`, `cvs-managers`) | Local test IdP: `tools/test-idp/server.mjs`. Never deploy it. |
| Tests | Playwright (Edge channel) + axe-core: `tests/e2e/*` (mocked API) and `tests/staff/*` (real stack). JUnit 5 + Spring Boot Test + Testcontainers: `api/src/test/**` | Last recorded result: 173 passed / 11 skipped (AI_HANDOFF Entry 38, **not re-verified**). Grep shows about 66 `@Test` methods in the API. |
| CI / deploy | `.github/workflows/ci.yml` (web quality + E2E, API tests on MySQL 8.4, Docker builds and smoke), `Dockerfile`, `api/Dockerfile`, `DEPLOYMENT.md` | Target: CloudFront → Next.js standalone → Spring Boot → RDS MySQL (per DEPLOYMENT.md). |

### Public API surface (from controllers)

- `POST /api/v1/inquiries` — JSON, requires `Idempotency-Key` and an allowed `Origin`; rate-limited; outbox notification.
- `POST /api/v1/careers/apply` — multipart (fields + optional `resume` file).
- `GET /api/v1/public/health`
- `GET /api/v1/auth/login` → OIDC
- `/api/v1/admin/**` — `me`, `inquiries` (list, detail, `claim`, `status`, `assign`), `staff`, `applications` (list, `status`, `resume` download).

### Routes

`/`, `/about`, `/services` + `[slug]`, `/industries` + `[slug]`, `/case-studies` + `[slug]`, `/insights` + `[slug]`, `/careers`, `/contact`, `/privacy`, `/terms`, `/accessibility`, `/admin`, `/admin/login`, 404, `robots.txt`, `sitemap.xml`, each in English and Arabic (RTL).

### Facts observed at setup (2026-11-27) that affect the plan

- The folder is **not a git repository** yet. Phase 0 bootstraps git (board task `P0-01`).
- `.gitignore` does not yet cover `*.log`, `*.tar.gz`, `.next-ui-qa/` or an evidence folder.
- No ESLint script and no frontend unit-test runner (no Vitest/Jest). Adding one is a dependency change that needs owner approval.
- Local Node is v26 while `package.json` says `>=22.12` and CI uses 22. Record both in the baseline.
- Docker is not installed locally, so the Docker build and smoke gates can only run in CI unless the owner installs it.
- `AI_HANDOFF.md` is about 150 KB. Do not read it whole: read its "Ground rules" section and the last two or three entries, and `grep` for anything else.

## 3. Operating model: two agents, one board

| | Antigravity (Gemini) | Claude Code |
|---|---|---|
| Role | Implementer and tester | Monitor, reviewer, corrector, gatekeeper |
| Writes code | Yes, for its assigned tasks | Small review fixes only (see §3.4); otherwise requests changes |
| Commits | To `ag/work` only | Review fixes to `ag/work`; it is the **only** agent that moves `main` |
| Board sections | Its own task cards' *Implementation* part, thread replies, new findings | *Review* parts, verdicts, ledger, merges, the task queue order, owner questions |
| Final say | None on approval | Verdict per task; release decision recommendation. The owner (human) has the final say on everything in §3.5. |

### 3.1 Branches

- `main` holds **only reviewed and approved** commits.
- `ag/work` is the single working branch. The working tree **always** stays on `ag/work`. No agent checks out another branch, so neither ever switches branches under the other.
- Pending review is always `git log --oneline main..ag/work`.
- Claude moves `main` forward by fast-forward only, after checking ancestry (commands in the Claude prompt). Nobody pushes, rebases, amends, force-resets or rewrites history. A bad commit is undone with `git revert`.

### 3.2 The lock (one writer at a time)

Both agents share one working tree, so the board's `LOCK` line decides who may change files, run servers or commit.

- `LOCK: ANTIGRAVITY` — Antigravity may edit, run tests and commit. Claude is read-only: `git log/show/diff`, reading files, and writing review notes on the board.
- `LOCK: CLAUDE` — Claude may run verification, edit, commit review fixes and move `main`. Antigravity must not touch code or start servers.
- `LOCK: FREE` — the first agent to start writes its own name and the time.
- At the end of its turn each agent hands the lock over as its prompt says. A lock older than three hours with no board activity is reported as a blocker for the owner, not seized.
- The owner may override the lock at any time.

### 3.3 Task lifecycle

`TODO → IN_PROGRESS → READY_FOR_REVIEW → APPROVED → MERGED`, with `CHANGES_REQUESTED → IN_PROGRESS` loops, and `BLOCKED` or `NEEDS_OWNER` at any point.

- Every change belongs to exactly one task ID. One task becomes one or a few small commits, never mixed with another task.
- Commit message: `[TASK-ID] <type>: <summary>`, where type is one of `fix`, `test`, `perf`, `security`, `ui`, `ops`, `docs`, `chore`. The body has `Why:`, `What:`, `Verified:` (commands and exit codes) and the trailer `Agent: Antigravity` or `Agent: Claude Code`.
- Stage files by explicit path (`git add <paths>`). Never `git add -A` or `git add .`: the folder contains logs, tarballs and local env files.
- `AI_COLLAB_BOARD.md` and `docs/production-readiness/03-surgical-fix-log.md` are tracked, but **only Claude commits them**, at the end of a review, bootstrap or report turn, as `[BOARD] docs: <summary>`. Antigravity never stages them. A modified board in `git status` is expected and does not make the tree "dirty". `[BOARD]` commits count as approved for merging and are not listed in the ledger.

### 3.4 Verdicts (Claude)

- `APPROVED` — fast-forward `main`, record it in the ledger.
- `APPROVED_WITH_FIXES` — Claude made a small correction itself and committed `[TASK-ID] review-fix: …`, re-ran the same verification, then merged. Allowed only when the fix is within the task's scope, about 30 changed lines or fewer, and changes no API contract, schema, permission, business rule or visual design.
- `CHANGES_REQUESTED` — numbered findings, each with file:line, severity, the expected result and how to verify it. If the same finding comes back unfixed twice, Claude takes the task over (or marks it `NEEDS_OWNER`) instead of looping.
- `REJECTED` — out of scope, wrong approach, or weakens tests or security. Claude reverts the commits on `ag/work` with `git revert` and records why.

### 3.5 Decisions that belong to the owner (`NEEDS_OWNER`)

Agents ask on the board and wait. They never decide these themselves:

- Breaking API change, auth redesign, or any change to roles or permissions.
- New Flyway migration that alters or drops existing data or columns; any data backfill.
- Adding, removing or major-upgrading a dependency (including a unit-test runner or linter).
- Visible UI redesign, copy changes, or new content.
- Raising or relaxing any budget (JS size, Lighthouse, latency) or accepting a known risk.
- Anything touching production: deploy, push, live credentials, live database, real email, DNS or CloudFront.

## 4. Safety boundaries (both agents)

- Local or isolated test environments only: `cvs_inquiry_test`, the SMTP sink, the test IdP. Fail closed if you cannot confirm the environment is the test one.
- Never read, print, copy or commit secrets: `api/.env*`, `.env*.local`, tokens, cookies, passwords. Use synthetic test data. Do not paste personal data into the board, screenshots, logs or commits.
- Never drop or truncate a non-test database, never edit an applied Flyway migration, never disable CSP, CSRF, auth, rate limiting or validation to make a test pass.
- Never make tests pass by deleting assertions, widening accepted status codes, adding sleeps or retries, skipping tests, or blindly updating snapshots.
- Never push, publish, deploy or contact external systems. No load or security scanning against anything except localhost.
- If blocked: record the exact command, error, scope, missing prerequisite and the safe next step on the board, mark the item `BLOCKED`, and continue with independent work.

## 5. Surgical change protocol (every defect)

1. Reproduce and save sanitized evidence to `.qa-evidence/<TASK-ID>/` (git-ignored once `P0-01` is done; Playwright cleans `test-results/` on every run, so do not keep evidence there).
2. Find the root cause and the modules it affects.
3. Write a failing regression test where feasible, and show it failing.
4. Make the smallest safe patch.
5. Re-run the targeted test (now passing), the affected suite and typecheck; inspect your own diff.
6. Record actual commands, exit codes and remaining risk in the task card.

A new feature is out of scope unless the owner asks for it. Visual-only changes are separate tasks from functional fixes.

## 6. Commands, ports and conflicts

| Purpose | Command (PowerShell, repository root unless noted) |
|---|---|
| Typecheck | `npm run typecheck` |
| Release guard | `node tools/test-release-guard.mjs` |
| Production build (dev server stopped) | `npm run build` |
| Web E2E + axe (mocked API, builds into `.next-qa`, port 3100) | `npm run test:e2e` |
| One spec / one test | `npx playwright test tests/e2e/contact.spec.ts` · `-g "<title>"` · `--project=mobile-375` |
| API tests (MySQL test DB) | `cd api; .\gradlew.bat test` |
| Real-stack staff journey (ports 3100, 8090, 8091, 9400, 9425, 9426) | `npx playwright test -c playwright.staff.config.ts` |
| Dev server | `npm run dev` (port 3050) |

- `test:e2e` and the staff suite both use port 3100: **never run them at the same time.**
- Stop `npm run dev` before `npm run build` (both use `.next`), or restart dev afterwards.
- Use `npm ci` only in a clean checkout or when the lockfile changed. Never edit `package-lock.json` by hand.
- Long runs (full E2E, Gradle) can take several minutes. Run them to completion and record the summary line and exit code.

## 7. Scenario matrix (planning allocation: 220 distinct scenarios)

These are planning allocations, not results. **Map existing tests to IDs first**, then add tests only for real gaps. Never manufacture tests to reach a number. A Playwright test that runs in both `desktop-1440` and `mobile-375` is **one** logical scenario with two runs; report logical scenarios and runs separately. Mark scenarios that do not apply as `N/A` with a reason.

| IDs | Domain | Plan | Existing coverage to map first |
|---|---|---:|---|
| AUTH-001..020 | Staff SSO (OIDC), roles staff/manager, session, logout, CSRF on admin POSTs, unauthenticated and wrong-role access to every `/api/v1/admin/**` endpoint, object-level access (claim/assign/status/resume by reference) | 20 | `StaffInboxIntegrationTest`, `tests/staff/staff-inbox.spec.ts` |
| INQ-001..030 | Contact inquiry and service-interest journey: UI → API → MySQL → outbox → SMTP sink → staff inbox; validation, Unicode/Arabic, boundary lengths, duplicate submit, idempotent replay, retry UX | 30 | `contact.spec`, `service-interest.spec`, `InquiryIntegrationTest`, `InquiryLocalIntegrationTest`, `OutboxRepositoryTest`, `SmtpConsumerTest` |
| CAR-001..015 | Careers apply (multipart CV): file type/size/content checks, missing file, filename safety, status changes, resume download authorization | 15 | `careers.spec`, `CareersApplicationIntegrationTest` |
| API-001..020 | Problem-detail error envelope, strict Jackson (unknown fields, trailing tokens, coercion), unsupported methods and media types, payload limits, Origin checks, `Idempotency-Key` rules, OpenAPI vs actual contract, frontend ↔ backend field mapping | 20 | `InquiryLocalIntegrationTest`, `GlobalExceptionHandler` |
| DB-001..020 | Flyway clean install and upgrade from the previous release, constraints and uniqueness, concurrent claim/assign races (synchronized, not sleeps), outbox lease and retry, utf8mb4 Arabic round-trip, time zone, rollback on partial failure | 20 | `LegacyInquiryMigrationTest`, `OutboxRepositoryTest` |
| RES-001..015 | API down/slow/429/5xx shown correctly in the UI, offline submit, SMTP down → outbox retry → `FAILED` + manual recovery (DEPLOYMENT.md §6), API restart mid-flow, rate limiter after restart | 15 | `contact.spec` (mocked errors) |
| UI-001..030 | Every route at 375×812, 390×844, 768×1024, 1440×900, 1920×1080; EN/AR RTL parity; keyboard order, focus, dialogs (apply, leadership modal, clock, assistant, mobile menu), no horizontal scroll, touch targets, axe with no critical/serious issues, 200% text zoom | 30 | `pages.spec`, `i18n.spec`, `leadership-modal.spec` |
| SEC-001..025 | Nonce CSP and headers on every route, XSS through inquiry/application fields rendered in the staff inbox, upload abuse, IDOR on references, `X-Forwarded-For` spoofing vs trusted hops/CIDRs, CAPTCHA/honeypot, assistant route input abuse, secrets in repository and image, `npm audit` / Gradle dependency review, PII in logs | 25 | `IntakeFilterClientIpTest`, `TrustedProxiesTest` |
| PERF-001..015 | Home JS ≤ 500 KB (owner cap), route-level JS, LCP/CLS/INP lab proxies (repeat runs, report spread), API p95 at local representative load, query counts and N+1 in the staff list | 15 | `budgets.spec` |
| VIS-001..015 | WebGL init failure → static fallback, context loss/restore, reduced motion, global motion pause, offscreen/hidden-tab pause, repeated route change without leaks (listeners, GPU resources), mobile DPR, screenshot regression | 15 | `motion.spec` |
| OPS-001..015 | Reproducible builds, release guard, startup guards (missing `SITE_URL`, mail config), health/readiness, CI parity, Docker build + smoke (CI only unless Docker is installed), backup/restore rehearsal on a disposable DB, rollback runbook | 15 | `ci.yml`, `tools/test-*.ps1` |
| **Total** | | **220** | |

For every scenario record in `02-test-matrix.csv`: `id, priority, feature, requirement, layer, fixture, test_path, expected, actual, status, evidence, defect, regression_impact`. Status is one of `PASS`, `FAIL`, `BLOCKED`, `NOT RUN`, `N/A`.

## 8. Project rules both agents must keep

- Copy comes from `content/site.ts` and `content/site.ar.ts`. Any visible string change needs both languages. No invented content; use `[CONTENT_PENDING: …]` for missing approved content.
- Use the design tokens and helpers in `app/globals.css` and `components/ui.tsx`. No hard-coded hex or `rgba()` in components, including inside arbitrary Tailwind values.
- Server Components by default; `"use client"` only for interactivity.
- WCAG 2.2 AA target: one `<h1>` per page, semantic landmarks, visible focus, 44 px targets, 4.5:1 contrast, `prefers-reduced-motion` and the site's motion pause respected.
- CSP stays nonce-based (`proxy.ts`). Do not add `'unsafe-inline'` scripts or external origins.
- Business rules live on the server. UI validation is convenience, never a security control.
- Applied migrations are never edited; add a new `V{n}__*.sql` only with owner approval when it changes existing data.
- 3D and motion: transform/opacity animation, bounded render loops, pause when hidden, dispose owned GPU resources on unmount, content and navigation never depend on WebGL.
- Verify in a real browser at 375 px and 1440 px, not only by HTTP status codes.

## 9. Performance and quality budgets (targets, not results)

| Metric | Target |
|---|---|
| Home JS | ≤ 500 KB (owner decision, Entry 37); other routes: baseline first, flag > 5 % growth |
| LCP / CLS / INP | ≤ 2.5 s / ≤ 0.1 / ≤ 200 ms. Lab runs are proxies; never present them as field data |
| Lighthouse | ≥ 90 on representative public pages under fixed lab settings, repeated runs with spread reported |
| API | p95 ≤ 500 ms reads, ≤ 1 s writes at an agreed local load; 5xx < 0.1 % in steady state |
| 3D | 60 FPS on a capable desktop; 30 FPS or static fallback on low-power; no sustained memory growth over 20 mount/unmount cycles |
| Accessibility | No unresolved critical/serious axe violations on core flows, plus manual keyboard checks |

Anything not measured is reported as `NOT MEASURED`.

## 10. Phases

| Phase | Goal | Exit criteria |
|---|---|---|
| **P0 Bootstrap and baseline** | Git bootstrap, baseline of every suite, inventory and traceability map (route → journey → API → service → table → integration), existing tests mapped into the matrix, risk register | `01-baseline-audit.md` and a first `02-test-matrix.csv` reviewed by Claude; owner has seen the risk-ranked plan |
| **P1 Critical coverage** | Close the highest-risk test gaps (AUTH, CAR upload, INQ integrity, SEC) | New tests merged; each gap either covered or a defect task exists |
| **P2 Surgical remediation** | Fix Critical/High defects first, then Medium/Low | Each defect has a regression test and a merged fix, or an owner decision |
| **P3 UI, accessibility, 3D, performance** | Justified, measured improvements only | Before/after evidence at matching viewports; budgets met or exceptions raised to the owner |
| **P4 Final regression and rehearsal** | Every applicable suite on the final `main` commit; CI config checked; restore and rollback rehearsed locally | Gates in §11 filled in with evidence |
| **P5 Handoff** | Reports and readiness decision | `07-production-readiness.md` written by Claude |

Bounded iteration: after two unsuccessful approaches to the same problem, stop, record what was tried, and move on.

## 11. Release gates (all on the same `main` commit)

| Gate | Pass criteria |
|---|---|
| G1 Build | `npm run typecheck`, release guard, `npm run build`, `gradlew test` compile and pass from a clean state |
| G2 Core journeys | Inquiry, careers apply, staff inbox (sign-in, claim, status, assign, resume) pass on the real stack |
| G3 Security | No open Critical/High; authorization matrix and secret checks pass |
| G4 Data | Constraints, concurrency, Flyway clean + upgrade, isolated restore rehearsal pass |
| G5 Regression | All mandatory suites run, failures resolved, no flaky critical test, every N/A justified |
| G6 UX / a11y | Core journeys usable at all listed viewports in EN and AR; no blocking accessibility defect |
| G7 Performance | §9 budgets met or exceptions explicitly accepted by the owner |
| G8 Operations | Health, logging without PII, configuration guards, release and rollback runbook rehearsed locally/CI |
| G9 Evidence | Every result tied to a commit SHA and environment; nothing invented or hidden |
| G10 Approval | The owner explicitly approves a production deployment |

Decision states: **READY FOR RELEASE APPROVAL** (G1–G9 pass, waiting for G10) · **READY WITH ACCEPTED NON-CRITICAL RISKS** (only owner-accepted Medium/Low risks remain) · **NOT READY** (any mandatory gate fails, is blocked, or lacks evidence). Agents never self-approve a risk.

## 12. Deliverables (`docs/production-readiness/`)

`01-baseline-audit.md`, `02-test-matrix.csv`, `03-surgical-fix-log.md`, `04-security-data-review.md`, `05-ui-performance-report.md`, `06-release-rollback-runbook.md`, `07-production-readiness.md`. The live coordination happens on `AI_COLLAB_BOARD.md`; at the end of each phase Claude appends one summary entry to `AI_HANDOFF.md` (the long-term log), keeping the existing entry format.

## 13. Efficiency

- Read the board first; it tells you the phase, lock, queue and open findings.
- Search before reading (`rg`/grep, targeted file ranges). Do not scan `node_modules`, `.next*`, `api/build`, `_archive`, `design-mockups` or the tarball.
- Run targeted tests while patching; run full suites at phase ends and before merges that touch shared code.
- Never skip a mandatory test to save time or tokens. If you run out of budget, leave the board in a resumable state: what is done, what is pending, the next exact command.
