# Launch checklist — Cloud Vantage Solutions website

Status after Stage 9 (2026-11-20). Every item must be ✅ (or explicitly accepted by the named owner) before production go-live (plan §15.1 G3).

Legend: ✅ done & verified · ⛔ **launch blocker** · ⚠️ decision/approval needed · 🔧 do during deployment

---

## 1. Content & legal approvals (owner: business / legal)

| | Item | Where |
|---|---|---|
| ⛔ | Approve **Privacy notice**, **Terms**, **Accessibility** pages, then set `approved: true` for each (removes the "Draft for review" label) | `content/site.ts` → `legalPages` |
| ⛔ | Approve all copy marked `// DRAFT` (Home step descriptions & headings, contact subtitle, receipt message, privacy-consent and marketing-consent wording, inquiry heading) | `content/site.ts` (search `DRAFT`) |
| ⚠️ | Confirm case studies stay labelled **Illustrative** (no real clients/results) | `collectionLabels.illustrative*` |
| ⚠️ | Careers: set `ATS_URL` (https) when the recruitment system exists; until then the page shows the email button only | No `ATS_URL` env exists in the code today; linking an ATS needs a code change |
| ⚠️ | Hero/case-study photo is a stock architecture image; replace with approved team photography when available (plan §8.1) | `public/images/architecture.webp` |

## 2. Security (owner: IT / Security)

| | Item | Notes |
|---|---|---|
| ✅ | **CSP decision D5 resolved with nonce-based CSP** (plan §4.4.3 alternative): fresh random nonce per request + `'strict-dynamic'`, **no `'unsafe-inline'` for scripts**. Zero CSP violations on the routes audited at the time at 1440/375px (the site now has 40 public paths x EN/AR = 80 URLs); tests assert nonce, strict-dynamic, no unsafe-inline, and a new nonce per request (Entry 17) | `proxy.ts`, `app/layout.tsx` |
| ⚠️ | Security owner to acknowledge the one remaining relaxation: `style-src-attr 'unsafe-inline'` (inline style *attributes* only, required by `next/image`; `<style>` elements and all scripts stay nonce-locked) | `proxy.ts` |
| 🔧 | Consequence of nonce CSP: pages render per request and send `Cache-Control: no-store`. **CloudFront must not cache HTML** (cache static `/_next/static/*` and `/images/*` only), and the Next.js service must be sized to serve every page view (local TTFB p50 ≈ 6 ms, p95 ≤ 19 ms; plan traffic ≈ 300k views/month) | CloudFront / ECS |
| ✅ | **Spring Boot upgraded 3.5.7 → 4.1.3** (plan §3: 4.x line) with Jackson 3, Testcontainers 2, springdoc 3.2.0. 17 API tests + 10 live checks pass (Entry 16) | `api/build.gradle` |
| ⚠️ | Spring Boot **4.2.0** was released on 2026-11-19. Consider moving to it (or its first patch) after it settles; re-run `gradlew test` and the live checks | `api/build.gradle` |
| 🔧 | Production env for the API: `INQUIRY_TRUSTED_PROXIES_HOPS` = number of proxies that append `X-Forwarded-For` (ALB = **1**) and `INQUIRY_TRUSTED_PROXY_CIDRS` = private VPC/subnet range of the Next.js tasks (e.g. `10.0.0.0/16`). **Wrong values either allow rate-limit spoofing or put all visitors in one bucket** | `api/.../application.properties` |
| 🔧 | `SITE_ORIGINS` = the real https site origin(s) (API rejects other `Origin`s) | env |
| ⚠️ | ASVS L2 checklist, SAST/SCA/DAST/container/IaC scans, external pen test (plan §13, §16.2) — not done in this local build | — |
| ⚠️ | WAF rules + CloudFront/ALB setup (plan §5) — infrastructure not built here | — |
| ✅ | Security headers per §13.3 on every page (nonce CSP from `proxy.ts`; HSTS, nosniff, Referrer-Policy, Permissions-Policy, X-Frame-Options, COOP from `next.config.ts`) — Playwright asserts on the tested routes (40 public paths x EN/AR = 80 URLs exist; the covered set is in the spec) | `tests/e2e/pages.spec.ts` |
| ✅ | API headers: CSP `default-src 'none'; frame-ancestors 'none'`, HSTS (forced, TLS ends at ALB), nosniff, DENY, `Cache-Control: no-store` — asserted by test | `InquiryLocalIntegrationTest` |
| ✅ | Rate limiting 5/min + 20/h per IP; spoofed `X-Forwarded-For` / `X-Real-IP` verified not to bypass | API tests + live check |
| ✅ | No secrets in code/build output (repo scanned for the real DB passwords: 0 hits); credentials only in git-ignored `api/.env*.local` | — |

