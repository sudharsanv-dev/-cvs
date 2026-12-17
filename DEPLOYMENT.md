# Deployment Guide — Cloud Vantage Solutions

Production deployment specifications per Master Build Plan §5, §10, §11, and §14.

---

## 1. Architecture Overview

```
[ Visitor Browser ]
         │ (HTTPS :443)
         ▼
[ AWS CloudFront CDN ]
    ├── Cache static assets (/_next/static/*, /images/*)
    └── Pass-through dynamic HTML and /api/*
         │
         ▼
[ Application Load Balancer (ALB) ]
    │
    ├── (Default Ingress: Rewritten via Next.js Standalone)
    │   └── /* ──► [ Next.js Web Tasks (Port 3050) ]
    │                   │ (Internal rewrite proxy: /api/v1/* -> inquiryApiOrigin)
    │                   ▼
    │              [ Spring Boot API Tasks (Port 8080) ] ──► [ Amazon RDS MySQL 8.4 ]
    │
    └── (Alternative: Direct ALB Path Routing)
        └── /api/v1/* ──► [ Spring Boot API Tasks (Port 8080) ]
```

---

## 2. CloudFront Caching Rules (CRITICAL)

> [!IMPORTANT]
> **DO NOT cache HTML responses.**
> The web application enforces a per-request nonce-based Content Security Policy (Build Plan §4.4.3 / Entry 17). Every page request generates a fresh cryptographic nonce and emits `Cache-Control: private, no-cache, no-store`. Caching HTML in CloudFront would serve stale nonces to visitors, breaking script execution.

### Cache Behaviors Configuration

| Path Pattern | Cache Policy | Origin Request Policy | Viewer Protocol Policy | Allowed HTTP Methods | Description |
|---|---|---|---|---|---|
| `/_next/static/*` | `Managed-CachingOptimized` (TTL 1 yr) | `Managed-CORS-S3Origin` | Redirect HTTP to HTTPS | GET, HEAD | Content-addressed, immutable static JavaScript, CSS, and chunks |
| `/images/*` | `Managed-CachingOptimized` (TTL 30 days) | `Managed-CORS-S3Origin` | Redirect HTTP to HTTPS | GET, HEAD | Static branding images, icons, and hero photography |
| `/favicon.ico` | `Managed-CachingOptimized` | None | Redirect HTTP to HTTPS | GET, HEAD | Favicon asset |
| `/robots.txt` | Custom (TTL 1 day) | None | Redirect HTTP to HTTPS | GET, HEAD | Static SEO crawler directives |
| `/sitemap.xml` | Custom (TTL 1 day) | None | Redirect HTTP to HTTPS | GET, HEAD | Static XML sitemap |
| `/api/*` | `Managed-CachingDisabled` | `Managed-AllViewerExceptHostHeader` | HTTPS Only | GET, HEAD, OPTIONS, PUT, POST, PATCH, DELETE | Backend API calls (bypasses cache; passes through headers) |
| Default (`*`) | **`Managed-CachingDisabled`** | `Managed-AllViewerExceptHostHeader` | Redirect HTTP to HTTPS | GET, HEAD, OPTIONS | Dynamic HTML pages rendered per-request with fresh CSP nonces |

---

## 3. Build-Time vs Runtime Configuration (Next.js 16)

Because Next.js 16 uses dynamic per-request rendering for nonce CSP while compiling static manifests during build, understanding which variables apply at **build time** vs **runtime** is essential:

| Variable | Scope | Lifecycle Details |
|---|:---:|---|
| `INQUIRY_API_URL` | **BUILD & RUNTIME** | Next.js compiles the `next.config.ts` rewrites into `.next/routes-manifest.json` during `next build`, so you **must** supply `--build-arg INQUIRY_API_URL=...` during `docker build` (e.g. `http://api.internal:8080`). Server code also reads it at runtime: the careers openings fetch (`lib/careers-openings.ts`) and the visitor-counter bridge (`app/api/visitors/route.ts`). The runner stage sets it from the same build arg; a runtime `-e INQUIRY_API_URL=...` must use the same value. |
| `SITE_URL` | **BUILD & RUNTIME** | **Must match in both.** At build time, it generates static `sitemap.xml` and `robots.txt`. At runtime, dynamic SSR reads `process.env.SITE_URL` for `metadataBase`, canonical links, and JSON-LD. If it is missing, `siteUrl()` (`lib/seo.ts`) falls back to `http://localhost:3050`, except when `SITE_INDEXABLE=true`: then it throws, so an indexable build fails instead of publishing localhost canonicals. The Docker entrypoint guard also checks `SITE_URL` before starting. On Cloudflare Workers, set it in `wrangler.jsonc` `vars` (runtime) **and** as a Workers Builds build variable (prerendered sitemap/robots). |
| `SITE_INDEXABLE` | **BUILD & RUNTIME** | Controls search engine indexation (`robots.txt` and `<meta name="robots">`). Supply `true` for production launch; `false` for staging/preview. |
| `NODE_ENV` | **RUNTIME** | Set to `production` in container runner stage. |
| `PORT` | **RUNTIME** | Standalone server listening port (default `3050`). |
| `HOSTNAME` | **RUNTIME** | Standalone server host bind address (must be `0.0.0.0`). |

> [!NOTE]
> **Standalone Runner Note:** Running `npm run start` with `output: "standalone"` prints a harmless warning:
> `⚠ "next start" does not work with "output: standalone" configuration. Use "node .next/standalone/server.js" instead.`
> Next.js still starts and serves requests normally for local testing and the Playwright test suite. In containerized production, the container directly executes `node server.js`.

---

## 4. Environment Variables Registry

All sensitive values must be injected securely via AWS Secrets Manager or AWS Systems Manager Parameter Store. **Never hardcode secrets into Dockerfiles or code repositories.**

### Web Application (`cvs-web`)

