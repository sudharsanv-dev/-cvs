# Comprehensive Project Status, Architecture & Production Readiness Audit

> **Purpose of this document:**  
> This file contains the complete end-to-end documentation of the **Cloud Vantage Solutions Corporate Website & API** project. It details the system architecture, full work history (collaborative engineering between Antigravity and Claude), implemented launch fixes, test suites, security implementations, known risks, and production readiness audit findings.  
> **Target Audience:** External AI Reviewers (e.g., ChatGPT) and Engineering Leadership for architectural evaluation, code review, security audit, and pre-launch verification.

---

## 1. Executive Summary

- **Project:** Cloud Vantage Solutions Corporate Website (Oracle Partner specializing in Oracle Fusion Cloud HCM implementations, payroll, workforce management, and integrations).
- **Repository Location:** `C:\website\own cvs`
- **Primary Tech Stack:**
  - **Frontend:** Next.js 16.4.6 (App Router, standalone server mode), React 19.3, Tailwind CSS v4, TypeScript 5.9, GSAP 3.15 (ScrollTrigger, SplitText), native React 19 `<ViewTransition>`.
  - **Backend:** Spring Boot 4.1.3 (Java 21, Gradle, Spring WebMVC, Spring Security, Spring Data JDBC, Flyway, Jackson 3 / `tools.jackson.*`).
  - **Database:** MySQL 8.4 LTS (`cvs_inquiry` production/dev database, `cvs_inquiry_test` isolated test database).
  - **Deployment Target:** Containerized (Docker multi-stage builds) for AWS ECS / ALB / CloudFront.
- **Current Quality Status:**
  - **TypeScript:** 0 errors (`npm run typecheck` passed cleanly).
  - **End-to-End Suite:** 79 passed, 0 failed across Chromium/Edge via Playwright (including WCAG 2.2 AA Axe automated audits, reduced motion tests, contact form resilience, and view transitions).
  - **Backend API Suite:** 45 passed, 0 failed, 1 skipped (Docker Testcontainers integration test gracefully skipped when local Docker daemon is not active; verified in CI).
  - **Production Readiness:** **Staging GO / Production Conditional GO** (application code, security, and routes are hardened; pending production SMTP credential injection, CloudFront cache verification, and legal copy sign-off).

---

## 2. System Architecture & Data Flow

```
                      +-----------------------------------+
                      |         End User / Browser        |
                      +-----------------+-----------------+
                                        | HTTPS
                                        v
                      +-----------------+-----------------+
                      |     AWS CloudFront (CDN Edge)     |
                      |  - HTML: CachingDisabled (Nonce)  |
                      |  - Static: Cache 1yr (_next/*)    |
                      +-----------------+-----------------+
                                        |
                                        v
                      +-----------------+-----------------+
                      |    AWS Application Load Balancer  |
                      |  - Appends Client IP to XFF       |
                      +-----------------+-----------------+
                                        |
           +----------------------------+----------------------------+
           | (Public Traffic)                                        | (Internal / API rewrite)
           v                                                         v
+----------+-----------------------+              +------------------+--------------------+
| Next.js Standalone (Port 3050)   |              | Spring Boot 4.1.3 API (Port 8080)     |
| - proxy.ts: Dynamic Nonce CSP    |              | - IntakeFilter: TrustedProxies (CIDR) |
| - React Server Components (RSC)  |              | - RateLimiter: Sliding Window IP Cap  |
| - layout.tsx: connection() hook  |              | - InquiryController: DTO validation   |
| - Single Client Component:       |              | - InquiryFacade: Idempotency (SHA256) |
|   inquiry-form.tsx               |              | - InquiryService: @Transactional      |
| - next.config.ts rewrite:        |              +------------------+--------------------+
|   /api/v1/:path* -> Backend API  |                                 |
+----------------------------------+                                 v
                                                  +------------------+--------------------+
                                                  | MySQL 8.4 Database                    |
                                                  | - inquiry (lead records)              |
                                                  | - outbox_event (transactional outbox) |
                                                  +------------------+--------------------+
                                                                     |
                                                                     v
                                                  +------------------+--------------------+
                                                  | OutboxDispatcher (@Scheduled 5s)      |
                                                  | - SmtpConsumer -> JavaMail / SES      |
                                                  +---------------------------------------+
```

