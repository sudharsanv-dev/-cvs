# Cloud Vantage Solutions — Corporate Website Build Plan

**Revision 2.3 — Dark royal art direction and interaction design** · Nov 19, 2026 · Owner: Sudharsan
**Implementation brief.** Use the existing 21-page Cloud Vantage Solutions repository. Read the scorecard below, then sections 8.1, 8.4, 8.7 and 9.4. First deliver Home, About and Contact as desktop and mobile previews for the owner's visual approval. Roll the approved system through the remaining templates after that review. The commissioning scope is a presentation redesign.

### Design review of the submitted v2.2

Scores are an editorial assessment of the written specification. Each dimension carries two points. One point means a direction exists; two means another designer can execute it and demonstrate acceptance. Prototype and field results are pending.

| Dimension | v2.2 | v2.3 | Review finding and revision |
|---|---:|---:|---|
| Distinctive visual identity | 1.5 | 1.8 | §8.1 specifies palette and scale, but the photo hero could belong to most consultancies. A worker-transfer example now gives the visual story an HCM subject. Art and crop selection still need review. |
| Hierarchy and inquiry journey | 1.8 | 1.9 | The hero CTA and 21-page coverage are strong. The new composition ties each service to a tangible deliverable and gives the contact link a clear place in the reading order. |
| Motion and interaction states | 1.1 | 1.9 | §8.1 caps movement at 12 px while §8.4 allowed 24 px and suggested the hero as a signature moment. The revised storyboard assigns timing, triggers, interruptions and a final static state. |
| Mobile and accessibility | 1.7 | 1.9 | Responsive crops and contrast were specified. Touch disclosure, focus return, live preference changes and rapid input now have explicit behaviors. |
| Performance and verification | 1.7 | 1.8 | §16.1 sets credible budgets. The handoff now requires a motion-on/off trace and evidence on a phone. Device performance depends on the implementation. |
| **Plan score** | **7.8/10** | **9.3/10** | The largest gain is a reproducible motion design. Award the final visual-quality score after reviewing the built pages. |


**Approved stack:** Figma · Next.js (React + TypeScript, App Router) · Tailwind CSS + CSS variables · GSAP (selective) · Java Spring Boot · MySQL 8.4 LTS · Spring Data JPA + Hibernate · Flyway · Managed cloud + CDN + WAF

> **How to read this document**
>
> - **[ASSUMPTION Ax]** — a planning assumption. Numbers that depend on it (cost, timeline, sizing) change if it changes.
> - **[DECISION Dx]** — needs business or architecture confirmation before the gate shown.
> - **Priority:** **P0** = required for launch · **P1** = required if the related condition applies · **P2** = post-launch / scaling.
> - **Classification:** **Mandatory** (initial launch) · **Conditional** (only if a stated requirement exists) · **Future** (scaling enhancement).
> - All performance, cost and timeline figures are **targets or estimates to be verified**, never guarantees.

---

## Table of contents