| Variable Name | Required | Phase | Description |
|---|:---:|:---:|---|
| `SITE_URL` | Yes | Build & Runtime | Canonical site origin (e.g. `https://www.cloudvantagesolutions.com`). Must be an absolute URL starting with `https://` or `http://` without whitespace; validated at startup by container entrypoint guard. |
| `SITE_INDEXABLE` | Yes | Build & Runtime | Search engine indexation toggle: `true` for production; `false` for staging/preview. |
| `INQUIRY_API_URL` | Yes | Build & Runtime | Upstream API destination (e.g. `http://api.internal:8080`). Compiled into the routes manifest, and read at runtime by the careers openings fetch and visitor counter. |
| `PORT` | Yes | Runtime | HTTP listening port for standalone server (default `3050`). |
| `HOSTNAME` | Yes | Runtime | Listening bind address (must be `0.0.0.0` inside containers). |
| `EMPLOYEE_PORTAL_URL` | No | Runtime | HTTPS destination for Employee Corner → Internal Login. Defaults to https://example.com/ until the company supplies the URL. |
| `ASSISTANT_RATE_PER_MINUTE` / `ASSISTANT_RATE_PER_HOUR` / `ASSISTANT_RATE_GLOBAL_PER_MINUTE` | No | Runtime | Limits for `/api/assistant/chat` (defaults 30 / 600 per client, 600 per minute site-wide; `lib/assistant/rate-limit.ts`). In-memory per server process (per isolate on Workers). The Playwright config loosens the per-client limit because the whole suite runs from one address. |

### Backend API (`cvs-api`)