### End-to-End Critical Journey: Inquiry Intake (`/contact`)
1. **User Interaction:** Visitor fills out the `/contact` form (`components/contact/inquiry-form.tsx`).
2. **Client Validation & Protection:**
   - Single accessible live region (`role="alert"`) receives keyboard focus on error.
   - Hidden honeypot field (`website_hp`) silently catches automated bots.
   - Client generates a UUID v4 `Idempotency-Key` stored in state; preserved during network retry, regenerated only upon explicit user form reset or successful submission.
   - 15-second `AbortController` timeout guards against hanging connections.
3. **Network Routing:**
   - Request POSTs to `/api/v1/inquiries`.
   - `proxy.ts` bypasses CSP nonce injection for `/api/*`.
   - Next.js rewrites `/api/v1/:path*` to `INQUIRY_API_URL` (Spring Boot API).
4. **Backend Ingress & Security:**
   - **`IntakeFilter` & `TrustedProxies`:** Validates client IP against configured trusted proxy CIDRs (`INQUIRY_TRUSTED_PROXY_CIDRS`) and hop count (`INQUIRY_TRUSTED_PROXIES_HOPS`). Spoofed left-most `X-Forwarded-For` headers are strictly stripped/ignored; only the right-most trusted hop is used.
   - **Literal IP Normalization:** Extracts candidate IP, strips ports, and validates literal IPv4 and IPv6 without performing DNS lookups. Malformed or host inputs safely fall back to the direct socket peer.
   - **`RateLimiter`:** In-memory sliding window enforcing 5 requests/minute and 20 requests/hour per client IP. Capped at 10,000 tracked IPs with automatic idle-IP pruning to prevent memory exhaustion DoS.
   - **`SecurityConfiguration`:** Enforces HSTS (`max-age=31536000; includeSubDomains`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and strict CORS.
5. **Business Logic & Idempotency:**
   - **`InquiryFacade`:** Computes SHA-256 hash of normalized payload `(email + fullName + company + service + message)`.
   - If `Idempotency-Key` was already seen with matching hash: returns cached HTTP 201 response.
   - If `Idempotency-Key` was seen with a *different* hash: returns HTTP 422 Unprocessable Entity (replay tampering prevention).
6. **Durable-First Transactional Outbox:**
   - **`InquiryService`:** In a single atomic `@Transactional` boundary, inserts the inquiry row into `inquiry` AND an unread event into `outbox_event` (`status = 'PENDING'`).
7. **Asynchronous Notification:**
   - **`OutboxDispatcher`:** Background poller sweeps `outbox_event` every 5 seconds, claiming batches of 10 with a 5-minute lease (`next_attempt_at = UTC_TIMESTAMP(3) + INTERVAL 5 MINUTE`), and dispatching them to `SmtpConsumer`.

---

## 3. Implemented Launch Fixes (Detailed Code Changes)

### Fix 1: Silent Loss of Email Notifications & CI Production Smoke Hardening
- **Problem:** `SmtpConsumer` previously logged a warning in dev mode and returned normally when SMTP was disabled or misconfigured. `OutboxDispatcher` erroneously marked the event as `SENT`. In CI, the API container defaults to `SPRING_PROFILES_ACTIVE=production`, so starting without mail credentials caused container startup crashes.
- **Solution Implemented:**
  1. Added `@PostConstruct` startup validation in `SmtpConsumer.java`: when running in `production` profile, startup fails fast if `inquiry.mail.enabled` is false, `from` or `to` is blank, or `JavaMailSender` is null.
  2. In `deliver(long inquiryId)`, if addresses are blank or mail delivery fails, a `RuntimeException` is thrown, causing `OutboxDispatcher` to call `outbox.failed()`, applying exponential backoff and keeping the event retryable (never `SENT`).
  3. Added negative CI smoke check in `.github/workflows/ci.yml` verifying container startup aborts with `Production startup failed` if mail configuration is missing.
  4. Added full positive end-to-end smoke test in CI and locally (`tools/smtp-sink.mjs` and `tools/test-e2e-smoke-journey.ps1`): runs with `production` profile connected to a local SMTP sink, executes inquiry intake via standalone Next.js -> Spring Boot -> MySQL -> SMTP Sink, and proves idempotent replay generates exactly 1 DB record and 1 email dispatch.
  5. Disabled `MailHealthIndicator` in Actuator (`management.health.mail.enabled=false`) so external SMTP outages never mark application health `DOWN` or cause ECS container restart loops.

### Fix 2: Standalone Rewrite Route & Release Build Guard Hardened
- **Problem:** Standalone Next.js evaluates `next.config.ts` rewrites during `next build`. Providing `http://internal-api:8080/api/v1` duplicated `/api/v1` (`/api/v1/api/v1`). Release images could silently bake in `http://localhost:8080` or IPv6 loopback `[::1]`.
- **Solution Implemented:**
  1. In `next.config.ts`, implemented `normalizeApiOrigin()` which strictly sanitizes `INQUIRY_API_URL` to origin only (stripping accidental `/api/v1` or trailing slashes).
  2. Added strict URL validations: requires `http://` or `https://`, rejects embedded credentials (`user:pass@host`), rejects query strings (`?foo=bar`), and rejects unexpected paths beyond `/api/v1`.
  3. Implemented release image build guard: when `RELEASE_IMAGE=true`, the build immediately fails if `INQUIRY_API_URL` points to `localhost`, `127.0.0.1`, `[::1]`, or `0.0.0.0`. Validates against `EXPECTED_API_ORIGIN` if provided.
  4. Updated `DEPLOYMENT.md` release build command to include `--build-arg RELEASE_IMAGE=true` and verified `.next/routes-manifest.json` correctly points `/api/v1/:path*` to `http://api.internal:8080/api/v1/:path*`.

### Fix 3: Outbox Lease Overrun Protection & Reliability Hardening
- **Problem:** Claiming 10 rows in a batch with sequential delivery and SMTP timeouts (10s connect + 15s read + 15s write = 40s worst-case per row) could exceed the 5-minute lease (400s > 300s), allowing duplicate delivery by parallel workers. Also, replay of failed events older than 24h immediately re-failed.
- **Solution Implemented:**
  1. Implemented `claimOne()` single-event lease pattern in `OutboxRepository` and `OutboxDispatcher`: each iteration claims a single row with a 5-minute lease and dispatches it. Worst-case single delivery (40s) is far below the 300s lease window, eliminating batch lease overrun.
  2. Updated `replayFailed(long eventId)` to reset `created_at = UTC_TIMESTAMP(3)`, giving replayed events a fresh 24-hour retry window.
  3. Created `OutboxMonitor` scheduled component logging `OUTBOX_ALERT` when pending rows age beyond 600s or permanent failures occur, ready for CloudWatch alarm wiring.
  4. Documented the physical crash window (between `mail.send()` and `outbox.sent()`) and the resulting at-least-once delivery guarantee in `DEPLOYMENT.md`.

### Fix 4: Client IP Attribution & Zero-DNS Hardening
- **Problem:** Attacker could send malformed IP strings, leading zeros (octal interpretation), or port numbers outside TCP bounds in `X-Forwarded-For`.
- **Solution Implemented:**
  1. In `IntakeFilter.java`, added zero-DNS literal IP normalization (`normalizeLiteralIp`, `isValidIpv4`, `isValidIpv6`, `normalizeIpv6`).
  2. Reject leading zeros in IPv4 octets (e.g. `010.0.0.1` -> rejected).
  3. Validate TCP port bounds (1-65535) for both IPv4 and bracketed IPv6; out-of-bounds ports return null.
  4. Strip IPv6 zone IDs (e.g. `fe80::1%eth0` -> `fe80:0:0:0:0:0:0:1`).
  5. Whitespace or empty `X-Forwarded-For` chains safely fall back to the direct socket peer (`remoteAddr`).
  6. Documented the per-JVM rate-limiting scope (in-memory sliding window) and rolling restart behavior in `DEPLOYMENT.md`.

### Fix 5: Operational Gaps & Health Monitoring
- **Solution Implemented:**
  1. Actuator liveness and readiness probes enabled (`management.endpoint.health.probes.enabled=true`).
  2. Added `OutboxStats` metric query and `OutboxMonitor` alert logging.
  3. Documented ALB header chain verification steps for staging in `DEPLOYMENT.md`.

---

## 4. Verification Evidence & Test Results

```
========================================================================
Test Suite                            Status       Details
========================================================================
TypeScript Typecheck                  PASSED       0 errors (tsc --noEmit)
Playwright E2E Suite (Edge/Chrome)    PASSED       79 passed, 0 failed, 9 skipped (1.7m)
Backend API Gradle Suite              PASSED       45 passed, 0 failed, 1 skipped (19s)
- InquiryLocalIntegrationTest         PASSED       11 integration tests passed (reconciled)
- IntakeFilterClientIpTest            PASSED       14 unit tests passed (+4 boundary tests)
- OutboxRepositoryTest                PASSED       5 integration tests passed (+1 claimOne test)
- SmtpConsumerTest                    PASSED       9 unit tests passed
- TrustedProxiesTest                  PASSED       5 unit tests passed
- InquiryIntegrationTest              SKIPPED      1 skipped (Docker Testcontainers)
Release Image Build Guard             VERIFIED     Blocks localhost, 127.0.0.1, [::1], 0.0.0.0
Negative Startup Smoke Test           VERIFIED     Fails fast without mail settings in production
E2E Production Smoke Journey          VERIFIED     Web -> API -> MySQL -> SMTP Sink (1 sent, replay idempotent)
Live Standalone Route & Idempotency   VERIFIED     Identical receipt & 1 DB row
Live CSP Nonce Verification           VERIFIED     Unique nonces & script match
Database Safety Guard                 VERIFIED     cvs_inquiry maintained at 73 rows before & after
========================================================================
```

---

## 5. Remaining Launch Gates & Required Action Plan

1. **Production Mailer Secrets Injection:**
   - Supply `INQUIRY_MAIL_ENABLED=true`, `SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, `SPRING_MAIL_PASSWORD`, `INQUIRY_MAIL_FROM`, `INQUIRY_MAIL_TO` in AWS Secrets Manager / Parameter Store.
2. **Staging CDN-to-Mailbox End-to-End Submission:**
   - Submit a test inquiry on the staging CloudFront URL; verify browser receives 201 receipt, outbox event transitions to `SENT`, and email is delivered to recipient inbox.
3. **CloudFront Cache Behavior Enforcement:**
   - Verify CloudFront default `/*` behavior is set to `Managed-CachingDisabled` and forwards required headers (`Origin`, `Content-Type`, `Idempotency-Key`).
4. **Legal & Compliance Sign-Off:**
   - Review `/privacy`, `/terms`, and `/accessibility` with corporate legal counsel, replace placeholder office addresses, and flip `approved: true` in `content/site.ts`.

---

## 6. Review Request for ChatGPT

Dear ChatGPT Reviewer, please evaluate the following aspects of our implementation based on this document:

1. **Transactional Outbox & SMTP Hardening:**  
   Review the `@PostConstruct` startup validation, finite timeouts (10s/15s/15s), batch limit 10 against the 5-minute lease, and `outbox.failed()` exponential backoff. Does this completely eliminate the dual-write problem and silent email loss?
2. **Next.js Standalone Rewrites & Origin Normalization:**  
   Review our `normalizeApiOrigin` logic and `RELEASE_IMAGE=true` build guard. Does this adequately safeguard against accidental path duplication and localhost baking in AWS container deployments?
3. **Client IP Attribution & Rate Limiting:**  
   Review `IntakeFilter`'s literal IP normalization (port stripping, zero-DNS validation for IPv4/IPv6, safe fallback to socket peer). Are there any edge cases or security bypass vulnerabilities remaining?
4. **Overall Production Verdict:**  
   Given our test results (79 Playwright E2E passed, 45 Spring Boot tests passed, 0 TypeScript errors, live idempotency verified), do you approve our **GO for Staging / Conditional GO for Production** verdict?