## 3. Search & AI crawlers (owner: marketing)

| | Item | Where |
|---|---|---|
| 🔧 | At launch only: set `SITE_URL=https://<real domain>` and `SITE_INDEXABLE=true` **at build time** (default build is `noindex` + robots `Disallow: /`) | env |
| ⚠️ | Decide AI crawler policy (plan **D8**) and add per-agent rules | `app/robots.ts` |
| ⚠️ | Old site URLs: if the previous Cloud Vantage site was public, add redirects from old service slugs (`/services/enterprise-platforms` etc.) to the new ones | `next.config.ts` `redirects()` |
| ⚠️ | Analytics + consent (plan **D7**) — then add its hosts to the CSP | `next.config.ts` |

## 4. Performance (owner: engineering)

| | Item | Result |
|---|---|---|
| ✅ | Fonts ≤ 100 KB | 47.3 KB |
| ✅ | Hero (LCP) image ≤ 200 KB | 137.1 KB (graded architecture poster) |
| ⚠️ | Stage 10 First-load JS: Home hard cap ≤ 240 KB (D-M3) | **270.6 KB at Stage 10 (STALE).** That figure included Motion, GSAP and Lenis, which no longer exist: the site has no GSAP, Framer Motion, Lenis or Three.js, and motion is CSS-only. Re-measure with `tests/e2e/budgets.spec.ts` (the 2026-11-28 audit measured about 153-159 KB gz first-load per route). |
| ⚠️ | Stage 10 First-load JS: Inner routes ≤ 170 KB | **STALE (Stage 10 figures included Motion/GSAP, now removed).** Re-measure; see the row above. |
| ⚠️ | Lighthouse mobile run (LCP ≤ 2.5 s, CLS ≤ 0.1, TBT ≤ 200 ms) and a real mid-range Android on 4G — not run in this environment | — |
| ⚠️ | API load test (inquiry p95 ≤ 300 ms at 3× peak, plan TC4) | — |

## 5. Data & operations (owner: engineering / IT)

| | Item | Notes |
|---|---|---|
| 🔧 | Production MySQL: managed RDS MySQL 8.4 (plan §5), dedicated least-privilege app user, Flyway runs `V1__create_inquiry_and_outbox.sql` | — |
| 🔧 | Configure real email/CRM delivery for the outbox (dev consumer only logs) and test it end to end | `api/.../notification` |
| ⚠️ | Backups / restore drill (plan D11: RPO ≤ 15 min, RTO ≤ 4 h) | — |
| ⚠️ | Docker-based Testcontainers test is skipped locally (no Docker); run it in CI | `InquiryIntegrationTest` |
| 🔧 | Local dev database contains ~60 fictitious QA inquiries — never migrate dev data to production | local `cvs_inquiry` |

## 6. How to run the checks

```powershell
# Website: production build + 64 browser tests (pages, headers, CSP, accessibility, contact form, budgets)
npm run test:e2e

# API: 16 tests against the local cvs_inquiry_test database (never the main database)
cd api; .\gradlew.bat test
```
