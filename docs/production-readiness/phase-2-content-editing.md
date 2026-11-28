# Phase 2: content editing from the admin panel

Status (2026-11-28): **schema and admin-only backend are in place; nothing is wired to the public
site.** The website still renders `content/site.ts` (English) merged with `content/site.ar.ts`
(Arabic) through `content/index.ts`. Draft saving is behind `CONTENT_EDITING_ENABLED=false`.

## What exists now

| Piece | Where |
|---|---|
| `site_content`, `site_content_revision`, `media_asset` | `api/src/main/resources/db/migration/V8__content_editing_phase2.sql` |
| `admin_audit_log` | `V5__admin_user_and_audit_log.sql` (already used by sign-in, users, email tests) |
| Repository | `api/.../content/ContentRepository.java` |
| ADMIN-only API | `api/.../content/ContentAdminController.java` |
| Feature flag | `content.editing.enabled=${CONTENT_EDITING_ENABLED:false}` |
| Allowed sections | `content.sections` in `application.properties` (the keys of `english` in `content/index.ts`) |
| Tests | `api/src/test/.../ContentAdminIntegrationTest.java` |

### Tables

- **`site_content`**: the current block per key, language and status. Columns: `content_key`,
  `locale` (`en` | `ar`), `section`, `value` (JSON), `version`, `status` (`DRAFT` | `PUBLISHED`),
  `updated_by`, `updated_at` (plus `id`, `created_at`). Unique on `(content_key, locale, status)`,
  so a block has at most one draft and one published row. (`key` is a reserved word in MySQL, hence
  `content_key`.)
- **`site_content_revision`**: every saved version (`DRAFT_SAVED`, later `PUBLISHED`, `ROLLED_BACK`),
  with the full JSON value, who and when. Append-only.
- **`media_asset`**: metadata for uploaded files (`storage_key` points at object storage; bytes are
  not stored in MySQL), `alt_en` / `alt_ar`, size, dimensions, `sha256` for de-duplication,
  soft delete via `deleted_at`.
- **`admin_audit_log`**: who did what (`CONTENT_DRAFT_SAVED`, sign-ins, user changes, `MAIL_TEST`).

### API (ADMIN role, CSRF on writes)

| Method | Path | Notes |
|---|---|---|
| `GET` | `/api/v1/admin/content/settings` | `{editingEnabled, sections}` |
| `GET` | `/api/v1/admin/content?section=&locale=&status=` | block list without values |
| `GET` | `/api/v1/admin/content/{key}?locale=en` | draft / published rows with values |
| `GET` | `/api/v1/admin/content/{key}/history?locale=en` | revisions, newest first (max 100) |
| `PUT` | `/api/v1/admin/content/{key}/draft?locale=en` | `{value, expectedVersion}`; `403` while the flag is off; `409` on a stale version; 256 KB limit |
| `GET` | `/api/v1/admin/media?page=` | media metadata (50 per page) |
| `GET` | `/api/v1/admin/audit?page=` | audit log (100 per page) |

## How `content/site.ts` keys map to rows

`content/index.ts` exports one object per language. Its top-level keys are the **sections**:
`brand, offices, primaryNav, caseStudiesNav, contactCta, legalNav, leaders, home, about, careers,
collections, collectionLabels, caseStudiesPage, insightsPage, careersPage, aboutPage, contactPage,
legalLabels, legalPages, motion, ui`.

A row's `content_key` is the dotted path of a subtree of that object; the first segment is the
`section` (validated against `content.sections`). The `value` is the JSON form of that subtree.

| `content/site.ts` | `content_key` | `section` | `value` |
|---|---|---|---|
| `home.hero` | `home.hero` | `home` | `{ "title": …, … }` (the whole `hero` object) |
| `careers.openings` | `careers.openings` | `careers` | `[ … ]` (the array) |
| `ui.footer` | `ui.footer` | `ui` | `{ … }` |
| `aboutPage` (a whole section) | `aboutPage` | `aboutPage` | `{ … }` |

Rules for the loader that will read these rows (Phase 2b):

1. **English is the source of truth for structure.** An `en` row replaces the subtree at its key.
   Slugs, links, ids, image paths and numbers keep coming from `site.ts` unless a block explicitly
   contains them.
2. **Arabic rows are overlays**, exactly like `site.ar.ts`: an `ar` value may omit fields and is merged
   over the (possibly overridden) English subtree with the same `merge()` rules as `content/index.ts`
   (arrays by index, strings only where the types match). A missing Arabic field falls back to English.
3. **Granularity**: one row per meaningful block (a page section such as `home.hero`), not one row per
   string. Keys can nest up to six segments (`collections.services` is fine); prefer the shortest key
   that an editor would recognise as "one thing on the page".
4. Only `PUBLISHED` rows are ever read by the website. Drafts are visible only in the admin API.
5. Validation: a block's JSON must match the TypeScript type of the subtree it replaces. Generate a
   JSON Schema from the `site.ts` types and validate in the API before publish (not built yet).

## Rollout plan

| Step | What | Risk | Ships behind |
|---|---|---|---|
| 2a (done) | Schema, repository, ADMIN-only read API, draft save | none for visitors | `CONTENT_EDITING_ENABLED=false` |
| 2b | Seed script: export `site.ts` / `site.ar.ts` subtrees as `PUBLISHED` version 1 rows (so the database equals the code) | low | manual run |
| 2c | Publish / rollback endpoints (`POST …/publish`, `POST …/rollback/{version}`): copy a draft or revision into the `PUBLISHED` row atomically, write a revision and an audit entry | low | flag |
| 2d | Website loader: read published blocks from a public, cache-friendly endpoint (`GET /api/v1/public/content/{section}?locale=` with ETag), merge over `site.ts` at request time with short revalidation; **fall back to `site.ts` when the API is unreachable or returns nothing** | medium (build/runtime dependency on the API, Arabic merge) | `CONTENT_SOURCE=db` on the web task |
| 2e | Admin editor UI: per-section forms generated from the schema, side-by-side EN / AR, preview, publish | medium | ADMIN role |
| 2f | Media uploads to object storage (S3), image dimension checks, `alt_en` / `alt_ar` required | medium | ADMIN role |

Each step is independently reversible: turning the flag or `CONTENT_SOURCE` off returns the site to
`content/site.ts` with no data loss (the tables stay in place).

## Decisions the owner still needs to make

- Who may publish: only `ADMIN`, or a separate editor role (an `EDITOR` claim value for SSO users)?
- Media storage: S3 bucket and CDN path (recommended) versus database BLOBs.
- Whether legal pages (`legalPages`) are editable in the panel or stay code-reviewed only.
- Approval flow: is "save draft → publish" enough, or is a second reviewer required?