1. [Executive summary](#1-executive-summary)
2. [Assumptions and open decisions](#2-assumptions-and-open-decisions)
3. [Finalized technology stack](#3-finalized-technology-stack)
4. [Final system architecture](#4-final-system-architecture)
5. [Infrastructure, environments, cost and recovery](#5-infrastructure-environments-cost-and-recovery)
6. [Delivery plan, team and timeline](#6-delivery-plan-team-and-timeline)
7. [Phase 0 — Discovery, requirements and governance](#7-phase-0--discovery-requirements-and-governance-weeks-12)
8. [Phase 1 — UI/UX design in Figma](#8-phase-1--uiux-design-in-figma-weeks-26)
9. [Phase 2 — Frontend development (Next.js)](#9-phase-2--frontend-development-nextjs-weeks-414)
10. [Phase 3 — Backend development (Spring Boot)](#10-phase-3--backend-development-spring-boot-weeks-412)
11. [Phase 4 — MySQL database design](#11-phase-4--mysql-database-design-weeks-48-then-ongoing)
12. [Phase 5 — SEO, AEO and GEO](#12-phase-5--seo-aeo-and-geo-weeks-216)
13. [Phase 6 — Security, accessibility and QA](#13-phase-6--security-accessibility-and-qa-continuous-hardening-weeks-1416)
14. [Phase 7 — DevOps, CI/CD and deployment](#14-phase-7--devops-cicd-and-deployment-weeks-34-then-every-sprint)
15. [Phase 8 — Launch, operations and maintenance](#15-phase-8--launch-operations-and-maintenance-week-17-onward)
16. [Consolidated acceptance criteria](#16-consolidated-acceptance-criteria)
17. [Implementation checklist with dependencies and priorities](#17-implementation-checklist-with-dependencies-and-priorities)
18. [Critical steps that are often missed](#18-critical-steps-that-are-often-missed)
19. [Change log](#19-change-log)
20. [References](#20-references)

---

## 1. Executive summary

Build the corporate website as **statically prerendered Next.js pages served through a CDN**, with **Java Spring Boot as the only backend for business operations** and **MySQL 8.4 LTS as the only application database**. The baseline is deliberately small: one CDN with WAF, one load balancer, two containerized services (Next.js and Spring Boot) and one managed MySQL instance. Everything else — CMS, Redis, search engines, queues, read replicas — is **conditional** and added only when a confirmed requirement justifies it.

Three rules remove the architectural ambiguity of Revision 1:

1. **One owner per responsibility.** Next.js owns presentation, routing, rendering, metadata and SEO. Spring Boot owns validation, business rules, persistence, integrations and any authentication. Next.js never writes to MySQL and has no business API routes or Server Actions that duplicate Spring Boot.
2. **One owner per data type.** Marketing content lives in the repository (baseline) or in a headless CMS (if [DECISION D1] approves one) — never in both, and never in Spring Boot tables. Inquiries and other business records live only in MySQL via Spring Boot.
3. **Durable first, deliver later.** Every form submission is committed to MySQL in the same transaction as an outbox record before the visitor sees "thank you"; CRM and email delivery happen afterwards with retries, so a third-party outage never loses a lead.

**Baseline estimate:** go/no-go at the end of week 16 and production launch in week 17, followed by 4 weeks of hypercare (weeks 17–20). If content or integrations slip, a 2-week contingency buffer (weeks 17–18, used only before launch) moves launch to week 19 at the latest, with hypercare in weeks 19–22 (Section 6.2). These dates hold only under the team and scope assumptions in Section 2. Cloud cost is an **unverified planning range** of roughly USD 300–420 per month for production plus one staging environment, based on US East list prices and before taxes and third-party SaaS; the budget figure will be the AWS Pricing Calculator estimate for the confirmed region, which is required before G1 (Section 5.4). Both must be re-estimated once Phase 0 confirms scope.

---

## 2. Assumptions and open decisions

### 2.1 Planning assumptions

| ID | Assumption | Affects | Confirm by |
|---|---|---|---|
| A1 | 10–20 unique page templates and 30–80 pages at launch | Design and build effort, timeline | G0 (end of week 2) |
| A2 | One language (English) at launch; multilingual is a later phase | IA, routing, hreflang, timeline | G0 |
| A3 | Traffic up to ~300,000 page views/month and up to ~5,000 form submissions/month | Sizing, cost, CDN plan tier | G0 |
| A4 | Primary audience in India → AWS region `ap-south-1` (Mumbai) | Latency, data residency, cost | G0 |
| A5 | Availability target 99.9% per month for the website and inquiry API | Multi-AZ database, 2 tasks per service | G0 |
| A6 | Public visitors do not have accounts or log in | No public authentication | G0 |
| A7 | Final, approved copy and imagery are supplied by Marketing by week 12 | Critical path | G0 |
| A8 | Team as in Section 6.1 is available full-time from week 1 | Timeline | Kickoff |
| A9 | AWS is the approved cloud provider (Azure mapping given in Section 5.6) | Infrastructure, cost | G0 |
| A10 | Content changes are infrequent (weekly or less) and can be published by a deployment | CMS decision (D1) | G0 |

### 2.2 Decisions requiring confirmation

| ID | Decision | Options (recommended first) | Impact | Needed by |
|---|---|---|---|---|
| D1 | Is a CMS required? | (a) No CMS: content in repo as MDX/TypeScript, published by deployment · (b) Headless SaaS CMS · (c) Self-hosted headless CMS | Architecture, cost, +2–4 weeks for (b)/(c) — see 4.3 | G0 |
| D2 | Hosting region and data residency | `ap-south-1` · other region nearest to audience | Latency, legal | G0 |
| D3 | Where do inquiries go? | CRM (name it) · email inbox only · both | Integration module, outbox consumers | G0 |
| D4 | Careers: link to an external ATS, or accept applications and CVs on-site? | Link to ATS · on-site applications | File-upload module, S3, malware scanning, +2 weeks | G0 |
| D5 | CSP approach for static pages | See 4.4.3 — security sign-off required | XSS posture vs static/CDN caching | G1 |
| D6 | Database availability | Multi-AZ (matches A5) · Single-AZ (≈ half the DB cost, longer outage on AZ failure) | Cost, RTO | G1 |
| D7 | Analytics tool and consent platform | GA4 + CMP · privacy-first analytics | Consent design, CSP allow-list | G1 |
| D8 | AI crawler policy (training vs AI search vs user-initiated) | See 12.6 | Visibility in AI products | G1 |
| D9 | Next.js hosting mode | Next.js server on containers (baseline) · static export to S3 | Flexibility vs cost | G1 |
| D10 | Is an internal admin UI needed, or is the CRM/inbox enough? | No admin UI (baseline) · minimal read-only admin | SSO, RBAC, extra screens | G0 |
| D11 | Recovery objectives | Proposed RPO ≤ 15 min, RTO ≤ 4 h for database loss | Backup design, drills | G1 |
| D12 | CloudFront flat-rate plan tier | Pro · Business (private VPC origins, bot management) | Cost, origin exposure | G1 |

---

## 3. Finalized technology stack

These technologies are **approved and fixed**. Versions are the current lines at the time of writing and are pinned in Sprint 1.

| Layer | Final technology | Version policy / notes |
|---|---|---|
| UI/UX design | Figma + tokenized design system (Variables, components, Dev Mode) | Some token/handoff features depend on the Figma plan — confirm in Phase 0 |
| Frontend | Next.js (React + TypeScript, App Router) | Latest stable 16.x at kickoff (16.4 released Oct 2026, ships React 19.3); TypeScript strict |
| Styling | Tailwind CSS + CSS variables | Tailwind v4 CSS-first `@theme` tokens generated from Figma Variables |
| Animations | GSAP + CSS animations, used selectively | `@gsap/react` (`useGSAP`), ScrollTrigger only where justified; review the GSAP licence terms |
| Backend | Java Spring Boot | Latest 4.x GA line (4.1.2 released Oct 2026) on Java 25 LTS (Java 21 acceptable) |
| REST API | Spring Web (MVC) + OpenAPI 3 | springdoc-openapi release line compatible with the chosen Spring Boot major |
| Database | MySQL 8.4 LTS | Managed service (Amazon RDS for MySQL); InnoDB, `utf8mb4` |
| ORM | Spring Data JPA + Hibernate | Native SQL only where an execution plan proves it necessary |
| Database migrations | Flyway | Requires the `flyway-mysql` module; migrations run as a pipeline step |
| Security | Spring Security + HTTPS everywhere + RBAC only where required | OAuth2/OIDC login only if an admin UI exists (D10) |
| Frontend testing | Playwright (E2E, visual, responsive, a11y via axe) + Vitest (unit/component) | |
| Backend testing | JUnit 5 + Testcontainers (real MySQL 8.4) | Plus Spring Boot Test / MockMvc |
| SEO/AEO/GEO | Next.js Metadata APIs + JSON-LD + crawlable, prerendered HTML | `generateMetadata`, `sitemap.ts`, `robots.ts` |
| Infrastructure | Managed cloud (AWS) + CDN (CloudFront) + WAF (AWS WAF) | Terraform for all resources |
| CMS | **Optional** — only if D1 approves | See 4.3 |

**Explicitly out of scope:** Next.js API routes or Server Actions for business logic, any database other than MySQL, client-side-only rendering of indexable content.

---

## 4. Final system architecture

### 4.1 Responsibilities — single owner per concern

| Concern | Owner | Not done by |
|---|---|---|
| Page routing, layouts, rendering (SSG/ISR/SSR), metadata, sitemap, robots, JSON-LD | **Next.js** | Spring Boot |
| UI components, design tokens, animations, client-side UX validation hints | **Next.js** | Spring Boot |
| Authoritative input validation, business rules, persistence | **Spring Boot** | Next.js |
| Inquiry intake, idempotency, outbox, CRM/email delivery | **Spring Boot** | Next.js |
| Authentication/authorization (only if D10 = admin UI) | **Spring Boot** (Spring Security, OIDC) | Next.js |
| Application data (inquiries, outbox, audit, applications if D4) | **MySQL** via Spring Boot only | Next.js, CMS |
| Marketing content (pages, case studies, news) | **Repository (MDX/TS)** — or **headless CMS** if D1 | Spring Boot, MySQL |
| TLS termination at edge, caching, WAF, DDoS, IP rate limits | **CloudFront + AWS WAF** | Application code |
| URL redirects from the old site | **Next.js `redirects`** (versioned in repo) | MySQL table |
| Secrets | **AWS Secrets Manager** | Repository, images, `NEXT_PUBLIC_*` variables |

**Client-side validation rule:** Spring Boot DTO annotations (Jakarta Bean Validation) are the single source of truth. springdoc publishes them as OpenAPI schema constraints; the frontend's TypeScript types and form schemas are **generated** from that contract, so validation rules are never hand-written twice.

### 4.2 Architecture and security boundaries

```mermaid
flowchart LR
    subgraph Internet["Internet (untrusted)"]
        V["Visitor browser"]
        BOT["Search and AI crawlers"]
    end
    subgraph Edge["Edge — CloudFront flat-rate plan"]
        CF["CloudFront CDN<br/>TLS, caching, HTTP/2-3"]
        WAF["AWS WAF<br/>managed rules, IP rate limits"]
    end
    subgraph VPC["AWS VPC — single region, 2 AZs"]
        subgraph Pub["Public subnets"]
            ALB["Application Load Balancer<br/>accepts CloudFront traffic only"]
            NAT["NAT gateway<br/>egress only"]
        end
        subgraph App["Private app subnets"]
            WEB["Next.js server<br/>ECS Fargate x2"]
            API["Spring Boot API<br/>ECS Fargate x2"]
        end
        subgraph Data["Private data subnets"]
            DB[("RDS MySQL 8.4<br/>Multi-AZ, encrypted")]
        end
    end
    subgraph AWSManaged["AWS managed services"]
        SM["Secrets Manager"]
        CW["CloudWatch logs, metrics, alarms"]
        ECR["ECR container images"]
    end
    subgraph Ext["External services (per D3, D7)"]
        CRM["CRM"]
        MAIL["Email (SES / corporate SMTP)"]
        CAP["CAPTCHA verification"]
    end
    V --> CF
    BOT --> CF
    CF --- WAF
    CF -- "pages and /_next/*" --> ALB
    CF -- "/api/*" --> ALB
    ALB -- "default rule" --> WEB
    ALB -- "path /api/*" --> API
    WEB -- "server-side reads only (private network)" --> API
    API -- "JDBC over TLS" --> DB
    API --> NAT
    NAT --> CRM
    NAT --> MAIL
    NAT --> CAP
    WEB -.-> CW
    API -.-> CW
    API -.-> SM
```

**Trust boundaries and rules**

| Boundary | Control |
|---|---|
| Internet → CloudFront | TLS 1.2+ (1.3 preferred), WAF managed rule groups, IP rate-based rules, geo rules if required, DDoS protection included in the plan |
| CloudFront → ALB | ALB security group allows only the CloudFront origin-facing managed prefix list; CloudFront adds a secret origin header that ALB listener rules require (rotated via Secrets Manager). With the Business plan (D12), use VPC origins and keep the ALB private |
| ALB → services | Separate target groups; services accept traffic only from the ALB security group |
| Next.js → Spring Boot | Private network only (ECS Service Connect or internal ALB listener); read-only GET calls at build or render time |
| Spring Boot → MySQL | DB security group allows only the API service; TLS required; least-privilege DB users |
| Egress | Only Spring Boot needs internet egress (CRM, email, CAPTCHA). Next.js egress is limited to build-time/CMS needs |
| Admin (only if D10) | Separate route, OIDC SSO with MFA at the identity provider, RBAC, `noindex`, excluded from CDN caching |

### 4.3 Content strategy and CMS decision

Revision 1 listed a headless CMS, a Spring Boot "Content" module **and** MySQL content tables (`pages`, `posts`, …) at the same time. That gives three owners for the same content and is removed. Exactly one option is chosen at G0:

| Option | Content lives in | Publishing | Choose when | Architecture impact |
|---|---|---|---|---|
| **(a) No CMS — baseline** | Repository: MDX/TypeScript files, images in repo or object storage | Pull request → CI → deploy (≈ 10–20 min) | Content changes weekly or less; developers or a technical editor can publish; no scheduled publishing or multi-step approvals | None. Pages are fully static. No runtime revalidation, no shared cache |
| **(b) Headless SaaS CMS** (e.g. Contentful, Sanity, Storyblok) | Vendor cloud | Editors publish; webhook → Next.js on-demand revalidation (`revalidateTag`) | Non-technical editors publish often; need drafts, previews, roles, scheduling, localization workflows | Adds a vendor contract and DPA; adds a **shared Next.js cache handler** (Redis or S3) because on-demand revalidation must reach every Next.js instance; preview mode routes are dynamic |
| **(c) Self-hosted headless CMS** | Its own database (a separate MySQL schema owned by the CMS, never shared with Spring Boot tables) | As (b) | Data-residency rules forbid SaaS | As (b), plus another service to patch, back up and secure |

Whichever option is chosen, **Spring Boot has no content module and MySQL holds no marketing content tables.** If a page needs business data (for example job openings from the ATS), Spring Boot exposes a read endpoint and Next.js renders it.

### 4.4 Rendering and caching strategy

#### 4.4.1 Rendering by page type

| Page type | Data source | Rendering | Updates |
|---|---|---|---|
| Home, About, Services, Industries, Case studies, Leadership, Legal | Repo (or CMS if D1) | **Static** at build (SSG); `generateStaticParams` for dynamic segments | Redeploy (a) or on-demand revalidation (b/c) |
| News / insights list and detail | Repo (or CMS) | **Static** | Same |
| Contact / inquiry pages | Repo + form component | **Static** page; the form is a small Client Component posting to Spring Boot | — |
| Careers list/detail (if D4 needs it) | ATS via Spring Boot | **Static with time-based revalidation** (e.g. hourly) — requires the shared cache handler if more than one Next.js instance | Revalidation window |
| Thank-you, search results | — | Static; `noindex` | — |
| 404 / error pages | Repo | Static (404 returns HTTP 404) | — |
| Admin (only if D10) | Spring Boot | **Dynamic** (per request), never cached, `noindex` | — |

With Next.js 16.4, new apps enable **Cache Components** by default. Marketing layouts set `export const ensureStatic = 'navigation'` so the build fails if a dynamic component accidentally makes a marketing page request-time rendered.

#### 4.4.2 Caching layers

| Layer | What is cached | TTL / invalidation |
|---|---|---|
| Browser + CDN | Hashed assets under `/_next/static/*` | Next.js sets `public, max-age=31536000, immutable` — never invalidate |
| CDN | Prerendered HTML and RSC payloads | Honour Next.js `Cache-Control` (`s-maxage`, `stale-while-revalidate`); CloudFront invalidation of HTML paths after each deploy |
| CDN | `/api/*` | **Not cached** (except explicitly cacheable public GETs, which send their own `Cache-Control`) |
| Next.js server | Build output and (if ISR) regenerated pages | Local per instance in baseline. **If any runtime revalidation is used with more than one instance, a shared cache handler is mandatory** (Next.js self-hosting guide) |
| Spring Boot | Nothing in baseline | Add Spring Cache (in-memory Caffeine first, Redis only if multi-instance consistency is needed) when a measured hot read exists |

Multi-instance Next.js also needs: a consistent `deploymentId` (version-skew protection) and the same build artifact in every container. If Server Functions are ever introduced, `NEXT_SERVER_ACTIONS_ENCRYPTION_KEY` must be identical across instances — but the baseline does not use Server Functions for business operations.

#### 4.4.3 Content Security Policy versus static rendering (corrected)

Revision 1 required nonce-based CSP **and** SSG/ISR. The Next.js documentation states that nonces require dynamic rendering: with nonces, static optimization and ISR are disabled, CDN caching needs extra work, and Partial Prerendering is incompatible. Both cannot be true at once. Revision 2 decides:

| Route group | CSP approach |
|---|---|
| Static marketing pages (all public pages) | **Static CSP header** set in `next.config` `headers()` and cached with the page. Strict on everything except scripts: `default-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'; img-src 'self' data: <allowed>; connect-src 'self' <analytics>; upgrade-insecure-requests`. Script policy per **D5** below |
| Admin or any page handling sensitive data (only if D10) | **Nonce-based strict CSP** generated per request in `proxy.ts`; these routes are dynamic anyway |

**D5 options for `script-src` on static pages** (security sign-off at G1, after a Sprint 1 spike):

1. **Hash/SRI-based (preferred if the spike passes):** enable Next.js experimental `sri`. Keep it only if production builds run with no CSP violations across all templates in Playwright, because the feature is experimental.
2. **Fallback — not pre-approved:** `script-src 'self' 'unsafe-inline' <allowed analytics hosts>`. `'unsafe-inline'` weakens XSS protection, so it may be used **only** if option 1 fails the spike **and** all four conditions below are completed and recorded before G1:
   1. **Documented risk acceptance** in the D5 ADR: why option 1 failed, the residual risk, the compensating controls, the risk owner and a review date.
   2. **Compensating controls implemented:** no user-generated HTML is rendered, React escaping everywhere, any rich text is sanitized at build time, `dangerouslySetInnerHTML` is banned by lint rule except for the JSON-LD helper, Trusted Types in report-only mode, and CSP violation reporting enabled.
   3. **Testing evidence:** Playwright CSP tests on every template with zero violations, and the external penetration test (weeks 14–15) explicitly scoped to cover XSS on these pages.
   4. **Security sign-off** by the named IT/Security owner, re-confirmed at G3 and re-reviewed whenever Next.js SRI support changes.

   If any condition is missing, the fallback must not be deployed. The alternative is nonce-based CSP with dynamic rendering for the affected routes, accepting its performance and hosting-cost impact.

JSON-LD blocks (`<script type="application/ld+json">`) are data blocks, not executed scripts, so CSP `script-src` does not govern them. They are still parsed as HTML first, so a value such as `</script>` inside the data could close the tag early and inject markup. Every JSON-LD object is therefore serialized by one helper that escapes `<` as the JSON Unicode escape `\u003c` (six literal characters: backslash, `u`, `0`, `0`, `3`, `c`). JSON parsers read it back as `<`, so the structured data is unchanged:

```tsx
// web/lib/seo/json-ld.tsx — the only file allowed to use dangerouslySetInnerHTML
export function JsonLd({ data }: { data: object }) {
  const json = JSON.stringify(data).replace(/</g, '\\u003c');
  return (
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: json }} />
  );
}
```

A unit test asserts that input containing `</script>` serializes to `\u003c/script>` and that the serialized JSON contains no raw `<`.

### 4.5 REST API request/response flows

#### 4.5.1 Inquiry submission (write path)

```mermaid
sequenceDiagram
    autonumber
    participant B as Browser (form Client Component)
    participant E as CloudFront + WAF
    participant A as Spring Boot API
    participant D as MySQL
    participant W as Outbox dispatcher (Spring @Scheduled)
    participant X as CRM / email
    B->>E: POST /api/v1/inquiries (JSON, Idempotency-Key)
    E->>E: WAF managed rules and rate-based rule
    E->>A: Forward via ALB
    A->>A: Bean Validation, honeypot, CAPTCHA token check (if enabled)
    A->>D: BEGIN — INSERT inquiry, INSERT outbox_event — COMMIT
    A-->>B: 201 Created + referenceId (or 400/409/422/429 Problem Details)
    loop Every 30 seconds
        W->>D: Claim due events (FOR UPDATE SKIP LOCKED, short transaction)
        W->>X: Deliver with timeout, outbox id as external idempotency key
        alt Delivered
            W->>D: status = SENT
        else Failed
            W->>D: attempts + 1, next_attempt_at = exponential backoff
        end
    end
```

- **Same origin:** CloudFront routes `/api/*` to Spring Boot, so the browser calls `https://www.example.com/api/v1/...` — no CORS is needed and none is enabled.
- **Response contract:** `201 Created` with `{ referenceId }`. Errors use RFC 9457 Problem Details (`application/problem+json`) with field-level `errors[]` for validation failures.
- **Visitor experience:** the thank-you state is shown only after `201`; on network failure the form keeps the data and retries with the **same** Idempotency-Key.

#### 4.5.2 Server-side reads (only where business data is rendered)

Next.js Server Components call Spring Boot GET endpoints over the private network at build or revalidation time, using the generated typed client. Failures at build time fail the build; failures at revalidation time keep serving the last good page. Browser-side reads of business data are avoided unless the data is per-visitor.

### 4.6 Lead submission reliability

| Mechanism | Design | Why |
|---|---|---|
| Durable intake | Inquiry and its outbox events are written in **one MySQL transaction** before responding | The lead exists once the visitor sees success |
| Transactional outbox | `outbox_event` rows (`INQUIRY_CRM_SYNC`, `INQUIRY_EMAIL_NOTIFY`) processed by a scheduled dispatcher inside Spring Boot | Avoids a message broker in the baseline; no dual-write between DB and CRM |
| Concurrency-safe claiming | `SELECT … FOR UPDATE SKIP LOCKED` in a short transaction that sets a lease (`next_attempt_at = now + 5 min`) and increments `attempts`; delivery happens **outside** the transaction | Safe with 2+ API instances; no ShedLock needed; a crashed worker's events become due again after the lease |
| Idempotency (client → API) | `Idempotency-Key` (UUID created when the form is rendered) stored with a unique constraint plus a SHA-256 hash of the normalized request. Same key + same body → original `201` replayed; same key + different body → `422` | Double-clicks and retries never create duplicate leads (pattern follows the IETF HTTPAPI idempotency-key draft) |
| Idempotency (API → CRM) | Outbox id sent as the external idempotency/reference key, or an upsert on the CRM side | Delivery is at-least-once, so consumers must tolerate replays |
| Retries | Exponential backoff with jitter (1 min, 5 min, 15 min, 1 h, 6 h …), maximum ~24 h, then `FAILED` | Rides out vendor outages |
| Failure recovery | `FAILED` events raise a CloudWatch alarm; runbook: fix cause → reset to `PENDING` via a protected operational endpoint or SQL script; the daily summary email lists undelivered inquiries | No silent loss |
| Spam and abuse | WAF rate-based rule on `POST /api/v1/inquiries`, honeypot field, minimum fill time, CAPTCHA (e.g. Cloudflare Turnstile or WAF CAPTCHA) **only if** spam is observed or expected, server-side verification in Spring Boot | Keeps friction low for real visitors |
| When to add a broker | Add SQS (Future) only if outbox throughput, fan-out to many consumers, or cross-service events exceed what a 30-second poller handles | Avoids premature infrastructure |

### 4.7 Authentication and authorization — only where required

| Surface | Baseline |
|---|---|
| Public pages and inquiry API | Anonymous. No sessions, no cookies set by Spring Boot |
| Spring Boot Actuator | Separate management port, not routed through the ALB except the health path; `health` only, details hidden |
| Admin UI (only if D10) | Spring Security OAuth2/OIDC login with the corporate IdP (Entra ID / Okta), MFA enforced by the IdP, roles mapped from IdP groups (no local password store), session cookie `__Host-` prefixed, `Secure; HttpOnly; SameSite=Lax`, CSRF protection **enabled**, method-level `@PreAuthorize` |
| Operational endpoints (outbox reset, DSAR export) | Not internet-exposed; reachable only from the private network or via an authenticated admin role |

### 4.8 Configuration and secrets management

- **12-factor configuration.** One container image per service promoted through environments; configuration via environment variables and Spring profiles (`application.yml` + `application-{env}.yml`).
- **Secrets** (DB credentials, CRM keys, CAPTCHA secret, origin-verification header) in **AWS Secrets Manager**, injected into ECS task definitions as secrets; DB credentials rotated by RDS/Secrets Manager integration.
- **Next.js:** anything prefixed `NEXT_PUBLIC_` is inlined into the browser bundle at build time — only non-secret, environment-agnostic values may use it.
- **No secrets** in the repository, Terraform state outputs, container images, logs or error responses. Secret scanning blocks commits.
- **Terraform state** in an encrypted, versioned S3 bucket with state locking, in the shared/tooling account.

### 4.9 Error handling, logging and observability

| Area | Design |
|---|---|
| API errors | Global `@RestControllerAdvice` returning Spring's `ProblemDetail` (RFC 9457): `type`, `title`, `status`, `detail`, `instance`, `traceId`, `errors[]`. No stack traces or SQL in responses |
| Frontend errors | `error.tsx` / `not-found.tsx` per route group; form shows field errors from `errors[]`; generic fallback message for 5xx |
| Logging | Structured JSON (Logback JSON encoder; Next.js server logs as JSON), one correlation/trace ID from the edge through Next.js and Spring Boot into log lines. **No PII** (names, emails, messages) in logs — log `referenceId` only |
| Metrics and traces | Micrometer + OpenTelemetry (Spring Boot), OpenTelemetry for Next.js; exported to CloudWatch (baseline) or a SaaS APM (conditional) |
| Error tracking | Sentry or equivalent for frontend and backend (conditional SaaS cost), with PII scrubbing |
| Alarms | 5xx rate, p95 latency, ALB unhealthy hosts, RDS CPU/free storage/connections, outbox `FAILED` count > 0, oldest `PENDING` age > 30 min, certificate expiry, WAF block spikes |

### 4.10 Data classification and flow

| Data | Classification | Stored in | Retention (proposed — Legal to confirm) |
|---|---|---|---|
| Marketing content | Public | Repo / CMS | Indefinite |
| Inquiry (name, email, phone, company, message, consent) | Personal data | MySQL `inquiry` | 24 months, then purge job |
| Outbox payloads | Personal data (copy) | MySQL `outbox_event` | Purge 30 days after `SENT` |
| Job applications and CVs (only if D4) | Personal data, potentially sensitive | MySQL + private S3 bucket | Per HR policy |
| Logs | Operational (no PII by design) | CloudWatch | 30–90 days |
| Analytics | Pseudonymous; consent-dependent | Analytics vendor | Vendor setting per policy |

---

## 5. Infrastructure, environments, cost and recovery

### 5.1 Component classification

| Component | Classification | Justification (requirement) | Maintenance / security impact |
|---|---|---|---|
| CloudFront CDN + AWS WAF (flat-rate **Pro** plan) | **Mandatory** | Performance (edge caching), TLS, DDoS protection, WAF, IP rate limiting; the plan bundles WAF, DNS, logs | Managed; rules in Terraform |
| Route 53 DNS + ACM certificates | **Mandatory** | Domain, TLS (included in the flat-rate plan) | Auto-renewing certificates |
| Application Load Balancer (1, path-based routing) | **Mandatory** | Routes pages vs `/api/*` to two services, health checks, rolling deploys | Managed |
| ECS Fargate — Next.js (2 tasks across 2 AZs) | **Mandatory** (unless D9 = static export) | Serves prerendered pages, image optimization, redirects, headers | Patch via image rebuilds |
| ECS Fargate — Spring Boot (2 tasks across 2 AZs) | **Mandatory** | All business operations; 2 tasks for A5 availability | Patch via image rebuilds |
| RDS for MySQL 8.4, Multi-AZ, automated backups + PITR | **Mandatory** (Multi-AZ per D6) | Durable lead storage, 99.9% target | Managed patching windows |
| NAT gateway (1) | **Mandatory** | Egress for CRM/email/CAPTCHA from private subnets | Single-AZ NAT is an accepted risk for egress-only traffic; leads are already stored before delivery |
| Secrets Manager, ECR, CloudWatch logs/alarms | **Mandatory** | Secrets, images, observability | Low |
| Email sending (SES or corporate SMTP) | **Mandatory** if D3 includes email | Inquiry notifications | SPF/DKIM/DMARC |
| Headless CMS | **Conditional** (D1) | Non-technical editing workflows | Vendor/DPA or self-hosting burden |
| Shared Next.js cache (ElastiCache Redis or S3 handler) | **Conditional** | Only if runtime revalidation (CMS webhooks or time-based ISR) with >1 Next.js instance | Another stateful service |
| S3 private bucket + malware scanning (GuardDuty Malware Protection for S3) | **Conditional** (D4) | On-site CV uploads | Quarantine workflow |
| CAPTCHA service | **Conditional** | Only if spam is observed/expected | Third-party script in CSP |
| CloudFront **Business** plan (VPC origins, bot management) | **Conditional** (D12) | Private ALB, advanced bot control | +USD 185/month vs Pro |
| Site search | **Conditional** | Only if IA requires search; start with a static build-time index (e.g. Pagefind) or MySQL FULLTEXT via Spring Boot | — |
| Redis for API caching/rate limiting | **Future** | Only when a measured need exists | — |
| OpenSearch / Algolia | **Future** | Large content volume, typo tolerance, facets | — |
| SQS / message broker | **Future** | Outbox volume or fan-out beyond a poller | — |
| RDS read replica | **Future** | Read load or reporting that impacts the primary (measured) | — |
| Cross-region DR (snapshot copy, standby) | **Future** | Only if a regional RTO requirement is confirmed | — |

### 5.2 Environments and ownership

| Environment | Where | Purpose | Data | Deploys | Owner |
|---|---|---|---|---|---|
| Local | Developer machines, Docker Compose (MySQL 8.4) | Development | Seed data | — | Each developer |
| Preview (Conditional) | Ephemeral per PR (frontend-only previews) | Design/content review | Seed/mock | Every PR | DevOps |
| Staging | AWS **non-prod account** | Integration, UAT, performance, security tests | Synthetic or anonymized | Every merge to `main` (auto) | DevOps; Tech lead approves config |
| Production | AWS **prod account** | Live site | Real | Approved release (manual gate) | DevOps operates; IT/Security owns account |

- Accounts live in the company's **AWS Organization** (not an agency or personal account): `prod`, `nonprod`, `shared-tooling` (ECR, Terraform state, CI roles).
- Root users locked with hardware MFA; access through IAM Identity Center; CI deploys via **OIDC federation**, not long-lived keys; a documented break-glass role.
- Domain registrar, DNS, analytics, CMP, CRM, Figma and GitHub are owned by **company accounts** with at least two named admins.
- Staging runs on a schedule (scaled to zero nights and weekends) to cut cost.

### 5.3 Network and runtime sizing (baseline, to be load-tested)

| Service | Start size | Scaling rule |
|---|---|---|
| Next.js | 2 tasks × 0.5 vCPU / 1 GB (ARM) | Target tracking on CPU 60% and ALB requests per target; max 4 |
| Spring Boot | 2 tasks × 1 vCPU / 2 GB (ARM), JVM heap ≈ 60–70% of memory | Target tracking on CPU 60%; max 4 |
| MySQL | `db.t4g.small` Multi-AZ, 20–50 GB gp3, storage autoscaling on | Scale instance class if CPU credits or memory pressure appear in load tests |

### 5.4 Estimated monthly infrastructure cost

**Status: unverified planning estimate. It is not a price quote and must not be used as the budget.**

**Assumptions:** A3 traffic, one region, production 24×7, staging scheduled off-hours, on-demand pricing, no reserved capacity or Savings Plans, taxes excluded.

**Price basis:**

- CloudFront flat-rate plan prices (Free USD 0, Pro USD 15, Business USD 200, Premium USD 1,000 per month) come from the official AWS CloudFront pricing page.
- All other unit prices are **US East (N. Virginia, `us-east-1`) list prices taken from third-party summaries**, not from AWS for the target region.
- **Mumbai (`ap-south-1`, assumption A4) has not been priced.** AWS prices differ by region, and Mumbai is usually higher than US East. The only Mumbai figure gathered so far is one third-party listing of about USD 31/month for a single-AZ `db.t4g.small` MySQL instance, against about USD 23/month in US East. It is unverified, and no regional uplift has been applied to the other rows.
- The totals are indicative only; expect at least ±30% variance.

**Required before G1 (architecture sign-off):** DevOps (task T09) prepares an **AWS Pricing Calculator** estimate for the confirmed region (D2), using the sizing in 5.3 and the traffic in A3, and attaches the saved calculator link to the G1 review pack. **G1 cannot pass without it.** Only that calculator estimate, or a later AWS quote, may be used as the budget figure. If D2 changes the region or 5.3 changes the sizing, the estimate is redone.

| Item | Sizing | Indicative USD / month (US East basis, unverified) |
|---|---|---|
| CloudFront flat-rate **Pro** (incl. WAF basic rules, DDoS, DNS, TLS) | 1 distribution, ≤ 10M requests, ≤ 50 TB | 15 |
| ALB + public IPv4 addresses | 1 ALB, low LCU usage | 25–35 |
| ECS Fargate — Next.js | 2 × 0.5 vCPU / 1 GB ARM, 24×7 (≈ USD 0.0324/vCPU-h, 0.0036/GB-h) | ≈ 29 |
| ECS Fargate — Spring Boot | 2 × 1 vCPU / 2 GB ARM, 24×7 | ≈ 58 |
| RDS MySQL `db.t4g.small` Multi-AZ + 20 GB gp3 | Multi-AZ ≈ 2 × single-AZ instance price | ≈ 50 (US East basis); Mumbai not priced — see price basis |
| NAT gateway + EIP + low data processing | 1 NAT (≈ USD 0.045/h) | 35–40 |
| Secrets Manager, ECR, CloudWatch logs/alarms, SES | ~5 secrets, ≤ 10 GB logs/month | 10–30 |
| **Production subtotal** | | **≈ 220–290** |
| Staging (Single-AZ `db.t4g.micro`, 1 task per service, own ALB and NAT, scheduled off-hours) | | **≈ 80–130** |
| **Cloud total (baseline)** | | **≈ 300–420** (US East basis; Mumbai to be priced in the AWS Pricing Calculator) |

**Not included (priced separately in Phase 0):** CMS subscription (D1), CRM, consent management platform, error-tracking/APM SaaS, uptime monitoring, BrowserStack, penetration test (one-off), GitHub plan, domain fees, taxes. **Conditional add-ons:** CloudFront Business plan (USD 200/month instead of 15), shared cache (ElastiCache), malware scanning and S3 (D4).

### 5.5 Backup, recovery and incident procedures

| Scenario | Detection | Recovery procedure | Target (to validate in drills) |
|---|---|---|---|
| Bad application release | Alarms, synthetic checks | ECS deployment circuit breaker auto-rollback, or redeploy previous image tag | ≤ 30 min |
| Bad schema migration | Pipeline/smoke failure | Forward-fix migration (expand/contract keeps old code compatible); PITR only as last resort | ≤ 1 h |
| AZ failure | AWS health, alarms | RDS Multi-AZ automatic failover; ECS tasks reschedule in healthy AZ | Minutes (automatic) |
| Accidental data deletion / corruption | Reports, audit | RDS point-in-time restore to a **new** instance → verify → switch the connection secret → redeploy API | RPO ≤ 15 min, RTO ≤ 4 h (D11) |
| CRM/email outage | Outbox alarms | No action needed for data; outbox retries; reset `FAILED` after fix | No lead loss |
| Credential leak | Secret scanning, GuardDuty | Rotate secret in Secrets Manager, redeploy, review CloudTrail | ≤ 4 h |
| WAF/CDN misconfiguration | Synthetic checks | Revert Terraform change | ≤ 30 min |
| Region outage | AWS health | Not covered by baseline — documented acceptance of risk unless DR is approved (Future) | — |

- **Backups:** RDS automated backups, retention 14 days (proposed), PITR enabled; manual snapshot before every release that contains a migration; optional monthly logical dump (MySQL Shell) to a separate account for long-term retention per policy.
- **Drills:** quarterly restore of a PITR copy into staging, timed and recorded; the measured RTO replaces the target in this table.

### 5.6 Azure equivalent (if A9 changes)

Front Door + WAF (CDN/WAF) · Container Apps or App Service (Next.js, Spring Boot) · Azure Database for MySQL Flexible Server with zone-redundant HA · Key Vault · Azure Monitor/Application Insights · Entra ID. The application architecture is unchanged.

---
## 6. Delivery plan, team and timeline

### 6.1 Team and responsibilities [ASSUMPTION A8]

| Role | Allocation | Responsibilities |
|---|---|---|
| Executive sponsor | As needed | Budget, final sign-off at G0 and G3, conflict resolution |
| Product owner (Marketing) | 50% | Backlog priorities, content ownership, acceptance of each increment |
| Delivery manager / Scrum master | 50–100% | Plan, risks, dependencies, sprint ceremonies, vendor coordination |
| Solution architect / tech lead | 100% | This architecture, ADRs, code reviews, security design, backend lead |
| UX/UI designer | 100% weeks 1–8, then 50% | Research, IA, design system, templates, motion, design QA |
| Content strategist / copywriter | 100% weeks 2–12 (client or agency) | Content inventory, copy, SEO briefs, metadata |
| Frontend developers | 2 × 100% | Design system in code, templates, SEO implementation, frontend tests |
| Backend developer (Spring Boot) | 1 × 100% (with tech lead) | API, MySQL schema, integrations, backend tests |
| QA engineer | 100% from week 4 | Test strategy, automation, cross-browser, UAT support |
| DevOps engineer | 50% | Terraform, CI/CD, environments, monitoring, cost controls |
| SEO specialist | 25–50% | Keyword/topic map, technical SEO checks, redirect map, Search Console |
| Legal / Compliance | As needed | Privacy notice, consent, retention, accessibility statement |
| External auditors | One-off | Penetration test (week 14–15), accessibility audit (week 14–15) |

### 6.2 Phase timeline and gates (baseline estimate)

| Weeks | Workstream | Key deliverables | Gate / checkpoint |
|---|---|---|---|
| 1–2 | Phase 0 Discovery | Requirements, KPIs, content inventory, IA, decisions D1–D4, D10 | **G0 — scope and decisions sign-off (end W2)** |
| 2–3 | Architecture and spikes | ADRs, OpenAPI draft, CSP/SRI spike (D5), region (D2), **AWS Pricing Calculator estimate for the confirmed region (mandatory G1 input, 5.4)** | **G1 — architecture sign-off (end W3)** |
| 2–6 | Phase 1 Design | Wireframes (W2–3), design system (W3–5), high-fidelity templates and prototype (W4–6), usability tests | **G2 — design sign-off (end W6)** |
| 3–4 | Phase 7 Foundations | Repos, CI pipelines, Terraform baseline, staging environment, observability | Pipeline deploys "hello world" to staging (W4) |
| 3–12 | Content production (Marketing) | Copy, imagery, metadata, translations if any | **Content freeze (end W12)** |
| 4–8 | Phase 4 Database | Schema, Flyway V1–Vn, indexes, plans validated | — |
| 4–12 | Phase 3 Backend | Inquiry API + outbox (W5–8), integrations (W8–10), conditional modules (W9–12) | **TC1 — inquiry API contract + integration tests green (end W8)** |
| 4–14 | Phase 2 Frontend | Tokens and components in Storybook (W4–7), templates (W7–11), content integration (W11–13), fixes (W14) | **TC2 — all templates feature-complete (end W11)**; **TC3 — content integrated (end W13)** |
| 2–16 | Phase 5 SEO/AEO/GEO | Keyword/topic map (W2–4), technical SEO built in, redirect map (W10–12), validation crawl (W15) | Included in G3 |
| 14–16 | Phase 6 Hardening | Pen test, accessibility audit, load test, UAT, fixes | **TC4 — audits closed (end W16)** |
| 16 | Go/no-go | Checklist in 15.1 | **G3 — production go/no-go (end W16)** |
| 17 | Phase 8 Launch (scenario A, on time) | Cut-over early in week 17 (15.2), monitoring | Launch |
| 17–20 | Hypercare (scenario A) | Daily triage weeks 17–18, then weekly | Hypercare exit review (end W20) |

#### Launch scenarios — contingency buffer vs hypercare

The 2-week contingency buffer (weeks 17–18) is used **only before launch** and never overlaps hypercare. Exactly one scenario applies, decided at G3 (end of week 16).

| Scenario | Trigger | Go/no-go | Launch | Weeks 17–18 | Hypercare | Hypercare exit |
|---|---|---|---|---|---|---|
| **A — On time** | G3 passed at end of W16 | G3, end W16 | **W17** | Buffer not used; launch week and first hypercare week | **W17–20** | End W20 |
| **B — Delayed (buffer used)** | G3 not passed because of content or integration slips | G3 re-run (**G3b**), end W18 | **W19** | Buffer: close open items, re-test, re-run go/no-go | **W19–22** | End W22 |
| **C — Beyond buffer** | G3b not passed at end of W18 | Sponsor-led re-plan | New date agreed | Buffer consumed | 4 weeks after the new launch week | — |

In scenario A the unused buffer is released, not relabelled as hypercare. Week 19 is the latest launch without a formal re-plan.

### 6.3 Critical path and dependencies

```mermaid
flowchart LR
    G0["G0 Scope and decisions<br/>W2"] --> IA["IA and content inventory<br/>W2-3"]
    G0 --> G1["G1 Architecture<br/>W3"]
    IA --> DS["Design system<br/>W3-5"]
    DS --> G2["G2 Design sign-off<br/>W6"]
    G2 --> TPL["Templates built<br/>W7-11"]
    IA --> CNT["Content production<br/>W3-12"]
    CNT --> FRZ["Content freeze<br/>W12"]
    TPL --> INT["Content integrated<br/>W11-13"]
    FRZ --> INT
    G1 --> API["Inquiry API + outbox<br/>W5-8"]
    API --> CRMI["CRM integration<br/>W8-10"]
    INT --> HARD["Hardening, audits, UAT<br/>W14-16"]
    CRMI --> HARD
    HARD --> G3["G3 Go / no-go<br/>W16"]
    G3 --> LIVE["Launch W17<br/>(W19 if buffer used)"]
```

**Critical path:** G0 → IA → design system → G2 → templates → content integration → hardening → G3 → launch. **Content is the most common cause of delay**; the backend is off the critical path unless CRM access (credentials, sandbox, field mapping) is not available by week 6.

**External dependencies:** CRM sandbox and API credentials (by W6), IdP app registration if D10 (by W8), domain/DNS access (by W10), analytics and CMP accounts (by W8), legal texts (by W12), pen-test and accessibility vendors booked (by W8).

### 6.4 Contingency and scope sensitivity

| Risk / change | Mitigation | Timeline effect (estimate) |
|---|---|---|
| Content late | Agree a **priority page list** at G0 that can launch alone; secondary pages follow in hypercare | Uses the 2-week buffer (scenario B: launch W19) |
| CRM integration late | Launch with email delivery only; the outbox replays stored inquiries to the CRM consumer once it is ready — no data loss | None on launch |
| CMS chosen (D1 b/c) | Add content modelling, previews, webhook revalidation, shared cache | +2–4 weeks |
| Each additional language | Locale routing, hreflang, translation lead time | +2–4 weeks |
| On-site job applications (D4) | Upload pipeline, malware scanning, HR retention | +2 weeks backend |
| Admin UI (D10) | SSO, RBAC, screens, audit log | +2–3 weeks |
| Only one frontend developer | — | +4–6 weeks |

The week-17 launch (week 19 in scenario B) is a **baseline estimate valid only for assumptions A1–A10 and the team above**. Re-plan at G0 if any of them changes.

---

## 7. Phase 0 — Discovery, requirements and governance (weeks 1–2)

No design or code starts until scope, owners, KPIs and compliance obligations are signed off. Most failed corporate sites skip this phase.

### 7.1 Stakeholders and ownership

| Role | Owns |
|---|---|
| Executive sponsor | Budget, final sign-off, conflict resolution |
| Product owner (Marketing) | Backlog, priorities, acceptance |
| Content lead | Copy, imagery, content calendar, editorial workflow |
| Legal / Compliance | Privacy notice, cookie consent, terms, accessibility statement, retention |
| IT / Security | SSO, cloud accounts, domains, DNS, security review |
| Tech lead | Architecture, code quality, non-functional requirements |

### 7.2 Deliverables

1. **Business goals and KPIs** — e.g. qualified inquiries per month, career applications, organic sessions, Core Web Vitals pass rate. Record baselines from the current site.
2. **Audience personas and top tasks** — investors, prospects, job seekers, partners, media. Rank the 5–10 tasks each must complete.
3. **Content inventory and audit** of the existing site: every URL, its traffic, backlinks and fate (keep, merge, rewrite, delete). This feeds the 301 redirect map.
4. **Information architecture** — sitemap, navigation, URL conventions (lowercase, hyphenated, stable slugs), locales.
5. **Functional requirements** — page types, forms and their fields, search (yes/no), languages, publishing workflow — **which drives D1 (CMS)**.
6. **Non-functional requirements** — the targets in Section 16, confirmed or adjusted by the business.
7. **Compliance register** — India DPDP Act 2023 and Rules, GDPR (EU visitors), CCPA/CPRA (California), European Accessibility Act (if selling to EU consumers), cookie/ePrivacy rules, data residency.
8. **Integration inventory** — CRM, ATS, email, analytics, IdP: owner, API access, sandbox, field mapping, limits.
9. **Brand assets** — logo files, brand guidelines, photography rights, font licences for web use.
10. **Budget, timeline, RACI and delivery method** — 2-week sprints, Definition of Done, Jira/Azure Boards, Confluence for ADRs.
11. **Decision log** for D1–D12 with owner and due gate.

### 7.3 Often-missed decisions to make now

- Who publishes content after launch, and who approves it? (Drives D1.)
- Domain, DNS and TLS certificate ownership (often held by a departed employee or agency).
- Analytics and tag governance: who may add scripts? Every new third-party script needs a CSP and privacy review.
- AI crawler policy — separately for **training**, **AI search** and **user-initiated** fetchers (D8, see 12.6).
- Hosting region and data residency for form submissions containing personal data (D2).

### 7.4 Acceptance criteria (G0)

- [ ] KPIs with baselines and owners approved
- [ ] Priority page list and full sitemap approved
- [ ] D1, D2, D3, D4, D10 decided and recorded
- [ ] Integration owners named; CRM sandbox access date committed
- [ ] Compliance register reviewed by Legal
- [ ] Team, budget and baseline timeline re-confirmed against assumptions A1–A10

---

## 8. Phase 1 — UI/UX design in Figma (weeks 2–6)

Design a token-based system first, then pages from its components, so the coded site and the Figma file never drift apart. The visual direction is **premium, restrained and trustworthy** — it should feel like a leading professional-services brand, not a gaming site or an animation showcase.

### 8.1 Cloud Vantage Solutions visual specification

The homepage should feel like a sequence of large editorial photographs. A visitor should understand the Oracle Fusion HCM offer from the first screen and reach an inquiry in one action. Take the scale and pacing of a product launch from the user's [Tesla reference](https://www.tesla.com/). Interpret the Apple reference through continuous rounded edges, legible humanist type and precise spacing. Use original Cloud Vantage art direction, copy and licensed assets throughout.

#### First screen and homepage sequence

1. **Header and hero.** Place the approved cloud wordmark in a quiet navy header, with concise navigation and a visible Contact action. Use a full-width still of a real delivery team at work, or an approved architectural photograph until team photography is available. Place the subject on the right; keep the left third quiet. A navy scrim should remain dense enough to read text over the brightest crop. Show “Oracle Partner”, the heading “Global Oracle Fusion HCM consulting” and one sentence explaining implementation and cloud delivery. Use “Discuss your HCM project” as the primary link to /contact and “Explore services” as a quieter text link. On desktop aim for 75–85svh; allow natural height when content wraps. On mobile, put copy on a solid surface above a separately cropped photo.
2. **Services.** Move into a single generously rounded panel with three linked entries: consulting, implementation and cloud delivery. Give each a concrete outcome, such as mapping an approval workflow, validating a worker migration or rehearsing a release. Stack the entries at narrow widths.
3. **Delivery in practice.** Pair a short illustrative HCM rollout story with one large landscape image and a link to the existing case study. Keep the illustrative label visible. Use the company statement once where it supports the message: “We are committed to providing our customers with exceptional service while offering our employees the best training.”
4. **Contact and footer.** Close with a compact navy inquiry panel, then show the primary inbox, phone, both office locations and legal navigation. Preserve the exact 2026 copyright. Give each section a distinct purpose; avoid repeating the hero pitch.

#### Art direction for the first prototype

**Show the work.** On a 1440 px canvas, align the wordmark, heading and services text to the same left grid line. Allow five columns for the hero copy, one for breathing space and six for the photograph. A strong first choice is a delivery workshop photographed from table height, with people discussing a printed workflow on the right. Keep faces, hands and the subject of the conversation inside the crop. The existing approved architectural still is the fallback. Choose a quiet crop with clean edges for the text side. Use the supplied leadership portraits only for the people they depict.

**Create contrast between sections.** Keep the first image edge-to-edge. Follow it with a quieter navy services spread: a large heading on the left, three rows on the right. Each row has a service name and its output — an approval map, tested configuration or release checklist. Use one blue action per decision point. Reserve the broadest corner radius for the case-study media panel. Repeating a rounded box around every paragraph would flatten the hierarchy.

**Show one worker transfer.** Inside the existing illustrative rollout story, draw three small, labeled states: “Request transfer”, “Approve assignment” and “Check payroll impact”. A single royal-blue connecting rule echoes the stroke of the cloud logo. Use an ordered list in the HTML and draw the rule as a decorative layer. This is a simplified example for the reader, with no client names, employee records or simulated Oracle UI. This panel is the only choreographed illustration on Home.

| View | Required composition |
|---|---|
| 1440 / 1024 px | Photo subject clear of the heading; three process steps read left to right. If the navigation and full wordmark collide, switch to compact navigation before either wraps. |
| 768 px | Use remaining line length to choose the layout. Stack the copy and photo when the heading needs more than three lines. Show the services as full-width linked rows. |
| 360 px and 200% zoom | Keep the heading, positioning sentence and contact CTA together before the image. Render the worker transfer as a vertical ordered list. Native scrolling reaches every detail. |

#### Figma variables and implementation values

| Semantic role | Launch value | Application |
|---|---|---|
| Canvas / raised surface | #0B1020 / #151F35 | Full-width backdrop and inset panels |
| Header / footer | #1E293B | Stable navigation and office information |
| Primary / secondary text | #F8FAFC / #CBD5E1 | Headings, body and supporting copy |
| Primary action / hover | #0066E5 / #1D4ED8 | White text on solid buttons |
| Inline link / focus ring | #93C5FD / #BFDBFE | Underlined links; 3 px offset focus ring on dark surfaces |
| Input border / invalid | #94A3B8 / #FDA4AF | Pair changes of color with labels, icons or error text |
| Corners | 12 px controls, 24 px cards, 36 px feature panels | Reduce large panels to 24 px on mobile; keep full-bleed media edges flush |
| Layout | 4 / 8 / 12 columns | Mobile / tablet / desktop; 20 / 32 / 64 px outer gutters; maximum content width 1280 px |
| Rhythm | 8 px base; 48–112 px section padding | Tight grouping within a section, larger gaps between topics |

Use **self-hosted variable Inter** with system-ui and sans-serif fallbacks, subject to the existing licensed-font and byte budgets. Use one Latin WOFF2 subset for English. Headline size should scale from 40 to 80 px, line-height 1.05 and tracking about −0.035em. Section headings scale from 30 to 52 px. Keep body copy at 16–18 px, line-height 1.55 and around 65 characters per line. Short headings, sentence case and careful line breaks deliver the softer typographic feel. Verify the longest heading at 360 px and 200% zoom.

#### Apply the system to the existing 21 pages

| Template family | Composition and behavior |
|---|---|
| About | Use a restrained editorial intro followed by the four supplied portraits. Preserve each name, role and the approved leadership subtitle. Use four columns on wide displays, two on tablet and one when a name or role would wrap awkwardly. |
| Services and industries, indexes and details | Use simple scan-friendly indexes. On detail pages show a compact title band, readable article body, related navigation and a contextual inquiry link. |
| Case studies and insights, indexes and details | Lead with the problem or question. Keep article prose on a solid surface and images outside the reading column. Use only substantiated results. |
| Careers | Retain the internal page and email CTA while ATS_URL is pending. Keep unverified social profiles out of navigation and structured data. |
| Contact | Use a two-column desktop layout with contact details and a solid raised form. Stack at mobile widths. Preserve field labels, consent, validation, submission receipt and retry states. |
| Privacy, terms, accessibility and error states | Use the same header, footer and focus treatment. Favor fast text-first layouts with short line lengths and a clear route back. |

#### Implementation sequence and visual acceptance

Start from the existing Cloud Vantage Solutions staging repository. Section 8 governs this visual redesign; the historical build phases describe the broader system. Work first in design-tokens, regenerate web/styles/tokens.css and the Tailwind theme, then update shared UI primitives, page templates and content treatments. Preserve the existing URLs, OpenAPI contract, Spring/MySQL intake, outbox, CSP, metadata and staging noindex behavior. Do not provision infrastructure as part of a visual change.

1. Produce desktop and mobile frames for Home, About and Contact. Check that the first screen has a clear reading order, recognizable business offering and one dominant action.
2. Implement the shared shell and these three pages, then extend the system to every template. Keep the hero and its LCP image visible immediately. Use the durations and travel limits in §8.4. Honor reduced motion and ordinary document scrolling. Avoid autoplay hero video and scroll locking.
3. Capture screenshots at 360, 768, 1024 and 1440 px. Check keyboard navigation, visible focus, menu dismissal, form errors, 200% zoom, image crops and text contrast against the actual rendered scrim. Target WCAG 2.2 AA: 4.5:1 normal text, 3:1 large text and essential control boundaries. Keep touch controls at least 44 px tall.
4. Run existing lint, typecheck, unit, production build, bundle budget and Playwright/axe checks. Verify the hero image fits 200 KB, self-hosted fonts total at most 100 KB, and the existing 130/170 KB route JS budgets hold. Compare against Section 16.1 for the full performance gate. Submit screenshots, measurements and outstanding content approvals with the handoff.

### 8.2 Workflow

1. **Research synthesis** — competitor teardown (5–8 sites), stakeholder interviews, analytics from the current site, top-task survey.
2. **Low-fidelity wireframes** — grayscale, mobile-first (360 px), then tablet (768 px) and desktop (1280–1440 px). Validate the sitemap with a tree test or card sort.
3. **Design system** in its own Figma library file:
   - **Variables (tokens):** color (dark royal launch theme), spacing on a 4/8 px scale, radius, typography, breakpoints, elevation, **motion** (durations, easings). Semantic names (`color/text/primary`, not `blue-600`).
   - **Foundations:** 12-column grid, type scale (e.g. 1.25 ratio), icon set, imagery rules.
   - **Components** with variants and auto layout: buttons, links, inputs, selects, checkbox/radio, textarea, cards, header, mega-menu, mobile navigation, footer, breadcrumbs, tabs, accordion, modal, toast, pagination, tables, hero, CTA band, testimonial, logo wall, stats, case-study teaser, forms.
   - **States for every interactive component:** default, hover, focus-visible, active, disabled, loading, success, error, empty.
4. **Page templates** (high fidelity) — one per page type, at three breakpoints, built only from library components, with real or realistic copy (no lorem ipsum on key pages).
5. **Interaction and motion specification** (8.4) annotated on prototypes.
6. **Interactive prototype** of the top tasks; 5–8 moderated usability tests; iterate.
7. **Stakeholder review and sign-off** per template, recorded in Figma comments → **G2**.

### 8.3 Navigation, forms and system states

- **Navigation:** maximum two levels in the main menu; mega-menu only if IA needs it; persistent, visible contact CTA; breadcrumbs on depth ≥ 2; mobile navigation as a labeled disclosure with predictable focus and Escape handling per §8.4.
- **Forms:** minimum fields; visible labels (no placeholder-only labels); inline validation on blur, summary on submit; clear error text that says how to fix; explicit consent text with a link to the privacy notice; designed success, error, retry and rate-limited states.
- **Loading / empty / error:** skeletons only where data loads at runtime; designed 404 and 500 pages with navigation and search/contact routes.

### 8.4 Motion storyboard and component behavior

The reader should be able to stop on any frame and understand the page. Most of the experience is still. Use photography, scale and whitespace for the cinematic first impression; concentrate the expressive movement on the worker-transfer illustration below the fold.

#### Home signature sequence

| Time | What the visitor sees | Build rule |
|---|---|---|
| First paint | All three labels, their descriptions and the case-study link are readable. The connecting rule is present in muted slate. | Prerender the ordered list and the complete base rule. Reserve the diagram dimensions. Mark the decorative overlay aria-hidden. |
| 0–360 ms | A blue accent traces the existing rule from request through approval to payroll. | Start once when at least 40% of the below-fold panel is visible, on wide layouts with motion enabled. Animate the overlay with scaleX from the leading edge. |
| 360–540 ms | The endpoint acquires a blue outline. The eye lands on “Check payroll impact”. | Fade in the endpoint outline. Keep the text and its coordinates stationary. |
| After 540 ms | The diagram rests. The visitor can read the example or follow the case-study link. | No replay on reverse scroll. On route exit dispose of observers and timelines. Back navigation, hydration delays and interrupted playback must leave all three steps legible. |

Use the final static diagram on small screens, with JavaScript off, or with reduced motion. If the user enables reduced motion during playback, cancel immediately and apply the final state. The connector shows sequence only; step numbers and labels carry the same meaning without color.

#### Interaction specifications

Share these design tokens between Figma, Style Dictionary and Storybook: **quick** 120 ms, **standard** 200 ms, **enter** 360 ms, **settle** 180 ms; **ease-out** cubic-bezier(0.2, 0.8, 0.2, 1) and **ease-in** cubic-bezier(0.4, 0, 1, 1). Decorative translation is capped at 12 px. Use transform and opacity for animated layers; apply focus, color and semantic state immediately.

| Surface | Trigger and response | Keyboard, touch and interruption |
|---|---|---|
| Primary CTA | On fine-pointer hover, fade in a lighter blue surface over 120 ms. On press, shift the inner label by 1 px and release on pointer-up. Keep the hit area fixed. | Focus ring appears immediately. Touch activates on the first tap. Cancel restores the resting state. |
| Service row | On hover or focus-within, reveal the accent underline over 200 ms. Output and destination remain visible. | Use a single descriptive anchor per row. Keyboard activation and touch navigate normally. |
| Mobile menu | Prefer the existing native disclosure. Open the panel in normal interaction order; an inner surface may settle by 6 px over 200 ms. | Escape closes and restores focus. A second toggle reverses or cancels the transition immediately. Use a focus trap only for an actual modal dialog. |
| Leadership portraits | Stable portrait, name and role. Preserve eye lines and consistent crop scale. | Every role is readable on touch and keyboard. The About page needs no reveal sequence. |
| Inquiry form | On submit, show “Sending…” immediately. On HTTP 201, replace it with a success message and reference ID. An optional checkmark fades in over 180 ms. | Announce status once. Keep typed values and existing retry behavior; validation moves focus to the appropriate error. Never delay the receipt, a 429 retry instruction or a field error for an animation. |
| Article and legal pages | Still text, visible breadcrumbs and standard link states. | Preserve native history, scroll restoration and text selection. |

Keep hero media, heading and CTA at their final positions from first paint. Reserve GSAP for the signature sequence if it is already within the Home bundle budget; a CSS transform with a one-time intersection trigger is sufficient. Avoid scroll pinning, scroll hijacking, cursor followers, looping glows and full-page route transitions. The normal-flow mobile list is the art-directed alternative to shrinking the desktop animation.

### 8.5 Accessibility built into design (WCAG 2.2 AA)

- Text contrast ≥ 4.5:1 (≥ 3:1 for large text and UI components and focus indicators).
- Visible focus indicator on every interactive element; design standalone touch controls for ≥ 44 × 44 CSS px; audit inline links under WCAG 2.2 target-size rules.
- Never color alone to convey meaning; label every form field; annotate heading order, landmarks and reading order.
- Accessible authentication not applicable to public pages; consistent help (contact link in the same place on every page).

### 8.6 Developer handoff (Figma → React)

1. **Tokens:** export Figma Variables as JSON (Variables REST API or a tokens plugin such as Tokens Studio — availability depends on the Figma plan) → transform with **Style Dictionary** → generate `tokens.css` (CSS custom properties) and the Tailwind v4 `@theme` block. Token changes arrive as a pull request.
2. **Components:** each Figma component maps to one React component in `web/components/ui`, built and documented in **Storybook** with the same variant names; link them with Figma Code Connect where the plan allows.
3. **Dev Mode:** ready-for-dev sections with annotations for behaviour, breakpoints, motion and accessibility.
4. **Assets:** icons as optimized SVG; photography as high-resolution sources — responsive AVIF/WebP is produced by the image pipeline, not exported by hand.
5. **Design QA:** designer reviews each component in Storybook and each template in staging against Figma before it is marked done.

### 8.7 Acceptance criteria (G2)

- [ ] All templates approved at 360, 768 and 1280+ px, with all states
- [ ] Token set complete and exported; contrast checks pass for every text/background pair
- [ ] Motion spec includes reduced-motion behaviour for each animation
- [ ] Usability tests completed; critical findings resolved
- [ ] Legal has approved form consent text and cookie banner design

#### Prototype review and release evidence

1. **First impression.** Show Home at 360 and 1440 px for five seconds each. Ask the §8.2 test participants what the company delivers and where they would start a project discussion. Record exact answers. Aim for at least four of five, or seven of eight, to identify both the Oracle Fusion HCM offer and the inquiry path. If they miss either, revise the heading, image crop or CTA before adding effects.
2. **Story comprehension.** Ask someone unfamiliar with the project to explain the worker-transfer sequence from its still frame. Repeat with motion. If the still fails, improve its labels. If motion draws attention away from the three steps, shorten or remove the trace.
3. **Review packet.** Provide Home, About and Contact frames at 360 and 1440 px; a short capture of the desktop signature; a mobile keyboard/menu and form walkthrough; the same path with reduced motion; and a no-JS screenshot. Include one actual error-and-retry state with synthetic data. Use the approved portraits and wordmark. Get owner feedback on these three templates before the remaining 18 pages.
4. **Runtime gate.** Record a representative mid-range Android device and browser version and a reproducible throttled desktop trace. On the production build, capture the same scroll and menu interaction three times with motion enabled and disabled. Inspect dropped frames, layout shifts, input delay and main-thread work. Investigate any animation-attributable long task over 50 ms. If the effect exceeds a §16.1 budget or causes repeated stutter, ship the static version and keep the measurements.
5. **Regression gate.** Run lint, type checking, unit and browser tests, the production build and the existing route-size checker. Check all 21 public routes for CSP and automated accessibility regressions. Manually verify focus visibility against the photograph and navy surfaces, fast repeated menu toggles, navigation away mid-animation, native back, and live reduced-motion changes. A lab run supplies prototype evidence; report field p75 only when traffic data is available.

---

## 9. Phase 2 — Frontend development (Next.js) (weeks 4–14)

Next.js renders every public page ahead of time, ships as little client JavaScript as possible, and talks to Spring Boot only through the generated, typed API client.

### 9.1 Repository layout

```text
corporate-website/
  web/                              # Next.js (pnpm)
    app/
      (marketing)/
        layout.tsx                  # export const ensureStatic = 'navigation'
        page.tsx
        about/  services/[slug]/  industries/[slug]/
        case-studies/[slug]/  insights/[slug]/  careers/  contact/
      sitemap.ts  robots.ts  not-found.tsx  error.tsx
    components/
      ui/                           # design-system primitives (Storybook)
      sections/                     # page sections composed from ui/
      motion/                       # Client Components wrapping GSAP
    content/                        # MDX / TS content (D1 option a)
    lib/
      api/                          # generated OpenAPI client + types (do not edit)
      seo/                          # metadata and JSON-LD helpers
      analytics/
    styles/  tokens.css (generated)  globals.css
    tests/  e2e/  visual/  a11y/
  api/                              # Spring Boot (Gradle) — see Phase 3
  contracts/openapi.yaml            # generated from api, committed, diffed in CI
  design-tokens/                    # Figma export + Style Dictionary config
  infra/                            # Terraform modules and environments
  .github/workflows/
```

Setup: TypeScript strict, ESLint (including `jsx-a11y` and a rule banning `dangerouslySetInnerHTML` outside the JSON-LD helper), Prettier, Husky + lint-staged, Conventional Commits, Renovate/Dependabot.

### 9.2 Server and Client Component boundaries

| Component | Type | Reason |
|---|---|---|
| Layouts, page sections, cards, content, footer, breadcrumbs, JSON-LD | **Server** (default) | Zero client JS; content in initial HTML |
| Header with mobile menu toggle / mega-menu | **Client** (only the interactive part) | State and focus management |
| Accordion / tabs | Native `<details>` or **Client** leaf | Prefer HTML first |
| Inquiry form | **Client** leaf | Field state, validation hints, submission, retries |
| Consent banner and analytics loader | **Client** | Runs after consent |
| Motion wrappers (`components/motion/*`) | **Client** leaf | GSAP needs the DOM |

Rules: keep `'use client'` at the leaves; pass only serializable props; import server-only modules (internal API base URL, secrets) behind the `server-only` package so they can never be bundled for the browser.

### 9.3 Styling with Tailwind CSS and CSS variables

- Tailwind v4 with tokens declared in `@theme` (generated from Figma) so utilities like `bg-surface` and `text-primary` map to CSS variables.
- No arbitrary values for colors, spacing or typography outside the token set (lint check); component variants via a small variant helper (e.g. `cva`).
- Fonts self-hosted with `next/font` (WOFF2, subset, `display: swap`), at most 2 families and 4 weights.

### 9.4 Animation implementation (GSAP)

- Load GSAP **only in the Client Components that animate**, using `@gsap/react` `useGSAP()` for automatic cleanup; ScrollTrigger only on pages whose motion spec requires it.
- Use `gsap.matchMedia()` with `(prefers-reduced-motion: no-preference)` so reduced-motion users get the static or fade-only variant.
- **Content must be visible without JavaScript:** set the "from" state in JavaScript (e.g. `gsap.from`), never hide content with CSS that only JavaScript reveals — crawlers, no-JS users and slow devices must see the content.
- Never animate the LCP element on load; no layout-triggering properties; respect the JS budget (GSAP counts toward the route's first-load JS where it is used).
- CSS transitions for hover/focus and simple state changes.

### 9.5 Rendering, data and forms

- Rendering per page type as defined in 4.4.1; `ensureStatic = 'navigation'` on marketing layouts.
- **API client:** generated from `contracts/openapi.yaml` (e.g. `openapi-typescript` + `openapi-fetch`, or Orval with zod output). Generated code is never edited by hand; CI regenerates and fails on drift.
- **Forms:** React Hook Form with schemas **generated from the OpenAPI contract**; `Idempotency-Key` created when the form mounts and reused on retry; POST to same-origin `/api/v1/...`; render field errors from Problem Details `errors[]`; handle `429` with the `Retry-After` value.
- **No Next.js Route Handlers or Server Actions for business logic.** Route Handlers are allowed only for framework concerns (e.g. a CMS revalidation webhook if D1 = b/c, verified by a shared secret).
- **Images:** `next/image` with explicit `sizes`, AVIF/WebP, `priority`/`fetchPriority="high"` only on the LCP image, lazy loading elsewhere.
- **Redirects:** old-site 301 map in `next.config` `redirects()` (generated from the redirect spreadsheet), tested in CI.
- **Internationalization (only if multilingual):** locale in the path (`/en/…`), `alternates.languages` for hreflang.
- **Analytics and consent:** the CMP loads first; analytics scripts load only after consent where the law requires it; every third-party host added to CSP explicitly.
- **Errors:** custom `not-found.tsx` (HTTP 404) and `error.tsx`; client errors reported to the error-tracking tool without PII.

### 9.6 Frontend testing

| Test | Tool | Scope | Gate |
|---|---|---|---|
| Unit / component | Vitest + React Testing Library | UI logic, helpers, form behaviour | Blocks merge |
| Component accessibility | Storybook + axe | Every component and variant | Blocks merge on serious/critical |
| End-to-end | Playwright (Chromium, Firefox, WebKit) | Top tasks, form submit/retry/errors, navigation, redirects | Blocks staging promotion |
| Responsive | Playwright projects at 360, 768, 1024, 1440 px + mobile device emulation | Every template | Blocks staging promotion |
| Visual regression | Playwright `toHaveScreenshot` (or Chromatic) | Every template × 3 breakpoints | Reviewed on PR |
| Page accessibility | `@axe-core/playwright` | Every template | Zero serious/critical |
| Performance | Lighthouse CI on key templates (mobile profile) | Budgets in 16.1 | Blocks merge on regression |
| No-JS rendering check | Playwright with JavaScript disabled + raw HTML fetch | Main content, links and metadata present | Blocks release |

### 9.7 Acceptance criteria (TC2/TC3)

- [ ] All templates match Figma at three breakpoints (design QA signed)
- [ ] No route exceeds the JS budget; Lighthouse CI budgets pass
- [ ] All content present in initial HTML with JavaScript disabled
- [ ] Reduced-motion variants verified for every animation
- [ ] Zero serious/critical axe findings; keyboard-only walkthrough of top tasks passes

---

## 10. Phase 3 — Backend development (Spring Boot) (weeks 4–12)

Spring Boot is the single backend for business operations. Start as **one modular-monolith service** with packages per business capability; only build modules that a confirmed requirement needs.

### 10.1 Modules

| Module | Classification | Responsibility |
|---|---|---|
| `inquiry` | **Mandatory** | Contact/demo/partner inquiries: validation, idempotency, persistence, honeypot/CAPTCHA |
| `outbox` | **Mandatory** | Durable delivery of events with retries and backoff |
| `notification` | **Mandatory** if D3 includes email | Email to the sales inbox / autoresponder to the visitor (optional) |
| `integration.crm` | **Conditional** (D3) | CRM client, field mapping, idempotent upsert |
| `careers` | **Conditional** (D4) | Read jobs from ATS for rendering; on-site applications only if D4 |
| `media` | **Conditional** (D4) | Pre-signed S3 uploads, malware-scan status, download links for HR |
| `admin` + `audit` | **Conditional** (D10) | Read-only inquiry views, outbox replay, audit log of admin actions |
| `common` / `config` | **Mandatory** | Problem Details, security config, observability, time/ID utilities |

There is **no content module**: content belongs to the repo or CMS (4.3).

### 10.2 Layering and package structure

`Controller → Service → Repository → MySQL`, packaged **by feature** (`com.company.web.inquiry.{api, service, domain, persistence}`).

- **Controllers:** HTTP mapping, `@Valid` request DTOs, response DTOs; no business logic.
- **Services:** business rules and `@Transactional` boundaries; **no external HTTP calls inside a transaction**.
- **Repositories:** Spring Data JPA; derived queries or `@Query`; native SQL only with a recorded execution plan.
- **DTOs:** Java `record`s; JPA entities never leave the service layer; `spring.jpa.open-in-view=false`.

```java
public record CreateInquiryRequest(
        @NotNull InquiryType type,
        @NotBlank @Size(max = 150) String fullName,
        @NotBlank @Email @Size(max = 254) String email,
        @Size(max = 32) @Pattern(regexp = "^[0-9+()\\-\\s]*$") String phone,
        @Size(max = 150) String company,
        @NotBlank @Size(min = 10, max = 5000) String message,
        @NotBlank @Size(max = 20) String privacyNoticeVersion,
        boolean marketingConsent,
        @Size(max = 200) String website,        // honeypot — checked in the service
        @Size(max = 2048) String captchaToken   // verified only when CAPTCHA is enabled
) {}

public record InquiryCreatedResponse(UUID referenceId) {}
```

```java
@Validated
@RestController
@RequestMapping("/api/v1/inquiries")
class InquiryController {

    private final InquiryFacade facade;

    InquiryController(InquiryFacade facade) {
        this.facade = facade;
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    ResponseEntity<InquiryCreatedResponse> create(
            @RequestHeader("Idempotency-Key") UUID idempotencyKey,
            @Valid @RequestBody CreateInquiryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(facade.submit(idempotencyKey, request));
    }
}
```

The facade performs the CAPTCHA check (external call, outside any transaction), silently returns a success-shaped response for honeypot hits without storing them (and increments a metric), then calls the transactional `InquiryService.submit(…)`, which:

1. looks up the idempotency key — replays the stored response if the request hash matches, returns `422` if it differs;
2. inserts the inquiry and its outbox events in one transaction;
3. on a unique-constraint race (two identical requests at once), re-reads and replays instead of failing.

### 10.3 API conventions

| Topic | Convention |
|---|---|
| Base path and versioning | `/api/v1/...`; additive changes stay in v1; breaking changes create `/api/v2` with `Deprecation` and `Sunset` headers on v1 |
| Resource naming | Plural, kebab-case nouns (`/inquiries`, `/job-openings`); no verbs in paths |
| Payloads | JSON, camelCase, ISO-8601 UTC timestamps, UUID public identifiers (never auto-increment IDs) |
| Status codes | `200` read, `201` create, `204` no content, `400` validation, `404`, `409` conflict, `422` idempotency mismatch, `429` rate limited (`Retry-After`), `5xx` server |
| Errors | RFC 9457 Problem Details everywhere (Spring `ProblemDetail`), with `traceId` and `errors[]` |
| Pagination (if lists exist) | Cursor-based: `?limit=20&cursor=…`, response `nextCursor` |
| Idempotency | `Idempotency-Key` required on non-idempotent public POSTs |
| Caching | Public GETs send explicit `Cache-Control` and `ETag`; POSTs `no-store` |

Example error:

```json
{
  "type": "https://www.example.com/problems/validation-error",
  "title": "Validation failed",
  "status": 400,
  "detail": "One or more fields are invalid.",
  "instance": "/api/v1/inquiries",
  "traceId": "4bf92f3577b34da6a3ce929d0e0e4736",
  "errors": [
    { "field": "email", "message": "must be a well-formed email address" }
  ]
}
```

### 10.4 OpenAPI contract and TypeScript client

1. Draft the contract for review in week 4 (endpoints, schemas, errors) — this is the frontend/backend agreement.
2. Implement in Spring Boot; **springdoc-openapi generates the spec from code**, including Bean Validation constraints (`@Size`, `@NotBlank`, `@Email`, `@Pattern`).
3. The API build writes `contracts/openapi.yaml`; CI fails if the committed file differs from the generated one.
4. A breaking-change check (e.g. `oasdiff`) runs on every PR against `main`.
5. The web build generates the TypeScript client and form schemas from the committed file.
6. Swagger UI is enabled in local and staging only — disabled in production.

### 10.5 Spring Security policy

```java
@Bean
SecurityFilterChain apiSecurity(HttpSecurity http) throws Exception {
    http.securityMatcher("/api/**")
        .authorizeHttpRequests(auth -> auth
            .requestMatchers(HttpMethod.POST, "/api/v1/inquiries").permitAll()
            .requestMatchers(HttpMethod.GET, "/api/v1/public/**").permitAll()
            .anyRequest().denyAll())
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        // Stateless, cookie-less, anonymous endpoints only — CSRF rationale in 13.2.
        .csrf(csrf -> csrf.disable())
        // Same-origin through CloudFront routing; no cross-origin access is granted.
        .cors(cors -> cors.disable())
        .headers(h -> h.contentSecurityPolicy(csp ->
            csp.policyDirectives("default-src 'none'; frame-ancestors 'none'")));
    return http.build();
}
```

- **Deny by default**: every new endpoint must be explicitly permitted.
- If D10 adds an admin UI, it gets a **separate** `SecurityFilterChain` for `/api/admin/**` with OIDC login, session cookies, CSRF **enabled**, and `@PreAuthorize("hasRole('…')")` on services.
- Request body size limit (e.g. 64 KB for JSON) and strict `Content-Type: application/json`.

### 10.6 Transactions, connection pooling and query performance

- Transactions are short and local to one service method; external calls (CRM, email, CAPTCHA) never run inside them.
- **HikariCP** (Spring Boot default): start with `maximumPoolSize = 10` per instance, `connectionTimeout = 3s`; keep `instances × poolSize` well below the RDS `max_connections` for the instance class (leave headroom for migrations and operations). Virtual threads (Java 21+) do not increase database capacity — the pool remains the limit.
- Hibernate: `open-in-view=false`, explicit fetch plans, JDBC batch inserts where useful, no N+1 queries (verified by tests that count statements on hot paths).
- Every repository query on a hot path has an execution plan recorded (11.4).

### 10.7 Backend testing

| Test | Tool | Gate |
|---|---|---|
| Unit | JUnit 5 + Mockito | ≥ 80% line coverage on service/domain packages (JaCoCo); blocks merge |
| Persistence and migrations | Testcontainers MySQL 8.4 running all Flyway migrations | Blocks merge |
| Web layer | Spring Boot Test + MockMvc: validation, Problem Details, security rules | Blocks merge |
| Idempotency and outbox | Integration tests for replay, conflict, concurrent duplicates, retry/backoff, lease expiry | Blocks merge |
| Contract | Generated spec diff + breaking-change check | Blocks merge |
| Integration (CRM/email) | Against vendor sandbox or WireMock stubs; failure-injection tests | Blocks staging promotion |

### 10.8 Acceptance criteria (TC1)

- [ ] `POST /api/v1/inquiries` meets the contract; all error cases return Problem Details
- [ ] Duplicate submissions with the same key never create duplicate rows (tested concurrently)
- [ ] With the CRM stubbed as down, inquiries are stored, retried and delivered after recovery
- [ ] Security rules deny every unlisted endpoint
- [ ] p95 server latency for inquiry creation within budget at 3× projected peak (16.1)

---

## 11. Phase 4 — MySQL database design (weeks 4–8, then ongoing)

Model only the data Spring Boot owns, index for the queries that actually run, prove each index with an execution plan, and change the schema only through Flyway.

### 11.1 Conventions

- MySQL 8.4 LTS, InnoDB, `utf8mb4` / `utf8mb4_0900_ai_ci`, server time zone UTC, `DATETIME(3)` stored as UTC.
- Primary key `BIGINT UNSIGNED AUTO_INCREMENT` for joins; `public_id BINARY(16)` (UUID v7) for anything exposed outside the API.
- `snake_case` names; index prefixes `idx_`, `uq_`, `ft_`; foreign keys enforced where a real relationship exists.
- Enumerations validated in Java; stored as short `VARCHAR` or `ENUM` (changing an `ENUM` requires a migration).
- Personal data limited to what forms collect; retention enforced by purge jobs (4.10).
- Parameter group: `require_secure_transport=ON`, slow query log on (`long_query_time=0.5`), Performance Schema on.

### 11.2 Schema

| Table | Classification | Purpose |
|---|---|---|
| `inquiry` | **Mandatory** | One row per accepted inquiry, including consent and idempotency data |
| `outbox_event` | **Mandatory** | Pending/sent/failed deliveries to CRM and email |
| `flyway_schema_history` | **Mandatory** (managed by Flyway) | Migration history |
| `audit_log` | **Conditional** (D10 or operational endpoints) | Who did what, when, to which record |
| `job_application`, `application_attachment` | **Conditional** (D4) | On-site applications; files in S3, metadata here |

No `pages`, `posts`, `categories`, `media_assets`, `users`, `roles` or `redirects` tables — content is in the repo/CMS, redirects are in Next.js config, admin identities and roles come from the IdP.

```mermaid
erDiagram
    INQUIRY ||--o{ OUTBOX_EVENT : "produces"
    JOB_APPLICATION ||--o{ OUTBOX_EVENT : "produces (only if D4)"
    JOB_APPLICATION ||--o{ APPLICATION_ATTACHMENT : "has (only if D4)"
    INQUIRY {
        bigint id PK
        binary16 public_id UK
        char36 idempotency_key UK
        binary32 request_hash
        varchar inquiry_type
        varchar email
        datetime created_at
    }
    OUTBOX_EVENT {
        bigint id PK
        varchar aggregate_type
        bigint aggregate_id
        varchar event_type
        json payload
        varchar status
        smallint attempts
        datetime next_attempt_at
    }
```

`outbox_event` refers to its source by `aggregate_type` + `aggregate_id` (no foreign key), so one table serves inquiries and applications.

### 11.3 DDL (Flyway `V1__create_inquiry_and_outbox.sql`)

```sql
CREATE TABLE inquiry (
  id                      BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  public_id               BINARY(16)      NOT NULL,
  idempotency_key         CHAR(36)        NOT NULL,
  request_hash            BINARY(32)      NOT NULL,
  inquiry_type            VARCHAR(40)     NOT NULL,
  full_name               VARCHAR(150)    NOT NULL,
  email                   VARCHAR(254)    NOT NULL,
  phone                   VARCHAR(32)     NULL,
  company                 VARCHAR(150)    NULL,
  message                 TEXT            NOT NULL,
  privacy_notice_version  VARCHAR(20)     NOT NULL,
  marketing_consent       TINYINT(1)      NOT NULL DEFAULT 0,
  source_path             VARCHAR(500)    NULL,
  utm_source              VARCHAR(100)    NULL,
  utm_medium              VARCHAR(100)    NULL,
  utm_campaign            VARCHAR(100)    NULL,
  created_at              DATETIME(3)     NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  UNIQUE KEY uq_inquiry_public_id (public_id),
  UNIQUE KEY uq_inquiry_idempotency_key (idempotency_key),
  KEY idx_inquiry_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;

CREATE TABLE outbox_event (
  id               BIGINT UNSIGNED   NOT NULL AUTO_INCREMENT,
  aggregate_type   VARCHAR(40)       NOT NULL,
  aggregate_id     BIGINT UNSIGNED   NOT NULL,
  event_type       VARCHAR(60)       NOT NULL,
  payload          JSON              NOT NULL,
  status           ENUM('PENDING','SENT','FAILED') NOT NULL DEFAULT 'PENDING',
  attempts         SMALLINT UNSIGNED NOT NULL DEFAULT 0,
  next_attempt_at  DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  last_error       VARCHAR(1000)     NULL,
  created_at       DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  updated_at       DATETIME(3)       NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                                     ON UPDATE CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_outbox_due (status, next_attempt_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
```

Dispatcher claim query (runs in a short transaction, then the transaction updates `next_attempt_at` to the lease time and increments `attempts` before committing):

```sql
SELECT id, aggregate_type, aggregate_id, event_type, payload, attempts
FROM outbox_event
WHERE status = 'PENDING'
  AND next_attempt_at <= UTC_TIMESTAMP(3)
ORDER BY next_attempt_at
LIMIT 20
FOR UPDATE SKIP LOCKED;
```

### 11.4 Indexing strategy — validated, not assumed

Revision 1 claimed indexes were "covering" and "served entirely" by an index without evidence. Revision 2 treats every index as a **hypothesis until an execution plan proves it**.

| ID | Query (hot path) | Index | Expected plan (to verify) | Status |
|---|---|---|---|---|
| Q1 | Idempotency lookup `WHERE idempotency_key = ?` | `uq_inquiry_idempotency_key` | Single-row unique lookup | To validate |
| Q2 | Outbox claim (11.3) | `idx_outbox_due (status, next_attempt_at)` | Range scan on index, no filesort, rows examined ≈ LIMIT | To validate |
| Q3 | Alarm metrics: count `FAILED`; oldest `PENDING` | `idx_outbox_due` (leftmost prefix) | Index-only range | To validate |
| Q4 | Inquiry retention purge `WHERE created_at < ? LIMIT 1000` | `idx_inquiry_created_at` | Range scan | To validate |
| Q5 | Outbox purge `WHERE status = 'SENT' AND next_attempt_at < ?` | `idx_outbox_due` | Range scan | To validate |
| Q6 | Data-subject request lookup `WHERE email = ?` (rare, manual) | **None in baseline** | Full scan acceptable at small volume | Add `idx_inquiry_email` only if the plan at projected volume exceeds the budget |

**Validation procedure (DoD for every new query or index):**

1. Load staging with synthetic data at **3× the projected 2-year volume** (e.g. ≥ 150,000 inquiries, ≥ 300,000 outbox rows under A3).
2. Run `EXPLAIN ANALYZE` (`FORMAT=TREE`) — note it **executes** the statement, so run it on staging, and analyze the `SELECT` part of locking queries.
3. Record the plan, rows examined vs returned, and timing in the PR; the hot-path query must meet 16.1 (p95 ≤ 50 ms at that volume).
4. Watch the slow query log and `performance_schema` statement digests in staging and production; review monthly.
5. Before dropping an index, make it `INVISIBLE`, observe for a release cycle, then drop.

General rules retained from Revision 1: equality columns before range/sort columns in composite indexes (leftmost-prefix rule), unique constraints for business rules, keyset pagination instead of large `OFFSET`, no functions on indexed columns in `WHERE` (use generated columns), no leading-wildcard `LIKE` on hot paths, no indexes on low-cardinality columns alone.

### 11.5 Migrations (Flyway)

- Files `V{n}__{description}.sql` in `api/src/main/resources/db/migration`; applied migrations are never edited.
- Migrations run as a **dedicated one-off ECS task with the `migrator` DB user** in the pipeline before the new API version rolls out — not from every application instance at startup.
- **Expand → migrate → contract:** add nullable columns/tables first, deploy code that writes both, backfill, then remove old structures in a later release, so the previous application version keeps working during rollback.
- Large data changes run in batches; long-running DDL is checked for locking behaviour on staging first.
- CI applies all migrations to an empty MySQL 8.4 (Testcontainers) and to a copy of the previous release's schema.

### 11.6 Access, backups and restoration

| DB user | Privileges | Used by |
|---|---|---|
| `app_rw` | `SELECT, INSERT, UPDATE, DELETE` on the application schema | Spring Boot |
| `migrator` | DDL on the application schema | Flyway task only |
| `readonly` | `SELECT` | Operations, data-subject requests |
| Master user | All | Break-glass only; credentials in Secrets Manager |

Backups, PITR, restore drills and RPO/RTO follow 5.5. A restore is considered successful only when the API runs against the restored instance and a smoke test passes.

### 11.7 Acceptance criteria

- [ ] All migrations apply cleanly to empty and previous-release schemas
- [ ] Q1–Q5 plans recorded at 3× volume and within budget
- [ ] Least-privilege users in place; application cannot run DDL
- [ ] PITR restore rehearsed once before G3 with measured RTO

---
## 12. Phase 5 — SEO, AEO and GEO (weeks 2–16)

All three depend on the same foundation: fast, prerendered, crawlable HTML with clear structure, accurate structured data and genuinely useful, expert content. Good implementation **improves eligibility**; it does **not guarantee** indexing, rankings, rich results, AI Overview appearances or AI citations, and this plan makes no such promise.

| | SEO | AEO (answer engine optimization) | GEO (generative engine optimization) |
|---|---|---|---|
| Goal | Be crawled, indexed and ranked in classic results | Be a clear, extractable answer (featured snippets, People Also Ask, voice) | Be retrievable and citable by AI search features and assistants |
| Main levers | Technical health, content quality, links | Question-led structure, concise answers, consistent facts | Crawler access, entity clarity, specific and sourced facts, third-party presence |

### 12.1 Crawlable, prerendered content (corrected)

Revision 1 said search and AI engines "index HTML, not client-side JavaScript". That overstated it. Google crawls, **renders JavaScript** in a headless Chromium and indexes the rendered HTML, but pages wait in a rendering queue that can take longer than a few seconds, and Google notes that **not all bots can run JavaScript**. Therefore:

- Every indexable page is **prerendered** (Section 4.4) so its main content, links, headings, metadata and JSON-LD are in the initial HTML response.
- Navigation uses real `<a href>` links; no content depends on client-side fetching, hover or scroll to appear.
- Release check: fetch raw HTML (no JavaScript) for each template and assert content and metadata are present (9.6).

### 12.2 Technical SEO with Next.js Metadata APIs

- **Metadata:** `metadataBase` in the root layout; `generateMetadata` per route for `title`, `description`, `alternates.canonical`, `openGraph`, `twitter` and `robots`; a title template (`%s | Company`).
- **Titles and descriptions (corrected):** no hard character limits. Google states there is no limit on meta description length and truncates snippets to fit the device. Write unique, descriptive titles and descriptions with the most important words first; the CMS/editor shows a preview, not a hard cap.
- **Canonical URLs:** self-referencing canonicals, one URL per piece of content, consistent trailing-slash and lowercase policy, `www` vs apex resolved to one host.
- **hreflang (only if multilingual):** `alternates.languages` per locale plus `x-default`.
- **Sitemaps and robots:** `app/sitemap.ts` (split by type when large; `lastModified` only when content really changed) and `app/robots.ts` (12.6). Staging is protected by authentication or `noindex` headers, not by robots.txt alone.
- **Status codes and redirects:** single-hop 301s for every old URL with traffic or backlinks; real 404 for missing pages; no soft-404s.
- **Semantic HTML:** one `h1`, logical heading order, landmarks, descriptive alt text, breadcrumbs, meaningful internal link text, related-content links between services, industries, case studies and insights.
- **Open Graph / social:** `opengraph-image` per template (static or generated at build).
- **Core Web Vitals:** budgets in 16.1, measured in the field.
- **Webmaster tools:** verify Google Search Console and Bing Webmaster Tools; submit sitemaps; IndexNow (supported by Bing and some other engines, not Google) for faster discovery of changed URLs.

### 12.3 Structured data (JSON-LD)

Markup must describe content that is **visible on the page**; mismatched markup is a policy violation.

| Page | Schema.org types |
|---|---|
| Home (and/or About) | `Organization` (name, logo, URL, `sameAs` official profiles, contact points), `WebSite` |
| Pages with breadcrumbs | `BreadcrumbList` |
| News / insights | `Article` or `NewsArticle` with `author` (`Person` with profile page), `datePublished`, `dateModified` |
| Job detail pages (only if full listings are hosted on-site, D4) | `JobPosting` (eligible for Google's job experience if guidelines are met) |
| Offices | `Organization` / `LocalBusiness` with `PostalAddress` where appropriate |
| FAQ blocks | `FAQPage` — Google shows FAQ rich results only for a limited set of authoritative sites, so treat it as machine-readable Q&A, not a rich-result expectation |
| Events / webinars | `Event` |

Generated by typed helpers in `web/lib/seo`, validated in CI against Schema.org types and manually in Google's Rich Results Test for each template.

### 12.4 AEO — answer-focused content architecture

1. Research real questions (Search Console queries, People Also Ask, sales and support logs).
2. Use question-shaped H2/H3 headings with a short, direct answer immediately below, then supporting detail.
3. Use lists, steps and comparison tables where the answer is a list, process or comparison.
4. Maintain a FAQ hub and short FAQ blocks on service pages; keep facts identical everywhere they appear.
5. Show expertise (E-E-A-T): named authors with bios and credentials, review dates, cited sources.

### 12.5 GEO — brand and entity clarity, citable content

1. **Entity consistency:** the same legal name, description, address, leadership and contact details on the site, LinkedIn, Google Business Profile, Crunchbase and other official profiles; Wikidata/Wikipedia only where the company is genuinely notable.
2. **Citable content:** original data, case-study numbers with context, clear definitions, one-sentence claims supported by sources.
3. **Freshness:** visible "last updated" dates on time-sensitive content; retire or update stale pages.
4. **Third-party presence:** reputable press, analyst coverage, review sites and industry directories.
5. **No special files are required:** Google states that no new machine-readable files, "AI text files" or special schema are needed for AI Overviews or AI Mode. An `llms.txt` file is therefore **optional and low priority**, with no established benefit; do not spend launch effort on it.

### 12.6 AI crawler policy (accurate distinctions) — [DECISION D8]

Different tokens control different things. Blocking a **training** crawler does not remove a site from that vendor's **search** product, and vice versa.

| Vendor | Token | What it controls (per vendor documentation) |
|---|---|---|
| Google | `Googlebot` | Google Search crawling — including AI Overviews and AI Mode, which use the Search index |
| Google | `Google-Extended` (robots.txt token, no separate crawler) | Use of content for Gemini model training and grounding in Gemini Apps / Vertex AI. **Does not affect Google Search inclusion or ranking** |
| Google | Search Console → Settings → *Search generative AI* control (rolled out to all sites by Aug 31, 2026) | Opt out of AI Overviews, AI Mode and Discover generative features without affecting classic ranking/indexing. Also: `nosnippet`, `data-nosnippet`, `max-snippet` |
| OpenAI | `OAI-SearchBot` | Appearance in ChatGPT search answers (sites opted out are not shown, except as navigational links) |
| OpenAI | `GPTBot` | Use of content for training foundation models |
| OpenAI | `ChatGPT-User` | User-initiated fetches; robots.txt rules may not apply |
| Anthropic | `Claude-SearchBot` | Indexing for search quality in Claude |
| Anthropic | `ClaudeBot` | Collection for model training |
| Anthropic | `Claude-User` | User-initiated retrieval |
| Others (Microsoft/Bing Copilot, Perplexity, Apple, …) | See each vendor's documentation | Re-check before launch; tokens change |

**Recommended default (business to confirm):** allow search engines, AI search crawlers and user-initiated agents (visibility); decide training crawlers separately on legal/brand grounds. **Watch item:** Google plans to honour the shared AIPREF training-preference signal (`user-agent: __usage_ai-training`) from early 2027; review the policy then.

Example `app/robots.ts` output (training opt-out shown only as an example of D8):

```text
User-agent: *
Allow: /
Disallow: /api/

User-agent: GPTBot
User-agent: ClaudeBot
User-agent: Google-Extended
Disallow: /

Sitemap: https://www.example.com/sitemap.xml
```

Pages that should not be indexed (thank-you, search results) use `noindex` and must **not** be blocked in robots.txt, otherwise crawlers cannot see the `noindex`.

### 12.7 Measurement — responsible and realistic

| Signal | Source | Caveat |
|---|---|---|
| Impressions, clicks, queries, indexing | Google Search Console (AI Overviews/AI Mode traffic is included in the Web search type; use generative-AI performance reports where available) | Sampled/aggregated |
| Bing and Copilot visibility | Bing Webmaster Tools | — |
| AI referral sessions | Analytics referrers such as `chatgpt.com`, `perplexity.ai`, `copilot.microsoft.com`, `gemini.google.com` | **Undercounted** — many AI-originated visits carry no referrer |
| AI citations | Monthly panel of 20–30 buyer questions across assistants, logged manually | Answers vary by user, location, time and model; a monitoring signal, **not a KPI with guaranteed outcomes** |
| Crawler activity | CDN/WAF logs and bot analytics | Verify bots by vendor-published IP ranges where available; user-agent strings can be spoofed |

### 12.8 Content operations

- Keyword and topic map per page before copywriting; pillar pages with supporting articles.
- Editorial checklist per page: title, description, slug, headings, alt text, internal links, structured data fields, last-reviewed date.
- Monthly report: organic sessions and conversions, Search Console coverage and Core Web Vitals, AI referrals and citation-panel notes.

### 12.9 Acceptance criteria

- [ ] Every indexable template: unique title and description, self-canonical, content and metadata present without JavaScript
- [ ] Sitemap valid; robots policy matches D8; staging not indexable
- [ ] JSON-LD valid with zero errors in Rich Results Test for each template type; matches visible content
- [ ] 100% of mapped legacy URLs return a single 301 to a 200 page
- [ ] Search Console and Bing Webmaster Tools verified before launch

---

## 13. Phase 6 — Security, accessibility and QA (continuous; hardening weeks 14–16)

Security and testing run in every sprint through the pipeline. The hardening window is for the external penetration test, the accessibility audit, load testing and UAT — not for first-time testing.

### 13.1 Verification standard

**OWASP ASVS (current version) Level 2** is the verification baseline. Each requirement is mapped to a control, a test or an explicit "not applicable" with reason in a tracked checklist. Highlights:

| Area | Controls in this architecture |
|---|---|
| Input validation | Bean Validation on every DTO; allow-lists and length limits; unknown JSON properties rejected (Jackson `FAIL_ON_UNKNOWN_PROPERTIES`); request size limit; strict `Content-Type` |
| Output encoding / XSS | React escaping; no `dangerouslySetInnerHTML` except the JSON-LD helper (lint-enforced); CMS rich text (if D1) sanitized at build; CSP per 4.4.3 |
| Access control | Deny-by-default Spring Security; admin (D10) only through OIDC + RBAC + `@PreAuthorize` |
| Session management | No sessions on public API; admin cookies `__Host-`, `Secure`, `HttpOnly`, `SameSite=Lax`, idle and absolute timeouts |
| Configuration | Security headers (13.3), TLS everywhere, Swagger UI and Actuator details disabled in production |
| Data protection | Encryption at rest (RDS, S3) and in transit; PII minimization; no PII in logs; retention purge jobs |
| Files (D4) | Upload rules in 13.5 |
| Logging and monitoring | Security events (auth failures, WAF blocks, rate-limit hits, admin actions) logged and alarmed |

### 13.2 CSRF and CORS (decisions with rationale)

- **Public API:** stateless and cookie-less; the browser holds no credential the API trusts, so a cross-site request gains an attacker nothing they could not do directly. CSRF tokens are therefore not used on these endpoints. Defence in depth: require `Content-Type: application/json` (a cross-origin JSON POST triggers a CORS preflight, which is refused) and validate the `Origin` header against the site's origin.
- **Admin (D10):** cookie-based sessions → Spring Security CSRF protection **enabled**.
- **CORS:** not enabled. Browser calls are same-origin through CloudFront path routing; any future cross-origin consumer requires an explicit, reviewed allow-list.

### 13.3 Security headers

| Header | Value | Set by |
|---|---|---|
| `Strict-Transport-Security` | `max-age=31536000; includeSubDomains` (add `preload` only after confirming every subdomain is HTTPS) | Next.js and Spring Boot |
| `Content-Security-Policy` | Per 4.4.3 (pages); `default-src 'none'; frame-ancestors 'none'` (API) | Next.js; Spring Security |
| `X-Content-Type-Options` | `nosniff` | Both |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | Next.js |
| `Permissions-Policy` | Disable unused features (`camera=(), microphone=(), geolocation=()`, …) | Next.js |
| `X-Frame-Options` | `DENY` (legacy browsers; `frame-ancestors` is authoritative) | Both |
| `Cross-Origin-Opener-Policy` | `same-origin` | Next.js |
| `Cache-Control` | `no-store` on API write responses | Spring Boot |

Headers are set by the applications (versioned in code) so they do not depend on the CDN plan's response-header features.

### 13.4 Rate limiting and abuse protection

| Layer | Rule (proposed starting values — tune with real traffic) |
|---|---|
| AWS WAF rate-based rule | `POST /api/v1/inquiries`: about 10 requests per 5 minutes per IP → block or CAPTCHA |
| AWS WAF rate-based rule | Whole site: about 2,000 requests per 5 minutes per IP → challenge |
| AWS WAF managed rules | Core rule set, known bad inputs, IP reputation; bot control on Business plan (D12) |
| Application | Honeypot, minimum fill time, CAPTCHA only when needed; `429` with `Retry-After` |

An in-application distributed rate limiter (Bucket4j + Redis) is **Future** — the WAF already enforces per-IP limits at the edge, and a per-instance in-memory limiter would be inconsistent across instances.

### 13.5 File upload security (only if D4)

1. Spring Boot validates the request and issues a **pre-signed S3 POST** with `content-length-range` (e.g. ≤ 5 MB) and allowed content types (PDF, DOCX).
2. The browser uploads directly to a private **quarantine** bucket (no public access, SSE encryption).
3. GuardDuty Malware Protection for S3 scans the object; only objects tagged clean are moved/accepted; infected objects are deleted and the event is alarmed.
4. Spring Boot verifies file signature (magic bytes), stores metadata only; HR downloads via short-lived pre-signed GET URLs.
5. Files are never served from the public site domain and never rendered inline.

### 13.6 Supply chain and vulnerability management

- Dependency updates via Renovate/Dependabot; SCA (OWASP Dependency-Check or Snyk) for Gradle and npm; secret scanning (GitHub secret scanning / Gitleaks); SAST (CodeQL or SonarQube); container scanning (Trivy or ECR scanning); IaC scanning (Checkov/tfsec); DAST (OWASP ZAP baseline) against staging nightly.
- SBOM (CycloneDX) generated per build for both services.
- Container images: minimal base, non-root user, read-only root filesystem where possible.
- **Remediation targets (proposed, Security to confirm):** critical ≤ 7 days, high ≤ 30 days, medium in the next scheduled maintenance; framework security releases (Next.js, Spring) applied within these targets.
- Independent penetration test before launch and annually; all critical/high findings closed before G3.

### 13.7 Accessibility verification (WCAG 2.2 AA)

- Automated: axe on every component (Storybook) and template (Playwright); Lighthouse accessibility as a secondary signal.
- Manual: keyboard-only walkthrough of top tasks; screen readers (NVDA with Chrome/Firefox on Windows, VoiceOver on macOS and iOS); zoom to 200% and reflow at 320 CSS px; reduced-motion; forced-colors/high-contrast mode.
- External audit in weeks 14–15; accessibility statement published at launch with a feedback contact.

### 13.8 Test strategy and checkpoints

| Checkpoint | When | Scope | Exit criteria |
|---|---|---|---|
| Continuous (every PR) | Always | Unit, component, integration (Testcontainers), contract, lint, SAST/SCA, Lighthouse CI, axe | All gates green |
| TC1 | End W8 | Inquiry API, outbox, security rules, migrations | 10.8 met |
| TC2 | End W11 | All templates feature-complete in staging | 9.7 met except final content |
| TC3 | End W13 | Content integrated; SEO crawl of staging; redirect test | 12.9 items testable in staging pass |
| TC4 | W14–16 | Pen test, accessibility audit, k6 load test at 3× expected peak, cross-browser/device run, UAT | Zero open critical/high; audit issues fixed or accepted; UAT signed |

**Cross-browser and device matrix:** latest two versions of Chrome, Edge, Firefox and Safari (macOS); Safari on the latest two iOS versions; Chrome on Android on real mid-range devices (device cloud such as BrowserStack); viewports 360, 768, 1024, 1440 px.

---

## 14. Phase 7 — DevOps, CI/CD and deployment (weeks 3–4, then every sprint)

Automate in the first sprints so every merge reaches staging and every release reaches production through the same tested path, with all infrastructure in code.

### 14.1 Source control

Trunk-based development with short-lived branches, protected `main`, at least one reviewer (two for security-sensitive changes), Conventional Commits, CODEOWNERS for `api/`, `web/`, `infra/` and `contracts/`.

### 14.2 Pipelines (GitHub Actions or GitLab CI)

| Pipeline | Steps |
|---|---|
| `web` | `pnpm install --frozen-lockfile` → lint, typecheck → Vitest → regenerate API client and fail on drift → build (with `deploymentId` = commit SHA) → Storybook + axe → Lighthouse CI → container image |
| `api` | Gradle build → unit tests → Testcontainers integration tests → JaCoCo gate → generate OpenAPI and fail on drift → breaking-change check → SCA → SBOM → container image (Jib or buildpacks) |
| `infra` | `terraform fmt`/`validate` → Checkov/tfsec → `plan` posted to PR → `apply` after approval |
| `security` | CodeQL, secret scanning, container scanning, nightly DAST on staging |

### 14.3 Release flow

1. **Merge to `main`:** images built **once**, tagged with the commit SHA, pushed to ECR in the shared account.
2. **Staging (automatic):** run Flyway migration task → ECS rolling deployment → smoke tests → Playwright E2E, responsive and visual suites → nightly DAST.
3. **Production (manual approval by tech lead + product owner):** manual RDS snapshot if the release contains a migration → Flyway task → ECS rolling deployment with **deployment circuit breaker and automatic rollback** (minimum healthy 100%) → synthetic checks → CloudFront invalidation of HTML paths (hashed assets need none) → release notes.
4. **Rollback:** redeploy the previous image tag; schema stays compatible because of expand/contract (11.5).
5. Next.js images are environment-agnostic where possible (no environment-specific `NEXT_PUBLIC_*` values); if a value must differ, the web image is built per environment from the same commit and this is recorded in the release notes.

### 14.4 Infrastructure as code

- Terraform modules for network, CDN/WAF, ALB, ECS services, RDS, secrets, alarms and budgets; separate state per environment; remote state in S3 with locking and versioning.
- Drift detection run weekly; console changes in production are prohibited except break-glass, which is logged and back-ported.
- Tagging (`project`, `env`, `owner`, `cost-center`) enforced for cost allocation.

### 14.5 Cost controls

AWS Budgets alerts at 80% and 100% of the approved monthly figure; staging scheduled off outside working hours; right-size tasks and the DB after 30 days of production metrics; consider Savings Plans/reserved instances only after usage stabilizes (Future).

### 14.6 Acceptance criteria

- [ ] A commit to `main` reaches staging without manual steps
- [ ] Production deploy and rollback rehearsed in staging; rollback ≤ 30 min
- [ ] All infrastructure reproducible from Terraform; no manual resources
- [ ] Budget alerts and tagging active

---

## 15. Phase 8 — Launch, operations and maintenance (week 17 onward)

Launch on a low-traffic weekday morning with the whole team available, a rehearsed rollback, and four weeks of hypercare. Launch is in week 17 (scenario A) or week 19 (scenario B), as defined in 6.2; hypercare runs for the four weeks starting with whichever launch week applies.

### 15.1 Production go/no-go checklist (G3)

**Product and content**
- [ ] All priority pages approved by the product owner; content freeze on the old site; proofreading complete
- [ ] Legal pages published (privacy notice, cookie notice, terms, accessibility statement)

**SEO**
- [ ] 301 redirect map deployed and tested for every mapped legacy URL
- [ ] `noindex` removed from production; robots policy per D8; staging still protected
- [ ] Sitemaps ready for submission in Google Search Console and Bing Webmaster Tools

**Functionality and data**
- [ ] Inquiry forms tested end to end into CRM and/or inbox, including CRM-down replay
- [ ] Analytics, tag manager and consent banner verified; no tags fire before consent where required
- [ ] Retention purge jobs scheduled and tested

**Security**
- [ ] Penetration test: zero open critical/high findings
- [ ] TLS, HSTS and security headers verified; WAF rules in block mode after a count-mode trial
- [ ] Secrets rotated from any values used during testing

**Performance and accessibility**
- [ ] Budgets in 16.1 met in lab tests on staging; load test passed at 3× expected peak
- [ ] Accessibility audit issues fixed or formally accepted

**Operations**
- [ ] Monitoring, alarms and on-call rota live; runbooks (5.5) reviewed
- [ ] PITR restore rehearsed with measured RTO; pre-launch snapshot taken
- [ ] DNS TTL lowered to 300 s at least 48 hours before cut-over; rollback plan rehearsed
- [ ] Stakeholder go/no-go decision recorded

### 15.2 Cut-over plan

| When | Action |
|---|---|
| T-7 days | Final content freeze; redirect map frozen; WAF in count mode on production distribution |
| T-2 days | DNS TTL lowered; production smoke-tested on its CloudFront domain |
| T-0 | Switch DNS; run synthetic checks; submit sitemaps; verify forms and analytics; monitor 404s and 5xx |
| T+1 hour | Go/rollback decision point: roll back DNS if error budget is breached |
| T+1 day | Search Console coverage check; WAF to block mode once false positives are reviewed |

### 15.3 Monitoring and observability

- **Uptime and synthetics:** checks every 1–5 minutes from several regions on home, key templates, form submission (to a test endpoint) and API health.
- **Real-user monitoring:** Core Web Vitals from real visitors via the `web-vitals` library into analytics (or a RUM SaaS).
- **APM and logs:** OpenTelemetry traces and metrics; centralized JSON logs with 30–90 day retention.
- **Errors:** frontend and backend error tracking with alerts on new error types.
- **Alerts:** as in 4.9, routed to the on-call rota.
- **Search health:** weekly Search Console review for coverage errors, 404s and Core Web Vitals regressions.

### 15.4 Hypercare and maintenance

1. Daily triage for the first 2 weeks, then weekly; track 404s and add redirects.
2. Monthly: dependency and security patches, Lighthouse and accessibility re-check, SEO/GEO report, slow-query review, cost review.
3. Quarterly: backup restore drill, access review, content audit (retire or refresh stale pages), WAF rule review.
4. Yearly: penetration test, privacy notice review, framework major-version upgrades, disaster-recovery exercise.
5. Runbooks for incidents, deployments, rollback and content publishing; blameless post-incident reviews.
6. Editor training (if CMS), an editorial style guide and a component usage guide so the site stays on-brand after the build team leaves.
7. Budget: plan a recurring maintenance allowance — a common rule of thumb is 15–20% of build cost per year — to be confirmed in the support contract.

---

## 16. Consolidated acceptance criteria

All values are **targets to verify by test**, agreed at G0 and checked at G3 and after launch.

### 16.1 Performance budgets

| Metric | Target | How measured | When |
|---|---|---|---|
| LCP | ≤ 2.5 s at p75 | Field: CrUX/RUM; lab: Lighthouse mobile profile on key templates | Lab every PR; field 28 days post-launch |
| INP | ≤ 200 ms at p75 | Field RUM; lab proxy: Total Blocking Time ≤ 200 ms | Same |
| CLS | ≤ 0.1 at p75 | Field and lab | Same |
| TTFB (HTML) | ≤ 0.8 s at p75 | Field RUM; cached HTML from CDN | Post-launch |
| First-load JavaScript per route | ≤ 170 KB compressed (shared + route); marketing routes without GSAP ≤ 130 KB | Next.js build output / bundle analyzer in CI | Every PR |
| LCP image | ≤ 200 KB (AVIF/WebP), responsive `sizes`, high fetch priority | Lighthouse, build checks | Every PR |
| Fonts | ≤ 2 families, ≤ 4 weights, WOFF2, ≤ 100 KB total, self-hosted | Build output | Every PR |
| Inquiry API (server time) | p95 ≤ 300 ms excluding CAPTCHA verification; ≤ 800 ms including it | Load test at 3× expected peak; production metrics | TC4; ongoing |
| Public GET API | p95 ≤ 200 ms | Same | Same |
| Database hot-path queries | p95 ≤ 50 ms at 3× projected 2-year volume; plans recorded | `EXPLAIN ANALYZE`, slow log, Performance Schema | Per PR touching queries; monthly |
| Mobile network | Key templates meet LCP target in Lighthouse's mobile throttling and on a real mid-range Android device on 4G | Lighthouse, WebPageTest/device cloud | TC4 |
| Browser support | Matrix in 13.8 with no functional defects | Playwright + device cloud | TC4 |

### 16.2 Security

- [ ] ASVS Level 2 checklist complete (each item met or justified N/A)
- [ ] Zero open critical/high findings from pen test, SAST, SCA, DAST, container and IaC scans
- [ ] Security headers per 13.3 on every response; CSP enforced (not report-only) per D5
- [ ] No secrets in code, images, logs or client bundles (scanners clean)
- [ ] WAF rules active; rate limits verified by test

### 16.3 Accessibility

- [ ] WCAG 2.2 AA: zero serious/critical automated issues; manual audit passed or deviations accepted with plan
- [ ] Keyboard and screen-reader walkthroughs of top tasks pass
- [ ] Reduced-motion respected everywhere

### 16.4 SEO / AEO / GEO

- [ ] Items in 12.9 pass
- [ ] AI crawler policy implemented exactly as decided in D8

### 16.5 Reliability and data

- [ ] No inquiry loss under CRM/email outage (tested)
- [ ] Idempotency verified under concurrent duplicate submissions
- [ ] PITR restore and application rollback rehearsed; measured RTO recorded
- [ ] Availability target (A5) monitored with an SLO dashboard from day one

---

## 17. Implementation checklist with dependencies and priorities

| ID | Task | Phase | Owner | Depends on | Priority |
|---|---|---|---|---|---|
| T01 | Confirm assumptions A1–A10 and decisions D1–D4, D10 | 0 | Product owner, sponsor | — | P0 |
| T02 | Content inventory, URL export with traffic/backlinks | 0 | Content lead, SEO | — | P0 |
| T03 | Sitemap / IA and priority page list | 0 | UX, content lead | T02 | P0 |
| T04 | Compliance register and retention policy | 0 | Legal | T01 | P0 |
| T05 | Integration inventory; CRM sandbox access | 0 | Tech lead, CRM owner | T01 | P1 (D3) |
| T06 | AWS Organization accounts, IAM Identity Center, budgets | 0/7 | IT/Security, DevOps | T01 | P0 |
| T07 | ADRs: architecture, CMS (D1), region (D2), DB availability (D6), hosting mode (D9) | 0 | Tech lead | T01 | P0 |
| T08 | CSP/SRI spike and security sign-off (D5) | 0 | Tech lead, security | T07 | P0 |
| T09 | AWS Pricing Calculator estimate for the confirmed region (G1 exit criterion, 5.4) | 0 | DevOps | T07, D2 | P0 |
| T10 | Wireframes and tree test | 1 | UX | T03 | P0 |
| T11 | Design tokens (incl. motion) and component library | 1 | UX | T10 | P0 |
| T12 | High-fidelity templates, prototype, usability tests | 1 | UX | T11 | P0 |
| T13 | Repo, CI pipelines, Terraform baseline, staging | 7 | DevOps | T06, T07 | P0 |
| T14 | Token pipeline (Figma → Style Dictionary → Tailwind `@theme`) | 2 | Frontend | T11, T13 | P0 |
| T15 | UI components in Storybook with axe | 2 | Frontend | T14 | P0 |
| T16 | OpenAPI draft reviewed | 3 | Tech lead | T07 | P0 |
| T17 | Flyway V1 schema; least-privilege DB users | 4 | Backend | T13, T16 | P0 |
| T18 | Inquiry API with idempotency and validation | 3 | Backend | T16, T17 | P0 |
| T19 | Outbox dispatcher, retries, alarms | 3 | Backend | T18 | P0 |
| T20 | Email notification consumer | 3 | Backend | T19 | P0 (if D3 email) |
| T21 | CRM consumer with idempotent upsert | 3 | Backend | T19, T05 | P1 (D3) |
| T22 | Generated TypeScript client and form schemas | 2 | Frontend | T16 | P0 |
| T23 | Page templates (Server Components, `ensureStatic`) | 2 | Frontend | T12, T15 | P0 |
| T24 | Inquiry form (Client Component) | 2 | Frontend | T22, T18 | P0 |
| T25 | GSAP motion components with reduced-motion | 2 | Frontend | T11, T15 | P1 |
| T26 | Metadata, sitemap, robots, JSON-LD helpers | 5 | Frontend, SEO | T23 | P0 |
| T27 | Redirect map in `next.config` + tests | 5 | SEO, frontend | T02 | P0 |
| T28 | Content production and integration | 2/5 | Content lead, frontend | T03, T23 | P0 |
| T29 | Consent platform and analytics | 2 | Frontend, Legal | T04 | P0 |
| T30 | Security headers and CSP per D5 | 6 | Frontend, backend | T08 | P0 |
| T31 | WAF rules and rate limits (count mode → block) | 6/7 | DevOps | T13 | P0 |
| T32 | Index validation at 3× volume | 4 | Backend | T17, T19 | P0 |
| T33 | Load test (k6) at 3× peak | 6 | QA, DevOps | T18–T24 | P0 |
| T34 | Pen test and accessibility audit | 6 | External, QA | T23–T31 | P0 |
| T35 | PITR restore drill and rollback rehearsal | 7 | DevOps | T13, T17 | P0 |
| T36 | Headless CMS integration + shared cache handler | 2 | Frontend, DevOps | D1 = b/c | P1 |
| T37 | Careers: ATS read / on-site applications + uploads | 3 | Backend | D4 | P1 |
| T38 | Admin UI with OIDC and audit log | 3 | Backend, frontend | D10 | P1 |
| T39 | Search Console, Bing Webmaster Tools verification | 5 | SEO | DNS access | P0 |
| T40 | Go/no-go review | 8 | Sponsor, all leads | T26–T35, T39 | P0 |
| T41 | Read replica, Redis, OpenSearch, SQS, cross-region DR | Future | Tech lead | Measured need | P2 |

---

## 18. Critical steps that are often missed

1. **SEO-safe migration** — URL inventory, redirect map and post-launch monitoring. Losing rankings on launch day is one of the most common and expensive failures.
2. **Content readiness** — content is usually the critical path, not code. Start in Phase 0, not after the build.
3. **Choosing one content owner** — repo or CMS, never both plus database tables.
4. **Accessibility as a legal requirement** (WCAG 2.2 AA; European Accessibility Act for EU consumer services; litigation risk in the US), tested with real assistive technology.
5. **Privacy compliance** — consent before tracking where required, DPAs with vendors, retention and deletion of form data.
6. **Ownership of accounts** — domain, DNS, cloud, analytics, CMS, CRM, Figma and GitHub owned by company accounts with two admins.
7. **Lead durability** — store first, deliver later (outbox); form spam controls that do not punish real visitors.
8. **CSP vs static rendering trade-off** decided explicitly, not discovered in production.
9. **Shared cache for multi-instance Next.js** whenever runtime revalidation is used.
10. **Disaster recovery that has been tested**, not just configured.
11. **Performance budget enforced in CI**, so third-party scripts and animations do not erode Core Web Vitals.
12. **Documentation and handover** — ADRs, README per service, runbooks, onboarding guide.
13. **Post-launch roadmap and maintenance budget.**
14. **Measurement plan** — KPIs from Phase 0 wired into dashboards on day one.

---

## 19. Change log

### Revision 2.3 — Art direction and motion review

Added the design scorecard, responsive art direction, a worker-transfer storyboard, component timing, interruption handling and prototype evidence gates. Section 8.4 is the timing authority for the visual redesign.

### Revision 2.2 — Visual redesign

Section 8.1 specifies the dark royal palette, typography, responsive homepage, template treatments and screenshot acceptance criteria. This revision scopes the next implementation to presentation.

### 19.1 Revision 2.0 → Revision 2.1 (four surgical fixes)

| # | Section(s) | Change | Reason |
|---|---|---|---|
| 1 | 4.4.3 | Corrected the JSON-LD statement: Revision 2.0 printed the escape as a raw `<`, which was wrong. It now specifies one serializer that escapes `<` as `\u003c` (`JSON.stringify(data).replace(/</g, '\\u003c')`), with a unit test | Stops a `</script>` value in the data from closing the JSON-LD block |
| 2 | 4.4.3 (D5) | The `'unsafe-inline'` fallback is no longer implicitly acceptable. It now needs documented risk acceptance, implemented compensating controls, test evidence and security sign-off before use; otherwise nonce-based CSP with dynamic rendering applies | The fallback weakens XSS protection |
| 3 | 1, 6.2, 6.3, 6.4, 15 | Removed the overlap between the week-17 launch, the weeks 17–18 buffer and weeks 17–20 hypercare. The buffer is pre-launch only. Scenario A launches W17 with hypercare W17–20; scenario B uses the buffer, re-runs go/no-go at the end of W18, launches W19 with hypercare W19–22; scenario C triggers a re-plan | Unambiguous dates for every outcome |
| 4 | 1, 5.4, 6.2 (G1), 17 (T09) | Cost figures relabelled as an unverified, US East–based planning range; Mumbai stated as not yet priced; an AWS Pricing Calculator estimate for the confirmed region made a mandatory G1 input and the only valid budget figure | Unverified estimates are no longer presented as prices |

No other sections were changed. The approved Next.js + React + TypeScript, Java Spring Boot and MySQL architecture is unchanged.

### 19.2 Revision 1 → Revision 2.0

#### Retained

| Item | Notes |
|---|---|
| Phase-based structure (Phase 0–8) and the 18-week baseline | Now with gates G0–G3, checkpoints TC1–TC4 and a 2-week buffer |
| Stakeholder table, discovery deliverables, often-missed decisions | Expanded with decision log and acceptance criteria |
| Figma workflow, token-based design system, accessibility in design, handoff | Expanded with premium principles, motion guidelines, states |
| Next.js App Router, React vs Angular rationale (decision unchanged), folder structure | Folder structure updated for polyglot repo |
| Spring Boot layering, Spring Security, Flyway, springdoc, JUnit 5, Testcontainers | Made concrete with code and policies |
| MySQL 8.4 conventions, keyset pagination, composite-index rules, invisible-index practice | Now subject to recorded execution plans |
| SEO technical checklist, structured data, AEO practices, entity clarity, content operations | Corrected where claims were overstated |
| Security baseline, testing pyramid, cross-browser matrix, environments, CI/CD steps, go-live checklist, monitoring, hypercare, often-missed steps | Updated and aligned with the simplified architecture |

#### Modified

| Item | Revision 1 | Revision 2 | Reason |
|---|---|---|---|
| Rendering + CSP | Nonce-based CSP with SSG/ISR | Static CSP for static pages (SRI if spike passes, otherwise documented fallback); nonce CSP only for dynamic routes | Next.js docs: nonces require dynamic rendering and disable static optimization/ISR |
| Content ownership | Headless CMS + Spring Boot Content module + MySQL content tables | One owner: repo (baseline) or CMS (D1); no content in Spring Boot/MySQL | Removes triple ownership and duplicate logic |
| Lead reliability | Queue with retries (broker implied) | MySQL transactional outbox, idempotency keys, lease-based claiming, alarms, replay runbook | Durable without extra infrastructure |
| JavaScript SEO claim | "Engines index HTML, not client-side JS" | Google renders JS (with queue delay); not all bots do; prerender everything | Matches Google documentation |
| Metadata lengths | Title ≤ 60, description ≤ 155 characters | No hard limits; unique, front-loaded, previewed | Google: no description length limit; truncation by device width |
| AI crawler guidance | Generic list; "blocking removes you from answers" | Per-vendor distinction between training, search and user-initiated agents; Google-Extended does not affect Search; Search Console AI control | Vendor documentation |
| llms.txt | "Low-cost insurance" | Optional, low priority; Google says no AI text files are needed | Google documentation |
| Indexing claims | "Covering", "served entirely by index" | Hypotheses validated with `EXPLAIN ANALYZE` at 3× volume | Evidence before claims |
| Structured data | `Organization` on every page | `Organization`/`WebSite` on home/about; markup must match visible content | Google structured-data guidance |
| API contract | "Contract-first" hand-written | Reviewed draft, then code-generated spec committed and diffed; TS client and form schemas generated | Single source of truth for validation |
| Hosting | Several equal options incl. Vercel hybrid | AWS baseline (ECS Fargate, ALB, RDS, CloudFront flat-rate plan); Azure mapping; static export as D9 | Simpler, one provider, private networking |
| Environments | Local, dev, preview, staging, prod | Local, staging, prod (+ conditional previews) in separate AWS accounts with owners | Cost and ownership clarity |
| Deployment | Blue/green or canary | ECS rolling deploy with circuit-breaker rollback; Flyway as a separate task | Adequate for scope; fewer moving parts |
| Timeline | 18 weeks, 2 gates | 18-week baseline + 2-week buffer + 4-week hypercare, 4 gates, critical path, scope sensitivity | Realistic planning |
| Testing tools | Vitest/Jest mix | Vitest + Playwright (frontend), JUnit 5 + Testcontainers (backend) | Approved stack |

#### Removed

| Item | Reason |
|---|---|
| MySQL tables `pages`, `page_versions`, `posts`, `categories`, `tags`, `post_tags`, `case_studies`, `services`, `media_assets`, `users`, `roles`, `user_roles`, `redirects`, `site_settings`, `locales` and the `posts` DDL/FULLTEXT example | Content is owned by repo/CMS; roles come from the IdP; redirects live in Next.js config. Restored only if a future requirement makes Spring Boot own them |
| Spring Boot Content and Identity modules (as baseline) | No requirement; Identity returns only with an admin UI (D10) |
| Redis, OpenSearch, message queue, read replica in the baseline | No confirmed requirement — moved to Conditional/Future with triggers |
| Next.js API route for revalidation as default | Only needed with a CMS (D1 b/c) |
| Hard metadata character limits | Not supported by Google documentation |
| Claim that blocking AI crawlers removes a site from AI answers (generic) | Inaccurate across vendors |

#### New

| Item | Section |
|---|---|
| Assumptions and decision register (A1–A10, D1–D12) | 2 |
| Single-owner responsibility matrix and security-boundary diagram | 4.1–4.2 |
| CMS decision framework with architecture impact | 4.3 |
| Rendering-by-page-type, caching layers, multi-instance Next.js requirements | 4.4 |
| Inquiry sequence diagram, transactional outbox, idempotency design | 4.5–4.6 |
| Data classification and retention | 4.10 |
| Component classification (Mandatory/Conditional/Future), environment ownership, sizing, cost estimate, recovery runbook | 5 |
| Team, critical path, checkpoints, contingency | 6 |
| Premium design principles and motion guidelines; Server/Client Component boundaries; GSAP rules | 8.1, 8.4, 9.2, 9.4 |
| API conventions, Problem Details, Spring Security policy code, connection-pool guidance | 10 |
| Index validation procedure and query catalogue | 11.4 |
| Accurate AI crawler policy table, measurement caveats | 12.6–12.7 |
| CSRF/CORS rationale, header matrix, upload pipeline, vulnerability SLAs | 13 |
| Consolidated acceptance criteria and implementation checklist | 16–17 |

---

## 20. References

Official documentation consulted for this revision (checked November 2026):

- Next.js — [Content Security Policy guide](https://nextjs.org/docs/app/guides/content-security-policy) (nonces require dynamic rendering; experimental SRI)
- Next.js — [Self-hosting guide](https://nextjs.org/docs/app/guides/self-hosting) (multi-instance cache, deployment ID, CDN usage)
- Next.js — [Next.js 16.4 release](https://nextjs.org/blog/next-16-4) (Cache Components default, `ensureStatic`, React 19.3)
- Next.js — [Incremental Static Regeneration](https://nextjs.org/docs/app/guides/incremental-static-regeneration)
- Spring — [Spring Boot 4.1.2 release](https://spring.io/blog/2026/10/23/spring-boot-4-1-2-available-now/)
- Google Search Central — [AI features and your website](https://developers.google.com/search/docs/appearance/ai-features)
- Google Search Central — [Google's common crawlers (Google-Extended)](https://developers.google.com/crawling/docs/crawlers-fetchers/google-common-crawlers)
- Google Search Console Help — [Search generative AI control](https://support.google.com/webmasters/answer/16908024?hl=en)
- Google Search Central — [JavaScript SEO basics](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics)
- Google Search Central — [Meta descriptions and snippets](https://developers.google.com/search/docs/appearance/snippet) · [Title links](https://developers.google.com/search/docs/appearance/title-link)
- Google Search Central Blog — [Search generative AI performance reports](https://developers.google.com/search/blog/2026/06/gen-ai-performance-reports) · [Shared AI training control](https://developers.google.com/search/blog/2026/10/ai-training-control)
- OpenAI — [Overview of OpenAI crawlers](https://developers.openai.com/api/docs/bots)
- Anthropic — [Does Anthropic crawl data from the web?](https://support.claude.com/en/articles/8896518-does-anthropic-crawl-data-from-the-web-and-how-can-site-owners-block-the-crawler)
- AWS — [CloudFront pricing and flat-rate plans](https://aws.amazon.com/cloudfront/pricing/) · [Flat-rate plan details](https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/flat-rate-pricing-plan.html) · [Amazon RDS for MySQL pricing](https://aws.amazon.com/rds/mysql/pricing/)
- Unit-price summaries used for the estimate (verify in the AWS Pricing Calculator): [Fargate pricing breakdown](https://cloudburn.io/blog/aws-fargate-pricing) · [db.t4g.small regional pricing](https://www.bytebase.com/dbcost/rds/instance/db.t4g.small/)
- W3C — [WCAG 2.2](https://www.w3.org/TR/WCAG22/) · OWASP — [ASVS](https://owasp.org/www-project-application-security-verification-standard/) · IETF — [RFC 9457 Problem Details](https://www.rfc-editor.org/rfc/rfc9457)
- MySQL 8.4 — [EXPLAIN / EXPLAIN ANALYZE](https://dev.mysql.com/doc/refman/8.4/en/explain.html) · web.dev — [Core Web Vitals thresholds](https://web.dev/articles/vitals)
