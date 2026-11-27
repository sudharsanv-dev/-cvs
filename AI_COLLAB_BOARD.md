# AI Collaboration Board — Production Readiness

> **Shared by:** Antigravity (Gemini) = implementer and tester · Claude Code = monitor, reviewer, corrector, gatekeeper · Owner (human) = decisions and approvals
> **Rules:** `docs/production-readiness/00-master-prompt.md` · Role prompts: `docs/production-readiness/agent-prompt-antigravity.md`, `docs/production-readiness/agent-prompt-claude-code.md`

## How to write on this board (both agents)

1. **Re-read this file immediately before every edit.** The other agent may have changed it.
2. Edit only what your role owns (table below). Never reformat, reorder, shorten or delete another author's text.
3. Thread comments are append-only, one line each, signed: `[AG 2026-11-27 16:40]`, `[CC 2026-11-27 16:55]`, `[OWNER 2026-11-27 17:00]`.
4. Make small, targeted edits. Never rewrite the whole file.
5. No secrets, tokens, cookies, passwords or personal data here. Reference evidence by path (`.qa-evidence/<TASK-ID>/…`).
6. Keep it short. When a task is `MERGED`, Claude moves its card to `docs/production-readiness/03-surgical-fix-log.md` and leaves one ledger row here.

| Section | Antigravity may edit | Claude Code may edit | Owner |
|---|---|---|---|
| Control panel | `LOCK` line (take/hand over), `Last updated by` | All of it | All of it |
| Task queue | Status of its own tasks (`IN_PROGRESS`, `READY_FOR_REVIEW`, `BLOCKED`); add rows for new findings with status `PROPOSED` | Everything (order, owner, priority, verdict) | Everything |
| Task cards | **Implementation** part of its tasks; thread replies | **Review** part; thread replies; new cards | Thread replies |
| Commit ledger | Never | Yes (only Claude merges) | — |
| Owner decisions | Add questions | Add questions | **Answers** |
| Blockers | Add / update own | Add / update all | Clear |

---

## Control panel

| Field | Value |
|---|---|
| **Phase** | P0 — Bootstrap and baseline |
| **LOCK** | `CLAUDE — since 2026-11-27 — P0-01` |
| Working branch | `ag/work` (created by task P0-01). The working tree always stays on this branch. |
| Approved branch | `main` (only Claude moves it, fast-forward only) |
| Last approved commit on `main` | — (no git repository yet) |
| Pending review | Run `git log --oneline main..ag/work` |
| Last commit seen by Claude (monitor) | — |
| Release decision | NOT ASSESSED |
| Last updated by | Board created by Claude Code on 2026-11-27 |