| Variable Name | Required | Phase | Description |
|---|:---:|:---:|---|
| `SERVER_PORT` | Yes | Runtime | Spring Boot application HTTP port (default `8080`). |
| `MANAGEMENT_SERVER_PORT` | Yes | Runtime | Actuator management port (default `8081`). |
| `SPRING_PROFILES_ACTIVE` | Yes | Runtime | Active Spring profile (`production`). |
| `DB_URL` | Yes | Runtime | JDBC connection string to managed Amazon RDS MySQL 8.4 database. |
| `DB_USERNAME` | Yes | Runtime | Application database user with privileges restricted to the inquiry database only. |
| `DB_PASSWORD` | Yes | Runtime | Database password (injected via secret store). |
| `SITE_ORIGINS` | Yes | Runtime | Comma-separated list of permitted web origins for CORS and intake origin validation. |
| `INQUIRY_TRUSTED_PROXIES_HOPS` | Yes | Runtime | Number of trusted proxies appending `X-Forwarded-For` (derived from staging evidence, see §7.A). |
| `INQUIRY_TRUSTED_PROXY_CIDRS` | Yes | Runtime | Private subnet CIDR block of immediate upstream peers reaching Spring Boot (Next.js task or ALB target group subnet, e.g. `10.0.2.0/24`). Never trust entire VPC or public ranges. |
| `INQUIRY_MAIL_ENABLED` | Yes | Runtime | Set to `true` in production to dispatch real email notifications for inbound leads. |
| `INQUIRY_MAIL_FROM` | Yes | Runtime | Verified sender address (e.g. `inquiries@cloudvantagesolutions.com`). |
| `INQUIRY_MAIL_TO` | Yes | Runtime | Recipient address for lead notifications (e.g. `leads@cloudvantagesolutions.com`). |
| `SPRING_MAIL_HOST` | Yes | Runtime | SMTP host (e.g. `email-smtp.us-east-1.amazonaws.com` for Amazon SES). |
| `SPRING_MAIL_PORT` | Yes | Runtime | SMTP port (`587`). |
| `SPRING_MAIL_USERNAME` | Yes | Runtime | SMTP username (injected via secret store). |
| `SPRING_MAIL_PASSWORD` | Yes | Runtime | SMTP password (injected via secret store). |
| `SMTP_AUTH` | No | Runtime | SMTP AUTH (default `true`; automatically off when `SPRING_MAIL_USERNAME` is empty). See §11. |
| `SMTP_STARTTLS` | No | Runtime | Use STARTTLS when the server offers it (default `true`). |
| `SMTP_STARTTLS_REQUIRED` | Yes (prod) | Runtime | Default `false` (local sinks have no TLS). **Must be `true` in production:** with the `production` profile and a mail host configured, the API now refuses to start otherwise (SES on 587). |
| `RETENTION_ENABLED` | No | Runtime | Default `false`. When `true`, a daily job (03:15) **permanently deletes** data older than `RETENTION_INQUIRY_DAYS` (730), `RETENTION_APPLICATION_DAYS` (183, CVs included) and `RETENTION_AUDIT_DAYS` (730). Enable only after legal confirms the periods and the privacy notice states them (audit R-10). |
| `CLAMAV_HOST` / `CLAMAV_PORT` | No | Runtime | Empty = CV malware scanning off. Set to a clamd sidecar (`clamav/clamav`, port 3310) to scan every CV before it is stored or emailed; fails closed (audit R-20). |
| `CAREERS_CLAMAV_REQUIRED` | No | Runtime | `true` = the API refuses to start without `CLAMAV_HOST`, so unscanned CVs can never be accepted. Default `false`; under the `production` profile a missing scanner, `INQUIRY_TRUSTED_PROXIES_HOPS=0` or an unset CAPTCHA are logged as `PRODUCTION_WARNING` lines at startup. |
| `STAFF_OIDC_MAX_SESSION_MINUTES` | No | Runtime | Default `120`. An SSO session ends this many minutes after sign-in (ID token issue time), so a role or group removed at the identity provider stops working within that time. `0` = no limit. SSO sign-in also refuses an ID token whose `email_verified` claim is explicitly `false` (a missing claim, as with Entra ID, is accepted). |
| `INQUIRY_TRUSTED_PROXIES_DIRECT_CLIENTS` | No | Runtime | Default `false`. Set `true` only when visitors reach the API directly (no proxy), so the peer address is the client. Together with a configured hop count it decides whether an address identifies one client (used by the admin lockout's "known network" exception). |
| `SPRING_PROFILES_ACTIVE` | Yes | Runtime | `production` (or its alias `prod`, which activates `production`): secure cookies, bootstrap rules, mail TLS and the `PRODUCTION_WARNING` startup checks, which also flag a non-local `DB_URL` with `useSSL=false` / `sslMode=DISABLED` (use `sslMode=REQUIRED` or `VERIFY_IDENTITY` for RDS). |
| `CAREERS_MAIL_TO` | No | Runtime | Recruiting inbox for career applications; empty = `INQUIRY_MAIL_TO`. |
| `ADMIN_BOOTSTRAP_EMAIL` / `ADMIN_BOOTSTRAP_PASSWORD` | First deploy | Runtime | Creates the first admin when none exists; remove after first sign-in. See §10. |
| `CONTENT_EDITING_ENABLED` | No | Runtime | Phase 2 content draft API; default `false`. See §12. |
| `INQUIRY_CAPTCHA_URL` / `INQUIRY_CAPTCHA_SECRET` | No | Runtime | Property names `inquiry.captcha.url` / `inquiry.captcha.secret` (`CaptchaVerifier.java`); env names follow Spring relaxed binding. Set both or neither; URL must be HTTPS (the API refuses to start otherwise). **WARNING: do not set these yet.** When set, the API rejects every inquiry with 403 unless the request carries a CAPTCHA token, and the website form currently sends none, so enabling it blocks all inquiries until a client widget is built. (The old name `CAPTCHA_SECRET` is not read by any code.) |

---

## 5. Container Build & Run Reference

### Web Container (`cvs-web`)

```bash
# Production Release Build (enforces RELEASE_IMAGE=true and rejects localhost destination)
docker build \
  --file Dockerfile \
  --tag cvs-web:latest \
  --build-arg RELEASE_IMAGE=true \
  --build-arg SITE_URL=https://www.cloudvantagesolutions.com \
  --build-arg SITE_INDEXABLE=true \
  --build-arg INQUIRY_API_URL=http://api.internal:8080 \
  .

# Run (requires runtime SITE_URL)
docker run -d \
  -p 3050:3050 \
  --name cvs-web \
  -e SITE_URL=https://www.cloudvantagesolutions.com \
  -e SITE_INDEXABLE=true \
  cvs-web:latest
```

### API Container (`cvs-api`)

```bash
# Build
docker build \
  --file api/Dockerfile \
  --tag cvs-api:latest \
  api

# Run (requires database and transactional mail credentials in production)
docker run -d \
  -p 8080:8080 \
  -p 8081:8081 \
  --name cvs-api \
  -e DB_URL="jdbc:mysql://rds-endpoint:3306/cvs_inquiry?characterEncoding=utf8&useSSL=true&connectionTimeZone=UTC" \
  -e DB_USERNAME="cvs_app" \
  -e DB_PASSWORD="<injected-from-secret-store>" \
  -e SITE_ORIGINS="https://www.cloudvantagesolutions.com" \
  -e INQUIRY_TRUSTED_PROXIES_HOPS="1" \
  -e INQUIRY_TRUSTED_PROXY_CIDRS="10.0.0.0/16" \
  -e INQUIRY_MAIL_ENABLED="true" \
  -e INQUIRY_MAIL_FROM="inquiries@cloudvantagesolutions.com" \
  -e INQUIRY_MAIL_TO="leads@cloudvantagesolutions.com" \
  -e SPRING_MAIL_HOST="email-smtp.us-east-1.amazonaws.com" \
  -e SPRING_MAIL_PORT="587" \
  -e SPRING_MAIL_USERNAME="<injected-from-secret-store>" \
  -e SPRING_MAIL_PASSWORD="<injected-from-secret-store>" \
  cvs-api:latest
```

---

## 6. Health Checks & Monitoring

- **API Health:** `GET http://localhost:8080/api/v1/public/health` (returns `{"status":"UP"}`).
- **Actuator Health:** `GET http://localhost:8081/actuator/health` (internal management endpoint).
- **Web Health:** `GET http://localhost:3050/` or `GET http://localhost:3050/robots.txt`.
- **Outbox Metric Queries (Implemented):**
  - Database level: `OutboxRepository.stats()` computes `pendingCount`, `oldestPendingAgeSeconds`, `failedCount`, and `maxAttempts`.
  - Application level: `OutboxMonitor` polls every 60s and emits formatted log messages:
    - Aging pending events: `OUTBOX_ALERT: <count> pending event(s), oldest is <age>s old (threshold: 600s)...`
    - Terminal failures: `OUTBOX_ALERT: <count> permanently failed event(s) in outbox. Manual replay required.`
- **Deployed Alarm Configuration (Required in CloudWatch):**
  To ensure alerts reach on-call operators, deploy a CloudWatch Metric Filter and Alarm:
  ```bash
  # 1. Create Metric Filter on ECS CloudWatch Log Group
  aws logs put-metric-filter \
    --log-group-name "/ecs/cvs-api" \
    --filter-name "OutboxAlertFilter" \
    --filter-pattern '{ ($.message = "*OUTBOX_ALERT*") || ($ =~ /OUTBOX_ALERT/) }' \
    --metric-transformations \
        metricName=OutboxAlertCount,metricNamespace=CVS/Inquiry,metricValue=1

  # 2. Create Alarm to notify SNS topic
  aws cloudwatch put-metric-alarm \
    --alarm-name "CVS-Outbox-Stuck-Or-Failed-Alert" \
    --metric-name OutboxAlertCount \
    --namespace CVS/Inquiry \
    --statistic Sum \
    --period 60 \
    --threshold 1 \
    --comparison-operator GreaterThanOrEqualToThreshold \
    --evaluation-periods 1 \
    --alarm-actions "arn:aws:sns:us-east-1:<account-id>:cvs-ops-alerts" \
    --alarm-description "Triggers when outbox queue has aging events (>10m) or terminal FAILED events."
  ```

### Manual Recovery for FAILED Outbox Events
If an external SMTP outage causes an event to exhaust its 24-hour retry window, it transitions to `status = 'FAILED'`. After resolving the SMTP incident, operators replay failed events:
```sql
-- 1. Identify permanently failed events
SELECT id, aggregate_id, attempts, created_at, last_error FROM cvs_inquiry.outbox_event WHERE status = 'FAILED';

-- 2. Safely replay a specific event (resets attempts, clears error, and grants a fresh 24h retry window)
UPDATE cvs_inquiry.outbox_event
SET status = 'PENDING', next_attempt_at = UTC_TIMESTAMP(3), attempts = 0, last_error = NULL, created_at = UTC_TIMESTAMP(3)
WHERE id = <event_id> AND status = 'FAILED';
```
Administrators can do the same from the admin panel (Email delivery → Undelivered notifications) or with
`POST /api/v1/admin/mail/replay` (CSRF; `?includeSkipped=true` also re-queues events from the last 7 days created while mail
sending was switched off). Audited as `MAIL_REPLAY`.

---

## 7. Staging Verification & Operational Notes

### A. Ingress Attribution, Trusted CIDRs, and Hop Count Verification in Staging

#### Understanding the Ingress Chain & Immediate Socket Peer
Spring Boot receives incoming HTTP requests from its **immediate socket peer** (`req.getRemoteAddr()`).
Depending on your deployment routing topology:
1. **Next.js Standalone Rewrite Topology (Default):**
   `[Visitor] -> [CloudFront] -> [ALB] -> [Next.js Standalone Task] -> [Spring Boot API Task]`
   - Immediate socket peer seen by Spring Boot: The Next.js container task private IP.
   - `INQUIRY_TRUSTED_PROXY_CIDRS` must match the specific private subnet CIDR of the Next.js container tasks (e.g. `10.0.2.0/24`), NOT the entire VPC indiscriminately, and NEVER public CIDRs.
2. **Direct ALB Path Routing Topology:**
   `[Visitor] -> [CloudFront] -> [ALB] -> [Spring Boot API Task]`
   - Immediate socket peer seen by Spring Boot: The ALB internal network interface IP.
   - `INQUIRY_TRUSTED_PROXY_CIDRS` must match the specific private subnet CIDR of the ALB target group interfaces.

#### Deriving the Exact Hop Count (`INQUIRY_TRUSTED_PROXIES_HOPS`)
Do NOT hardcode 1 or 2 hops without evidence. Each intermediary behaves differently:
- **CloudFront CDN:** Appends or sets the real viewer IP in `X-Forwarded-For`.
- **AWS ALB:** By default (`routing.http.xff_header_processing.mode=append`), appends the connecting client IP (CloudFront edge IP) to `X-Forwarded-For`. If set to `preserve`, it preserves existing headers without appending. If set to `remove`, it strips incoming headers.
- **Next.js Standalone Proxy:** When rewriting `/api/v1/*`, Next.js acts as an internal reverse proxy, preserving or appending upstream forwarding headers.

Therefore:
- Count the exact number of trusted proxy hops that append to `X-Forwarded-For` after the visitor:
  - If CloudFront appends viewer IP and ALB appends CloudFront IP before Spring: $N = 2$.
  - If ALB is configured with `mode=preserve`: $N = 1$.
  - If Next.js rewrite adds another hop: $N = 2$ or $3$ depending on proxy header configuration.
- Set `INQUIRY_TRUSTED_PROXIES_HOPS=N`.
- If `proxyHops` is too small: Spring Boot extracts an internal proxy IP, grouping all visitors into one rate-limit bucket.
- If `proxyHops` is too large or CIDR is untrusted: Spring Boot falls back safely to `remoteAddr`.

#### Mandatory Staging Acceptance Check (Using Real POST Intake)
> [!IMPORTANT]
> The backend intake security filter (`IntakeFilter`) strictly inspects `POST /api/v1/inquiries` (GET requests bypass the intake filter).
> Always verify IP attribution using the real inquiry POST path with controlled test data.

1. **Test Setup:**
   - Coordinate testing from **two known, distinct client IP addresses** (e.g. Client A on office broadband, Client B on cellular network).
   - Use test inquiry data containing the honeypot field (`"website": "staging-acceptance-test"`). The backend `InquiryFacade` will silently absorb the inquiry in memory, returning an HTTP 201 synthetic receipt without writing to the database or dispatching notification emails.

2. **Step 1: Test Spoofing Resistance (Client A):**
   Submit an inquiry with a spoofed leftmost `X-Forwarded-For` header:
   ```bash
   curl -i -X POST https://staging.cloudvantagesolutions.com/api/v1/inquiries \
     -H "Content-Type: application/json" \
     -H "Origin: https://staging.cloudvantagesolutions.com" \
     -H "Idempotency-Key: $(uuidgen 2>/dev/null || node -e 'console.log(crypto.randomUUID())')" \
     -H "X-Forwarded-For: 198.51.100.254" \
     -d '{
       "inquiryType": "Oracle Fusion HCM consulting",
       "fullName": "Staging Acceptance Tester",
       "email": "staging-acceptance@cloudvantagesolutions.com",
       "message": "Testing ingress hop count and anti-spoofing.",
       "privacyAccepted": true,
       "privacyNoticeVersion": "2026-11",
       "website": "staging-acceptance-test"
     }'
   ```
   - Verify HTTP 201 Created is returned.
   - Verify that the rate limiter does NOT attribute `198.51.100.254` (the spoofed header).

3. **Step 2: Verify Multi-Client Rate Limit Independence (Client A vs Client B):**
   - Submit 5 test inquiries from Client A in rapid succession to trigger Client A's per-minute quota limit.
   - On the 6th submission, verify Client A receives `HTTP 429 Too Many Requests` with a `Retry-After` header.
   - Immediately submit a single test inquiry from Client B.
   - **Verification:** Client B must receive `HTTP 201 Created` successfully. If Client B receives HTTP 429, the hop count is misconfigured (attributing all traffic to CloudFront or ALB).

4. **Operational Privacy Guard:**
   - **Never log raw visitor IP addresses in routine production application logs.**
   - In staging, verify IP attribution via temporary DEBUG-level logging in `IntakeFilter` or by observing rate limiter `Retry-After` behavior across the two test clients, then restore `logging.level.com.corporate.inquiry=INFO` before production cutover.

### B. Rate Limiting Scope & Rolling Restarts

**Staff sessions, sign-in lockout memory and the site navigator limit are in memory per process.** With more
than one API task, enable sticky sessions (ALB stickiness on the staff cookie) or staff are signed out when
a request lands on another task; a restart signs everyone out. Spring Session JDBC would remove this limit
and is the recommended next step before scaling the API beyond one task.
- **Per-JVM Scope:** The `RateLimiter` runs in-memory per Spring Boot container instance (sliding window: 5 req/min, 20 req/hr per IP).
- **Fleet Impact:** With $N$ active container tasks behind ALB, an IP can submit up to $N \times \text{limit}$ if requests are round-robined across all instances.
- **Restart Impact:** Rolling container deployments reset the in-memory window. This is an intentional lightweight architecture to avoid a shared external Redis single-point-of-failure.

### C. Outbox Delivery Semantics & Crash Window
- The transactional outbox provides **at-least-once** delivery guarantee.
- **Crash Window:** If a container abruptly dies between `mail.send()` and `outbox.sent()`, the database record remains `PENDING`. After the 5-minute lease expires (`next_attempt_at <= UTC_TIMESTAMP(3)`), another dispatcher worker will claim and deliver the event again.
- **Operator Handling of Duplicate Emails:** Each notification email contains the immutable inquiry `Reference ID` (UUID from `inquiry.public_id`) in its subject line and body. If a sales rep receives two emails with the exact same `Reference ID`, it indicates an automatic crash recovery redelivery. No customer data or database state is duplicated. The duplicate notification can be safely ignored.

---

## 8. Staff inbox (/admin) — company SSO (OpenID Connect)

> Since 2026-11-28 the panel's primary sign-in is **email + password** (§10). Company SSO below is
> optional: when configured, `/admin/login` shows "Sign in with company account" as a second button.

The private staff inbox is served by the website at `/admin`; sign-in, sessions, CSRF and every
permission check live in the Spring Boot API (`api/.../staff`). The API acts as an OIDC client of the
company identity provider. **MFA is enforced at the IdP.** No CRM or staff-identity integration existed
in the repository, so this is the integration (build plan D10 / §349).

### What the owner must supply (API runtime env, from the IdP app registration)

| Variable | Example | Notes |
|---|---|---|
| `STAFF_OIDC_ISSUER_URI` | Entra ID: `https://login.microsoftonline.com/<tenant-id>/v2.0` · Okta: `https://<org>.okta.com` · Google: `https://accounts.google.com` | Discovery (`/.well-known/openid-configuration`) runs at the first sign-in, not at startup. |
| `STAFF_OIDC_CLIENT_ID` | `00000000-…` | Leave empty to disable staff sign-in (admin API then denies everything). |
| `STAFF_OIDC_CLIENT_SECRET` | (secret) | Store in AWS Secrets Manager. Confidential client, `client_secret_basic`. |
| `STAFF_OIDC_REDIRECT_URI` | `https://www.cloudvantagesolutions.com/api/v1/auth/login/oauth2/code/staff` | **Must be the public site URL** and registered at the IdP as the redirect/reply URL. |
| `STAFF_OIDC_ROLES_CLAIM` | Entra: `roles` (app roles) or `groups` · Okta: `groups` | Claim that carries staff/manager membership (add it to the ID token at the IdP). |
| `STAFF_OIDC_STAFF_VALUES` | `cvs-staff` | Comma-separated claim values that grant staff access. |
| `STAFF_OIDC_MANAGER_VALUES` | `cvs-managers` | Values that grant manager access (reassigning). Managers are also staff. |
| `STAFF_OIDC_ADMIN_VALUES` | `cvs-admins` | Optional (default empty). Values that grant the ADMIN role (users, email settings, content). |
| `STAFF_OIDC_ALLOWED_EMAIL_DOMAINS` | `cloudvantagesolutions.com` | Optional extra gate on the `email` claim. |
| `STAFF_OIDC_SCOPES` | `openid,profile,email` | Default is fine. |
| `STAFF_COOKIE_SECURE` | `true` | Keep `true` in every HTTPS environment (default). `false` only for plain-http hosts (local, or an http preview host with `SITE_INDEXABLE=false`): browsers drop Secure cookies on http and sign-in loops back to `/admin/login`. The API logs a warning at startup when the value does not match the redirect URI's scheme. |
| `STAFF_SESSION_TIMEOUT` | `8h` | Idle timeout of the staff session. |

**IdP app registration:** web application, authorization code flow, redirect URI as above, ID token
includes `email`, `name` and the roles/groups claim. Create the two groups or app roles (`cvs-staff`,
`cvs-managers`) and assign people. Users outside both are refused at sign-in.

**Routing:** nothing new to route. Sign-in uses `/api/v1/auth/*` and the inbox API `/api/v1/admin/*`,
both under the existing `/api/v1` rewrite to the API. CloudFront must **not cache** `/admin*` or
`/api/*`, and must forward cookies and the `X-XSRF-TOKEN` header for `/api/v1/*`.

### Security model
- Staff session: `CVS_STAFF_SESSION` cookie, HttpOnly, SameSite=Lax, Secure; separate filter chain from
  the stateless public API, so `POST /api/v1/inquiries` is unchanged (no session, no CSRF token needed).
- CSRF: every staff write needs the `XSRF-TOKEN` cookie value echoed in `X-XSRF-TOKEN`.
- Roles: every `/api/v1/admin/**` read/write requires staff; reassign and the staff list require manager;
  only the owner (or a manager) changes status; claims are atomic (one winner).
- Audit: owner and status changes are recorded in `inquiry_activity` (who, what, from, to, when).
- Email delivery (`outbox_event.status`) and customer follow-up (`inquiry.follow_up_status`) are separate.

### Local testing (test identity provider — never deploy it)
`node tools/test-idp/server.mjs` starts a local OIDC provider on `http://localhost:9400`
(client `cvs-staff-inbox` / `local-test-secret`; identities Alice & Bob = staff, Maya = manager,
Eve = no access). Run the API with:

```
STAFF_OIDC_ISSUER_URI=http://localhost:9400 STAFF_OIDC_CLIENT_ID=cvs-staff-inbox \
STAFF_OIDC_CLIENT_SECRET=local-test-secret STAFF_COOKIE_SECURE=false \
STAFF_OIDC_REDIRECT_URI=http://localhost:3050/api/v1/auth/login/oauth2/code/staff ./gradlew bootRun
```

Full journey test on real services (test IdP + API on `cvs_inquiry_test` + production web build):
`npx playwright test -c playwright.staff.config.ts`.

### Database
Migration `V2__service_interest_and_staff_inbox.sql` adds nullable/defaulted columns only
(`service_interest`, `origin_path`, `follow_up_status` default `NEW`, `owner_subject`, …) plus
`staff_member` and `inquiry_activity`. Existing inquiries stay readable and appear as New / Unassigned.
`INQUIRY_SERVICES` (optional) overrides the allowed service slugs; it must match the website's
`/services/[slug]` pages (checked by `tests/e2e/service-interest.spec.ts`).

---

## 9. Online job applications & site navigator (2026-11-27)

- **Applications:** `/careers` → "Apply now" opens an on-site form → `POST /api/v1/careers/apply` (multipart, CV PDF/DOCX ≤ 5 MB, content-checked) → `job_application` table (migration V3) → recruiting email with the CV attached via the outbox (`JOB_APPLICATION_NOTIFY`).
  - `CAREERS_MAIL_TO` (API, optional): recruiting inbox; empty = `INQUIRY_MAIL_TO`. Uses the same SMTP settings.
  - Open positions: `careers.jobs.<slug>=<title>` in `api/src/main/resources/application.properties`; must match `content/site.ts` `careers.openings` (checked by `tests/e2e/careers.spec.ts`).
  - Apply opens the site's intake form. Managers access the recruiting queue at /admin via Employee Corner → Admin Login, and can review CVs and update statuses.
  - CloudFront/ALB must allow request bodies up to 6 MB on `POST /api/v1/careers/apply`.
  - CVs are personal data stored in the database: agree a retention period and add it to the privacy notice.
- **Site navigator ("Ask Cloud Vantage"):** answers come from `lib/assistant/site-navigator.ts` over the site's own content. No Gemini, no API key, no voice. `GEMINI_*` and `ASSISTANT_ENABLED` are no longer used; CSP `connect-src` is `'self'` and `Permissions-Policy` has `microphone=()`.

---

## 10. Admin sign-in: email + password (2026-11-28)

Owner decision: the admin panel (`/admin`) uses its own accounts with email + password. Company SSO
(§8) keeps working as an optional second button when it is configured. Both end in the same
`CVS_STAFF_SESSION` session and the same roles.

### Roles

| Role | Sees | Can also |
|---|---|---|
| `STAFF` | Contact inquiries | Claim inquiries, move their own inquiries New → Contacted → Closed |
| `MANAGER` | Contact inquiries **and** career applications (with CV download) | Reassign inquiries, update application status |
| `ADMIN` | Everything a manager sees | Manage admin users, see SMTP status and send a test email, read content/media/audit (Phase 2) |

Career applications contain CVs (personal data), so they stay **manager and admin only**: ordinary
`STAFF` accounts never see them, also not by email notification.

Application status changes are audited like inquiries: `V6__application_activity.sql` adds
`application_activity` (actor, from, to, time; deleted together with its application), shown as
"History" under each application and served by `GET /api/v1/admin/applications/{reference}/activity`.
The application list also shows the email-notification status of each application.

### Create the first administrator

Set these on the API task (secret store for the password), deploy, sign in, then **remove them**:

| Variable | Example | Notes |
|---|---|---|
| `ADMIN_BOOTSTRAP_EMAIL` | `owner@cloudvantagesolutions.com` | Used only when **no active ADMIN account exists**. |
| `ADMIN_BOOTSTRAP_PASSWORD` | (secret) | 12+ characters, at most 72 bytes, three of: lower case / upper case / digit / symbol; must not contain the email name. Stored as a bcrypt hash, never logged. |
| `ADMIN_BOOTSTRAP_NAME` | `Owner` | Optional display name (default `Administrator`). |

At startup the API logs `ADMIN_BOOTSTRAP created the first administrator (o***@…)`, or why it skipped
(already an admin, weak password, invalid email). The bootstrap account is flagged so the panel asks
for a new password at first sign-in (Profile → Change password). Further users are added in the panel
(Users, ADMIN only) with a temporary password.

Recovery: if every administrator is deactivated or forgotten, set the two variables again with a new
email and restart one API task.

### Endpoints

| Method | Path | Who | Notes |
|---|---|---|---|
| `GET` | `/api/v1/auth/options` | anyone | `{password, sso, setupRequired}`; also issues the `XSRF-TOKEN` cookie |
| `POST` | `/api/v1/auth/password-login` | anyone | JSON `{email, password}` + `X-XSRF-TOKEN`. `200 {redirect}`, `401 code=invalid`, `423 code=locked`, `429 code=rate_limited` |
| `POST` | `/api/v1/auth/logout` | signed in | ends the session (`204`) |
| `GET` | `/api/v1/auth/login` | anyone | starts company SSO; problems redirect to `/admin/login?error=setup` or `?error=unavailable` |
| `GET` | `/api/v1/admin/me` | staff | now also returns `admin`, `role` and `authSource` (`PASSWORD`/`SSO`) |

### Profile & settings, and user management

In the panel, "Profile & settings" is available to every role and "Users" to administrators.

| Method | Path | Who | Notes |
|---|---|---|---|
| `GET` | `/api/v1/admin/profile` | staff | name, email, role, sign-in method, notification flags, `mustChangePassword` |
| `PUT` | `/api/v1/admin/profile` | staff (password accounts) | `{displayName, email, currentPassword?}`; a new email needs the current password. SSO accounts: `422` (IdP-managed) |
| `POST` | `/api/v1/admin/profile/password` | staff (password accounts) | `{currentPassword, newPassword}`; strength-checked; a wrong current password counts towards the lockout |
| `PUT` | `/api/v1/admin/profile/notifications` | staff | `{notifyInquiries, notifyApplications}`; application emails (CVs) only for MANAGER/ADMIN |
| `GET` | `/api/v1/admin/users` | ADMIN | everyone who can use the panel (password and SSO accounts) |
| `POST` | `/api/v1/admin/users` | ADMIN | `{email, displayName, role, temporaryPassword}`; the person must change it at first sign-in |
| `PUT` | `/api/v1/admin/users/{id}/role` | ADMIN | `{role}`; password accounts only (SSO roles follow the IdP) |
| `POST` | `/api/v1/admin/users/{id}/deactivate` | ADMIN | ends access; open sessions end on their next request |
| `POST` | `/api/v1/admin/users/{id}/activate` | ADMIN | restores access and clears a lockout |

Safety rules: nobody changes their own role or deactivates themselves, and the last active
administrator cannot be demoted or deactivated (`409`). Every change is written to `admin_audit_log`.
All writes need the CSRF header.

### Security behaviour

- Passwords: bcrypt (`ADMIN_BCRYPT_STRENGTH`, default 12). Every attempt runs exactly one bcrypt
  comparison, and unknown email, wrong password and deactivated account all return the same
  `401 invalid`, so responses do not reveal which emails have accounts.
- Lockout: after `ADMIN_LOGIN_MAX_FAILURES` (default 5) wrong passwords the account is locked for
  `ADMIN_LOGIN_LOCKOUT_MINUTES` (default 15). Unknown emails are tracked the same way in memory, so
  `423 locked` is not an account oracle either. An administrator can unlock by re-activating the user.
  A lock cannot keep the real user out: while locked, the correct password is still accepted from a
  client IP the account signed in from before (remembered in memory since startup); wrong passwords
  from that IP are still refused. This exception only applies when the address really identifies one
  client: `INQUIRY_TRUSTED_PROXIES_HOPS` > 0 (or `INQUIRY_TRUSTED_PROXIES_DIRECT_CLIENTS=true`), and the
  address is not loopback or a trusted proxy. With hops=0 behind a load balancer the lock always holds.
- Last administrator: demoting or deactivating an administrator locks the active administrators' rows,
  so two administrators acting at the same moment cannot leave none.
- CV downloads are recorded in the audit log (`APPLICATION_CV_DOWNLOADED`, who and which application).
- Temporary passwords: an account with `must_change_password` (new users, the bootstrap admin) can
  only use `/api/v1/admin/me`, `/api/v1/admin/profile/**` and sign-out until the password is changed
  (`403 code=password_change_required`); the panel opens Profile & settings.
- Password change: signs out every other session of that account on its next request
  (`401 code=signed_out`); the session that changed it stays signed in.
- Rate limit: `ADMIN_LOGIN_RATE_PER_MINUTE` / `ADMIN_LOGIN_RATE_PER_HOUR` (default 10 / 60) per client
  IP, using the same trusted-proxy rules as the contact form but a separate bucket.
- CSRF: the sign-in POST is CSRF-protected with the same double-submit cookie as every staff write.
- Session: new session id at sign-in (no fixation), CSRF token rotated, HttpOnly + SameSite=Lax +
  Secure cookie (see `STAFF_COOKIE_SECURE` in §8). A deactivated account's open sessions end on their
  next request (`401 code=signed_out`); role changes apply immediately.
- Audit: sign-ins (succeeded, failed, locked, refused) are written to `admin_audit_log`; failed
  attempts for unknown emails are not stored.
- MFA: the `admin_user.totp_secret` column is reserved for a later TOTP step; it is not used yet.

### One sign-in page

`/admin/login` (and `/ar/admin/login`) explains every outcome: wrong credentials, locked, rate
limited, session ended, company sign-in not configured (`setup`), API or identity provider
unreachable (`unavailable`), not in the staff groups (`forbidden`), SSO error (`signin`). `/admin`
forwards signed-out visitors there, and the sign-in page forwards signed-in visitors to `/admin`.

### Database

`V5__admin_user_and_audit_log.sql` (additive): `admin_user` (email unique per sign-in method, bcrypt
`password_hash`, `role` ADMIN, MANAGER or STAFF, `active`, `failed_attempts`, `locked_until`,
`last_login_at`, `must_change_password`, `notify_inquiries`, `notify_applications`, `totp_secret`,
timestamps) and the append-only `admin_audit_log`. SSO users get an `admin_user` row (`auth_source =
SSO`, no password) at their first company sign-in so they can set notification preferences and be
deactivated; their name, email and role keep following the identity provider.

---

## 11. SMTP and notification emails (2026-11-28)

### Required on the API task (Amazon SES on port 587)

| Variable | Value | Notes |
|---|---|---|
| `INQUIRY_MAIL_ENABLED` | `true` | `false` = nothing is sent; outbox rows become `SKIPPED` and the panel shows "Not sent (mail disabled)". |
| `SPRING_MAIL_HOST` | `email-smtp.<region>.amazonaws.com` | |
| `SPRING_MAIL_PORT` | `587` | STARTTLS port. (465 = implicit TLS, not covered by these defaults.) |
| `SPRING_MAIL_USERNAME` / `SPRING_MAIL_PASSWORD` | SES SMTP credentials | Secret store only. Never shown in the panel or logs. |
| `SMTP_STARTTLS_REQUIRED` | `true` | Refuse to send without encryption. Under the `production` profile the API **fails to start** when this is not `true`. |
| `SMTP_AUTH` | `true` (default) | Switched off automatically when no username is set (local capture sinks). |
| `SMTP_STARTTLS` | `true` (default) | |
| `INQUIRY_MAIL_FROM` | verified SES sender | e.g. `inquiries@cloudvantagesolutions.com` |
| `INQUIRY_MAIL_TO` | company inbox for contact inquiries | Always receives inquiry emails. |
| `CAREERS_MAIL_TO` | recruiting inbox | Always receives application emails (with CV); empty = `INQUIRY_MAIL_TO`. |

Local development and CI capture sinks (`tools/smtp-sink.mjs`) need no change: no username means no
AUTH, and STARTTLS is only used when the server offers it.

### Behaviour

- **Reply-To**: inquiry emails reply to the visitor (application emails already replied to the candidate).
- **Opted-in admins**: active admin users who switched on "New contact inquiries" / "New career
  applications" in Profile & settings receive their own copy, sent after the company inbox message.
  Only the company inbox message decides the outbox result: a rejected or bouncing staff address is
  logged (category only) and never blocks or repeats the company email. Application emails (CVs) only
  go to opted-in managers and administrators. If the opt-in lookup fails, the company inbox is still notified.
- **Honest status**: `outbox_event.status` gains `SKIPPED` (`V7__outbox_skipped_status.sql`) for
  "mail disabled". It is never reported as `SENT`.
- **Error categories** stored in `outbox_event.last_error` (never raw server text): `TLS_REQUIRED`
  (new: `530 … STARTTLS`), `AUTHENTICATION_FAILED`, `CONNECTION_TIMEOUT`, `RECIPIENT_REJECTED`,
  `RATE_LIMITED`, `MAIL_SERVER_UNAVAILABLE`, `DELIVERY_ERROR`.

### Admin panel: Email delivery (ADMIN only)

| Method | Path | Notes |
|---|---|---|
| `GET` | `/api/v1/admin/mail/status` | enabled, configured, host:port, STARTTLS / required, whether AUTH is used, From, company inboxes, queue counts (pending / failed / skipped), last success, last failure category. No username or password. |
| `POST` | `/api/v1/admin/mail/replay` | CSRF; re-queues FAILED notifications (`?includeSkipped=true` also SKIPPED ones); refused while mail is disabled; returns `{replayed}`. 3 per minute per admin; audited as `MAIL_REPLAY`. |
| `POST` | `/api/v1/admin/mail/test` | CSRF; sends one test email to the signed-in admin's own address; returns `{sent, category}`. 3 per minute per admin; audited as `MAIL_TEST`. |

Last success / failure come from the outbox (all API tasks) plus this task's most recent test email.

---

## 12. Phase 2 readiness: content editing schema (2026-11-28)

`V8__content_editing_phase2.sql` adds `site_content`, `site_content_revision` and `media_asset`
(additive; nothing on the public site reads them). ADMIN-only endpoints under
`/api/v1/admin/content`, `/api/v1/admin/media` and `/api/v1/admin/audit` read them; saving drafts
(`PUT /api/v1/admin/content/{key}/draft`) is refused until `CONTENT_EDITING_ENABLED=true` (default
`false`). Key mapping and rollout plan: `docs/production-readiness/phase-2-content-editing.md`.

## Footer visitor counter (2026-11-29)

- The footer calls the same-origin route `POST /api/visitors` (app/api/visitors/route.ts), which forwards to the API's `POST /api/v1/visitors/ping`. If the API is unreachable the route answers 204 and the counter stays hidden.
- Counting is cookieless: SHA-256 of IP + User-Agent with a random salt that rotates daily (never stored); only daily totals are persisted (`visitor_daily`, Flyway V9). GPC/DNT, signed-in staff and bots are not counted.
- For correct per-visitor IPs the API must trust the web tier as a proxy: set `INQUIRY_TRUSTED_PROXIES_HOPS` / `INQUIRY_TRUSTED_PROXY_CIDRS` (properties `inquiry.trusted-proxies.*`) to cover the Next.js server; otherwise all visitors share the web server's IP and live counts are under-reported.
- Optional: `VISITORS_TIME_ZONE` (property `visitors.time-zone`, default `Asia/Kolkata`) sets when the daily count resets.

## Test hosting on Cloudflare Workers (2026-11-29)

- The Next.js site deploys to Cloudflare Workers on the free `*.workers.dev` domain via the OpenNext adapter (`open-next.config.ts`, `wrangler.jsonc`, worker name `cloud-vantage-test`).
- CI/CD: Cloudflare **Workers Builds** is connected to this GitHub repo. Every push to `main` builds and deploys automatically. Settings: build command `npx opennextjs-cloudflare build`, deploy command `npx wrangler deploy`, branch `main`.
- Local: `npm run cf:build` (bundle check), `npm run cf:deploy` (manual deploy after `npx wrangler login`).
- The test site is noindex (`SITE_INDEXABLE=false` in wrangler vars). Whether the Spring Boot API and MySQL are reachable from the test site is **unverified**: nothing in this repo hosts them on Cloudflare. Verify that `INQUIRY_API_URL` points at a live API before relying on contact/careers submit, admin or the visitor counter there; otherwise they degrade gracefully.
- **Static asset caching:** `public/_headers` sets long-lived caching for `/_next/static/*` (immutable) and `/images/*` (1 day + stale-while-revalidate 7 days). OpenNext copies `public/*` into `.open-next/assets` (confirmed in `@opennextjs/aws` `createAssets.js`), and Workers Static Assets document `_headers` support; that it takes effect on the deployed site is **unverified**, so after the next deploy run `curl -sI https://<host>/_next/static/<any chunk>` and check `cache-control`.
- **Worker entry and video byte ranges (2026-12-02):** `wrangler.jsonc` `main` is `cloudflare/worker.ts`, which wraps the generated `.open-next/worker.js` ([OpenNext custom worker](https://opennext.js.org/cloudflare/howtos/custom-worker)). Workers Static Assets answer `Range` requests with the whole file (200, checked on the deployed site), which iOS Safari refuses to play and other browsers cannot seek in. So `assets.run_worker_first: ["/videos/*"]` sends only the homepage hero clips (`public/videos/`) through `cloudflare/video-range.ts`, which returns proper `206` partial responses. Verified locally with `wrangler dev`. After the next deploy, check: `curl -s -D - -o /dev/null -H "Range: bytes=0-1" https://<host>/videos/clips/phase-00-720p.mp4` should print `206` and `Content-Range: bytes 0-1/…`.
- Route count: the site has 40 public paths x EN/AR = 80 URLs. Motion is CSS-only (no GSAP, Framer Motion, Motion, Lenis or Three.js).

### Gating deploys on CI (R-21)

Workers Builds deploys every push to `main` independently of GitHub Actions, so a failing CI run does not stop a deploy. Pick one fix (owner action in the GitHub / Cloudflare dashboards):

- **Option A (simplest):** GitHub, Settings, Branches, add a protection rule for `main`: require a pull request and the required status checks "Web Quality & E2E Tests", "API Integration Tests" and "Docker Build & Smoke Tests". Nothing reaches `main` unless CI passed, so Workers Builds only ever deploys green code.
- **Option B:** Cloudflare dashboard, Workers & Pages, `cloud-vantage-test`, Settings, Builds: disconnect the Git integration, then enable the commented `deploy` job at the bottom of `.github/workflows/ci.yml` (change `if: false` to `if: github.ref == 'refs/heads/main'`). It uses `needs:` on the test jobs. Add repository secrets `CLOUDFLARE_API_TOKEN` (Workers edit permission) and `CLOUDFLARE_ACCOUNT_ID`. Also provide `SITE_URL` to the build (it is a build variable today in the Cloudflare dashboard).

---

## 13. Operations runbook (owner decisions marked; nothing below is set up unless stated)

Incident owner: `[OWNER: name]`, backup contact: `[OWNER: name]`.

**Rollback**
- Cloudflare Workers: `npx wrangler deployments list`, then `npx wrangler rollback <version-id>` (or the dashboard: Deployments, Rollback). Static assets and the worker roll back together.
- Docker/ECS: keep every release tagged by git SHA (`cvs-web:<sha>`, `cvs-api:<sha>`, never only `latest`); roll back by redeploying the previous tag (new ECS task definition revision or `aws ecs update-service --task-definition <previous>`). Flyway migrations are forward-only: before rolling the API back across a migration, confirm the older image tolerates the newer schema, or restore from backup.

**MySQL backup and restore drill** (placeholders only; use the secret store for credentials)
1. Backup: `mysqldump --single-transaction --routines --set-gtid-purged=OFF -h <DB_HOST> -u <DB_USER> -p <DB_NAME> | gzip > cvs-<date>.sql.gz` (on RDS also enable automated backups and a retention period, owner decision).
2. Restore into a scratch database, never straight over production: `mysql -h <SCRATCH_HOST> -u <USER> -p -e "CREATE DATABASE cvs_restore_check"` then `gunzip -c cvs-<date>.sql.gz | mysql -h <SCRATCH_HOST> -u <USER> -p cvs_restore_check`.
3. Verify: row counts of `inquiry`, `job_application`, `outbox_event` and the newest `created_at` match expectations; start the API against the scratch DB if needed.
4. Record the date, duration and result of the drill. Repeat on a schedule `[OWNER: frequency]`.

**Uptime check** (owner decision, not configured): external probe of `https://<site>/` and the API's `GET /api/v1/public/health` (expects `{"status":"UP"}`), alerting to `[OWNER: channel]`. Options: Cloudflare Health Checks, UptimeRobot/Better Stack, AWS Route 53 health checks.

**Error tracking** (owner decision, not configured): Workers observability is enabled in `wrangler.jsonc` (logs only). Options for exceptions and alerts: Sentry (web and API), Cloudflare Logpush/Tail workers, CloudWatch alarms on `/ecs/cvs-api` error patterns.

**Failed notifications:** check `GET /api/v1/admin/mail/status` (queue counts) and the `outbox_event` table (`status` FAILED/SKIPPED).