Lock values: `FREE` · `ANTIGRAVITY — since <time> — <task IDs>` · `ANTIGRAVITY — reserved by CC at <time> — <task IDs>` · `CLAUDE — since <time> — <task IDs>`.
Phase values: `P0` … `P5` (master prompt §10), `PAUSED` (Claude's monitor loop stops), `DONE`.

---

## Task queue

Status flow: `PROPOSED → TODO → IN_PROGRESS → READY_FOR_REVIEW → APPROVED → MERGED`, with `CHANGES_REQUESTED`, `BLOCKED`, `NEEDS_OWNER`. Risk: `P0` critical, `P1` high, `P2` medium, `P3` low.

| ID | Title | Type | Risk | Owner | Status | Commits | Verdict |
|---|---|---|---|---|---|---|---|
| P0-01 | Git bootstrap: `.gitignore` hardening, secret check, baseline commit on `main`, create `ag/work` | OPS | P0 | Claude | TODO | — | — |
| P0-02 | Baseline run of every suite; record versions, commands, exit codes, timings, existing failures | TEST | P0 | Antigravity | TODO (after P0-01) | — | — |
| P0-03 | Inventory and traceability map (route → journey → API → service → table → integration) | DOCS | P1 | Antigravity | TODO (after P0-01) | — | — |
| P0-04 | Map existing tests into `02-test-matrix.csv`; list gaps per domain | TEST | P1 | Antigravity | TODO (after P0-03) | — | — |
| P0-05 | Review baseline + matrix; risk register; propose P1 task list for the owner | REVIEW | P0 | Claude | TODO (after P0-02..04) | — | — |

---

## Task cards

<!-- Card template (copy for each new task; keep the headings exactly):

### <TASK-ID> — <title>
**Type:** FIX | TEST | PERFORMANCE | SECURITY | UI_POLISH | OPS | DOCS · **Risk:** P0–P3 · **Owner:** Antigravity | Claude · **Scenario IDs:** e.g. AUTH-004, SEC-011

**Goal / acceptance criteria**
- …

#### Implementation (Antigravity writes)
- **Root cause / finding:** …
- **Files changed:** `path` — what changed
- **Tests added/changed:** `path` — what it asserts; shown failing before the fix? yes/no (evidence path)
- **Verification run:** `command` → exit code, summary line (e.g. "12 passed, 0 failed")
- **Evidence:** `.qa-evidence/<TASK-ID>/…`
- **Commits:** `<sha>` `[TASK-ID] type: summary`
- **Risks / not covered:** …

#### Review (Claude Code writes)
- **Verdict:** APPROVED | APPROVED_WITH_FIXES | CHANGES_REQUESTED | REJECTED — <date>
- **Independent re-run:** `command` → exit code, summary
- **Findings:**
  1. [severity] `file:line` — problem → expected fix → how to verify
- **Review-fix commits:** `<sha>` (if any)
- **Merged to main:** `<sha>` (if merged)

#### Thread
- [AG yyyy-mm-dd hh:mm] …
- [CC yyyy-mm-dd hh:mm] …
-->

### P0-01 — Git bootstrap
**Type:** OPS · **Risk:** P0 · **Owner:** Claude · **Scenario IDs:** OPS-001, SEC-020

**Goal / acceptance criteria**
- Add to `.gitignore`: `*.log`, `*.tar.gz`, `.next-ui-qa/`, `.qa-evidence/`, `playwright-report/` (already), any other local artefact found.
- `git init`, dry-run stage (`git add -n .`) and confirm no `.env*` / `api/.env*`, logs, tarballs, build output or secrets are staged.
- Baseline commit on `main`: `[P0-01] chore: baseline snapshot before production-readiness work`.
- Create `ag/work` from it and leave the working tree on `ag/work`.
- Record the baseline SHA in the control panel.

#### Implementation
- (pending)

#### Review
- (n/a — Claude-owned; the owner confirms the baseline SHA)

#### Thread
- [CC 2026-11-27] Board created. Waiting for the owner's go-ahead to run P0-01.

### P0-02 — Baseline run of every suite
**Type:** TEST · **Risk:** P0 · **Owner:** Antigravity · **Scenario IDs:** OPS-001..003

**Goal / acceptance criteria**
- Record Node, npm, Java, Gradle wrapper, MySQL server, Playwright and Edge versions.
- Run and record (command, exit code, duration, summary line, failing test names): `npm run typecheck`, `node tools/test-release-guard.mjs`, `npm run build` (dev stopped), `npm run test:e2e`, `cd api; .\gradlew.bat test`, `npx playwright test -c playwright.staff.config.ts`.
- Docker gates: record as `BLOCKED (Docker not installed locally; CI only)` unless Docker is available.
- **No code changes in this task.** Existing failures become new `PROPOSED` rows, not fixes.
- Output: baseline section of `docs/production-readiness/01-baseline-audit.md`.

#### Implementation
- (pending)

#### Review
- (pending)

#### Thread

### P0-03 — Inventory and traceability map
**Type:** DOCS · **Risk:** P1 · **Owner:** Antigravity · **Scenario IDs:** —

**Goal / acceptance criteria**
- Table: route → user journey → API endpoint → controller/service → table(s) → integration (outbox/SMTP/OIDC) → existing tests.
- Flag orphan routes, dead links/actions, frontend-only validation, API ↔ UI field mismatches, EN/AR content gaps. Facts only, with file:line references.
- Output: inventory section of `01-baseline-audit.md`.

#### Implementation
- (pending)

#### Review
- (pending)

#### Thread

### P0-04 — Existing tests mapped into the matrix
**Type:** TEST · **Risk:** P1 · **Owner:** Antigravity · **Scenario IDs:** all domains

**Goal / acceptance criteria**
- `docs/production-readiness/02-test-matrix.csv` with columns from master prompt §7.
- Each existing Playwright/JUnit test mapped to scenario IDs (logical scenarios, not per-viewport runs).
- Per-domain gap list (planned vs mapped). No new tests yet.

#### Implementation
- (pending)

#### Review
- (pending)

#### Thread

### P0-05 — Baseline review and P1 plan
**Type:** REVIEW · **Risk:** P0 · **Owner:** Claude · **Scenario IDs:** —

**Goal / acceptance criteria**
- Independently re-run a sample of the baseline commands and compare.
- Risk register (Critical/High/Medium/Low) with evidence.
- Proposed P1 task rows; owner questions for anything in master prompt §3.5.

#### Review
- (pending)

#### Thread

---

## Commit ledger (Claude Code only)

| Date | SHA | Task | Author agent | Verdict | On `main` |
|---|---|---|---|---|---|
| — | — | — | — | — | — |

---

## Owner decisions

| # | Asked by | Question | Options | Owner answer | Date |
|---|---|---|---|---|---|
| D1 | CC | May Claude run P0-01 (git init, `.gitignore` update, baseline commit, `ag/work` branch)? | Yes / No | **Yes** (given in the Claude Code chat) | 2026-11-27 |

---

## Blockers

| # | Item | Exact command / error | Needs | Raised by | Status |
|---|---|---|---|---|---|
| B1 | Docker gates (OPS) | `docker` not found locally (2026-11-27) | Docker Desktop, or accept CI-only | CC | OPEN |

---

## Observed at setup (2026-11-27, to be re-verified in P0)

- Not a git repository. No ESLint script and no frontend unit-test runner.
- Local Node v26; `package.json` engines `>=22.12`; CI uses Node 22.
- `AI_HANDOFF.md` is about 150 KB: read "Ground rules" and the last entries only; `grep` for the rest.
- `test:e2e` and the staff suite both use port 3100; never run them together.
- Last recorded web E2E result: 173 passed / 11 skipped (AI_HANDOFF Entry 38) — not re-verified.
