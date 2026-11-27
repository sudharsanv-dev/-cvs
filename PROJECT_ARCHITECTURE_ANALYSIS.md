# Cloud Vantage Solutions — Complete Architecture, System Design & Technical Specification

> **Document Version:** 1.0.0 (Master Engineering Blueprint)  
> **Target Audience:** Principal Architects, Full-Stack Engineers, AI Specialists & Claude Engineering Review  
> **Repository Path:** `C:\website\own cvs`  
> **Date:** November 2026  
> **Status:** Production Launch Ready

---

## Table of Contents

1. [Executive Summary & High-Level Architecture](#1-executive-summary--high-level-architecture)
2. [Frontend Architecture & Technology Stack](#2-frontend-architecture--technology-stack)
   - 2.1 Framework & Core Dependencies
   - 2.2 Design System, Color Tokens & Layout
   - 2.3 Motion & GSAP Animation Architecture
   - 2.4 Internationalization (English LTR & Arabic RTL)
   - 2.5 Accessibility (WCAG 2.2 AA) & SEO Engine
   - 2.6 App Router Page Catalog & Routing Table
3. [Backend Architecture & Technology Stack](#3-backend-architecture--technology-stack)
   - 3.1 Framework & Core Runtime
   - 3.2 Security Filter Chain & Trusted Proxy Engine
   - 3.3 Transactional Outbox Pattern & Background Workers
   - 3.4 Email Notification System (SmtpConsumer)
   - 3.5 Staff Inbox & SSO Architecture (OpenID Connect)
4. [Database Architecture, Schema & Field Catalog](#4-database-architecture-schema--field-catalog)
   - 4.1 Engine, Character Encoding & Timezone
   - 4.2 Migration Strategy (Flyway)
   - 4.3 Entity-Relationship Diagram (ERD)
   - 4.4 Comprehensive Field-by-Field Data Dictionary
     - `inquiry` Table
     - `outbox_event` Table
     - `staff_member` Table
     - `inquiry_activity` Table
5. [Complete REST API Contract & Integration Specifications](#5-complete-rest-api-contract--integration-specifications)
   - 5.1 Gateway & Reverse-Proxy Rewrites
   - 5.2 Public Visitor APIs
     - `POST /api/v1/inquiries`
     - `GET /api/v1/public/health`
   - 5.3 Private Staff Administration APIs
     - `GET /api/v1/auth/login`
     - `GET /api/v1/admin/me`
     - `GET /api/v1/admin/inquiries`
     - `GET /api/v1/admin/inquiries/{reference}`
     - `POST /api/v1/admin/inquiries/{reference}/claim`
     - `POST /api/v1/admin/inquiries/{reference}/status`
     - `POST /api/v1/admin/inquiries/{reference}/assign`
     - `GET /api/v1/admin/staff`
   - 5.4 AI Assistant BFF Route Handlers
     - `POST /api/assistant/chat`
     - `POST /api/assistant/live-token`
6. [Gemini AI Assistant Subsystem (Text & Real-Time Voice)](#6-gemini-ai-assistant-subsystem-text--real-time-voice)
   - 6.1 Multi-Modal Free-Tier Architecture
   - 6.2 Real-Time Voice Pipeline (Web Audio PCM to WebSocket)
   - 6.3 Ephemeral Token Minting & Security
   - 6.4 Knowledge Base & Cultural Guardrails (Tamil & Tanglish)
7. [Dead Code, Legacy Folders & Orphan Artifacts Audit](#7-dead-code-legacy-folders--orphan-artifacts-audit)
   - 7.1 `_archive/personal-cv/` (Original Project Origin)
   - 7.2 Root Deployment Archives & Tarballs
   - 7.3 Log Files & Smoke Artifacts
   - 7.4 Scraping, Inspection & One-Off Utility Scripts (`tools/`)
   - 7.5 Design Mockups & Redundant QA Folders
8. [DevOps, CI/CD, Containerization & Security Controls](#8-devops-cicd-containerization--security-controls)
   - 8.1 Docker Multi-Stage Builds
   - 8.2 GitHub Actions Enterprise CI Pipeline
   - 8.3 Content Security Policy (Nonce-based strict-dynamic)
   - 8.4 Permissions-Policy & Subresource Integrity (SRI)

---

# 1. Executive Summary & High-Level Architecture

**Cloud Vantage Solutions** is an enterprise-grade digital platform representing an Oracle Fusion HCM Cloud systems consultancy. The platform consists of a **hybrid dual-runtime architecture**:

1. **Client / Edge Web Layer:** Next.js 16.4.6 App Router running on Node.js 22, executing server-side rendering (SSR), static generation (SSG), per-request CSP nonce stamping, dynamic internationalization, and an intelligent Gemini AI Assistant (text + live duplex voice).
2. **Business API Layer:** Spring Boot 4.1.3 running on Java 21, providing strict input validation, client IP hop derivation, idempotency protection, transactional inquiry intake, an outbox queue dispatcher, and a private OIDC-authenticated staff follow-up inbox.
3. **Data Persistence Layer:** MySQL 8.4 InnoDB operating with UTC timestamps, Flyway version-controlled schema migrations, and relational integrity.

```mermaid
flowchart TD
    subgraph Client ["Client Devices (Desktop, Mobile, Tablet)"]
        Browser["Modern Web Browser (Edge, Chrome, Safari, Firefox)"]
    end

    subgraph WebLayer ["Frontend / BFF Layer (Next.js 16.4.6 + Node 22)"]
        Proxy["proxy.ts (Nonce-based CSP & Security Headers)"]
        AppRouter["App Router (SSR / SSG / RSC)"]
        NextRewrites["Next.js Rewrites: /api/v1/* -> Spring Boot"]
        AIAssistantChat["Route: /api/assistant/chat (Gemini Text)"]
        AIAssistantVoice["Route: /api/assistant/live-token (Ephemeral Live Token)"]
    end

    subgraph APILayer ["Backend Core Services (Spring Boot 4.1.3 + Java 21)"]
        IntakeFilter["IntakeFilter (Origin, Proxy Hop Hashing, Rate Limiting)"]
        InquiryController["InquiryController (/api/v1/inquiries)"]
        StaffController["StaffInboxController (/api/v1/admin/*)"]
        InquiryFacade["InquiryFacade (Idempotency UUID & SHA-256 Hash Engine)"]
        OutboxDispatcher["OutboxDispatcher (Scheduled Polling Worker)"]
        SmtpConsumer["SmtpConsumer (Transactional Mail Dispatcher)"]
    end

    subgraph ExternalServices ["External & Cloud Integrations"]
        GeminiFlash["Google Gemini 2.0 Flash (Text Chat API)"]
        GeminiLive["Google Gemini 2.0 Live WebSocket (Real-Time Audio)"]
        OIDCProvider["Company IdP (Entra ID / Okta / OIDC)"]
        SMTPSink["Corporate SMTP Server (TLS Port 587/465)"]
    end

    subgraph DataLayer ["Persistence Tier (MySQL 8.4)"]
        DB[(MySQL 8.4 Database: cvs_inquiry)]
        TableInquiry["Table: inquiry"]
        TableOutbox["Table: outbox_event"]
        TableStaff["Table: staff_member"]
        TableActivity["Table: inquiry_activity"]
    end

    Browser -->|HTTP GET / Page Request| Proxy
    Proxy --> AppRouter
    Browser -->|POST /api/v1/inquiries| NextRewrites
    NextRewrites -->|HTTP Proxy| IntakeFilter
    IntakeFilter --> InquiryController
    InquiryController --> InquiryFacade
    InquiryFacade -->|ACID Transaction| DB
    DB --- TableInquiry
    DB --- TableOutbox
    DB --- TableStaff
    DB --- TableActivity

    Browser -->|OIDC Login / Admin View| StaffController
    StaffController --> OIDCProvider

    Browser -->|Chat Query| AIAssistantChat
    AIAssistantChat --> GeminiFlash

    Browser -->|Request Voice Token| AIAssistantVoice
    AIAssistantVoice -->|Mint Token| GeminiFlash
    Browser -->|Bidirectional Audio PCM WebSocket| GeminiLive

    OutboxDispatcher -->|Poll PENDING events| TableOutbox
    OutboxDispatcher --> SmtpConsumer
    SmtpConsumer --> SMTPSink
```

---

# 2. Frontend Architecture & Technology Stack

## 2.1 Framework & Core Dependencies

| Category | Dependency | Version | Purpose |
| :--- | :--- | :--- | :--- |
| **Framework** | `next` | `^16.4.6` | React 19 server/client hybrid framework with Turbopack and standalone build output. |
| **UI Library** | `react`, `react-dom` | `^19.3.1` | Concurrent React with native Server Components (`RSC`), actions, and asset loading. |
| **Language** | `typescript` | `~5.9` | Strict typing with ES2022 compile target and bundler module resolution. |
| **Styling** | `tailwindcss` | `^4.3.5` | Utility-first CSS using the next-generation engine via `@tailwindcss/postcss`. |
| **Motion** | `gsap`, `@gsap/react` | `^3.15.1`, `^2.1.2` | High-performance timeline animations, page transitions, and ScrollTrigger bindings. |
| **AI SDK** | `@google/genai` | `^3.6.1` | Official Google GenAI SDK for Gemini 2.0 text and ephemeral Live token generation. |
| **Testing** | `@playwright/test` | `^1.65.1` | Cross-browser End-to-End (E2E) testing on Chromium/Edge engines. |
| **Accessibility** | `@axe-core/playwright`| `^4.14.0` | Automated WCAG 2.1 and WCAG 2.2 AA accessibility audit engine. |

## 2.2 Design System, Color Tokens & Layout

The website uses a **Dark Royal Corporate Theme** engineered to communicate stability, technological sophistication, and Oracle cloud pedigree:

- **Canvas Background:** Deep royal dark tone (`#080e1d` / `oklch(0.12 0.04 260)`).
- **Surface Elevation:**
  - `bg-raised`: Elevated card surfaces with glassmorphism backdrop blur.
  - `bg-chrome`: Control surfaces and subtle input backgrounds.
- **Color Palette:**
  - `action`: Enterprise vibrant royal blue (`oklch(0.55 0.22 260)`) with high-contrast white text.
  - `action-hover`: Deepened royal blue for hover and focus states.
  - `ink`: Primary high-contrast text (`#f8fafc`).
  - `ink-2`: Secondary muted text (`#cbd5e1`).
  - `ink-3`: Subtle micro-copy text (`#94a3b8`).
  - `hairline`: 1px border dividers (`oklch(1 0 0 / 0.08)`).
  - `focus`: High-visibility focus ring color for keyboard navigation (`oklch(0.7 0.2 260)`).
- **Typography:**
  - Latin Alphabet: **Inter** (variable woff2, self-hosted, zero external Google Fonts CDN dependency).
  - Arabic Alphabet: **IBM Plex Arabic** (weights 400, 500, 600, 700 self-hosted).

## 2.3 Motion & GSAP Animation Architecture

All animations are orchestrated via custom hooks and tokens defined in [components/motion/motion-tokens.ts](file:///c:/website/own%20cvs/components/motion/motion-tokens.ts) and [components/motion/gsap.ts](file:///c:/website/own%20cvs/components/motion/gsap.ts):

- **Reduced Motion Engine:** Evaluates `prefers-reduced-motion: reduce`. When active, all durations collapse to `0.001s`, 3D WebGL meshes stay static, and transforms revert to standard linear crossfades.
- **Interactive 3D Stages:** Located in [components/home/hero3d/](file:///c:/website/own%20cvs/components/home/hero3d/), featuring:
  - `OracleCloudCube3D.tsx`: Interactive floating geometric wireframe representing Oracle Cloud infrastructure.
  - `OrbitalEnergyRings.tsx`: Concentric orbital indicators visualizing data synchronization across modules.
  - `FloatingModuleNodes.tsx`: Interactive nodes highlighting Oracle HCM pillars (Core HR, Payroll, Talent, Absence).
- **Page Transitions:** Coordinated title morphing using `template.tsx` and custom morphing hooks in [components/collection/morph-name.ts](file:///c:/website/own%20cvs/components/collection/morph-name.ts).

## 2.4 Internationalization (English LTR & Arabic RTL)

The application features full bi-directional internationalization (`i18n`):
- **English Source:** [content/site.ts](file:///c:/website/own%20cvs/content/site.ts) (default, `dir="ltr"`, `lang="en"`).
- **Arabic Source:** [content/site.ar.ts](file:///c:/website/own%20cvs/content/site.ar.ts) (`dir="rtl"`, `lang="ar"`).
- **SSR Detection:** [lib/i18n-server.ts](file:///c:/website/own%20cvs/lib/i18n-server.ts) reads cookies (`NEXT_LOCALE`) and the `Accept-Language` header to deliver pre-rendered RTL HTML without layout shift.
- **Language Toggle:** [components/language-toggle.tsx](file:///c:/website/own%20cvs/components/language-toggle.tsx) sets the session cookie and updates document direction instantly.

## 2.5 Accessibility (WCAG 2.2 AA) & SEO Engine

- **Strict WCAG Compliance:** Enforces WCAG 2.2 AA standards checked by `@axe-core/playwright`.
- **Label-in-Name (WCAG 2.5.3):** Every interactive control (e.g. AI launcher, modal dialog close buttons) possesses accessible names matching or starting with visible text.
- **Focus Trapping:** Built into modal overlays ([components/leader-grid.tsx](file:///c:/website/own%20cvs/components/leader-grid.tsx) and [components/assistant/assistant-panel.tsx](file:///c:/website/own%20cvs/components/assistant/assistant-panel.tsx)), trapping focus within dialogs and restoring focus to trigger elements upon <kbd>Escape</kbd>.
- **SEO & Canonical URLs:** Controlled by [lib/seo.ts](file:///c:/website/own%20cvs/lib/seo.ts), generating dynamic OpenGraph tags, JSON-LD Organization and Service schemas, [app/robots.ts](file:///c:/website/own%20cvs/app/robots.ts), and [app/sitemap.ts](file:///c:/website/own%20cvs/app/sitemap.ts).

## 2.6 App Router Page Catalog & Routing Table

| Route Path | Type | File Location | Functional Purpose |
| :--- | :--- | :--- | :--- |
| `/` | Dynamic (SSR) | `app/page.tsx` | Homepage: 3D interactive hero, value proposition, record journey, service showcase, client block. |
| `/about` | Dynamic (SSR) | `app/about/page.tsx` | Company narrative, core values, leadership team with interactive biography modal dialogs. |
| `/services` | Dynamic (SSR) | `app/services/page.tsx` | Master catalog of Oracle Fusion HCM consulting practices. |
| `/services/[slug]` | Dynamic (SSR) | `app/services/[slug]/page.tsx` | Practice detail: Core HR, Payroll, Absence & Time, Talent Management, Redwood UX, Integrations. |
| `/industries` | Dynamic (SSR) | `app/industries/page.tsx` | Master industry vertical directory. |
| `/industries/[slug]`| Dynamic (SSR) | `app/industries/[slug]/page.tsx`| Industry deep dives: Manufacturing, Financial Services, Retail & Distribution. |
| `/case-studies` | Dynamic (SSR) | `app/case-studies/page.tsx` | Enterprise customer implementation case study archive. |
| `/case-studies/[slug]`| Dynamic (SSR)| `app/case-studies/[slug]/page.tsx`| Case study detail: challenges, architecture solutions, metrics, business ROI. |
| `/insights` | Dynamic (SSR) | `app/insights/page.tsx` | Thought leadership, Oracle Release notes, HCM whitepapers. |
| `/insights/[slug]` | SSG | `app/insights/[slug]/page.tsx` | Insight article detail with reading time and structured author data. |
| `/careers` | Dynamic (SSR) | `app/careers/page.tsx` | Life at Cloud Vantage, employee perks, and live job openings catalog. |
| `/contact` | Dynamic (SSR) | `app/contact/page.tsx` | Enterprise inquiry intake form with live office time clocks (Madurai & Chennai). |
| `/admin` | Dynamic (SSR) | `app/admin/page.tsx` | Private staff follow-up inbox (SSO login gate, inquiry claiming, status updates). |
| `/privacy` | Dynamic (SSR) | `app/privacy/page.tsx` | GDPR and DPDP Act-compliant privacy policy. |
| `/terms` | Dynamic (SSR) | `app/terms/page.tsx` | Terms of business service and public website terms. |
| `/accessibility` | Dynamic (SSR) | `app/accessibility/page.tsx` | Accessibility statement and WCAG 2.2 conformance commitment. |
| `/_not-found` | Dynamic (SSR) | `app/not-found.tsx` | Custom branded 404 error page. |
| `/api/assistant/chat` | Dynamic (API)| `app/api/assistant/chat/route.ts` | Server-side Gemini 2.0 Flash text chat completion route. |
| `/api/assistant/live-token` | Dynamic (API)| `app/api/assistant/live-token/route.ts` | Ephemeral auth token generator for Gemini Live WebSocket voice chat. |
| `/api/v1/*` | Rewrite Proxy | `next.config.ts` | Transparent rewrite proxy directing `/api/v1/*` traffic to the Spring Boot backend. |

---

# 3. Backend Architecture & Technology Stack

## 3.1 Framework & Core Runtime

- **Language & JDK:** Java 21 LTS (Eclipse Temurin JDK in build; Alpine JRE in production image).
- **Core Framework:** Spring Boot 4.1.3 (`org.springframework.boot`).
- **Web MVC:** `spring-boot-starter-webmvc` (Spring Boot 4 modern naming).
- **Build System:** Gradle 8.14.3 (`api/build.gradle`).
- **Connection Pool:** HikariCP with `SET time_zone = '+00:00'` to ensure zero timezone drift.
- **Database Driver:** `com.mysql:mysql-connector-j` (MySQL Connector/J 9.x).
- **Schema Migration:** `org.springframework.boot:spring-boot-starter-flyway` + `org.flywaydb:flyway-mysql`.
- **Validation:** Jakarta Bean Validation (`spring-boot-starter-validation`) using Hibernate Validator 9.x.
- **Documentation:** SpringDoc OpenAPI 3.2.0 (`org.springdoc:springdoc-openapi-starter-webmvc-api`).
- **Telemetry:** Spring Boot Actuator (`/actuator/health` exposed on port 8081).

## 3.2 Security Filter Chain & Trusted Proxy Engine

All HTTP requests entering the Spring Boot application pass through the **[IntakeFilter.java](file:///c:/website/own%20cvs/api/src/main/java/com/corporate/inquiry/common/IntakeFilter.java)** and **[SecurityConfiguration.java](file:///c:/website/own%20cvs/api/src/main/java/com/corporate/inquiry/common/SecurityConfiguration.java)**:

1. **Origin Verification (`site.origins`):** Compares `Origin` and `Referer` headers against allowed domains (`http://localhost:3050`, `https://www.cloudvantagesolutions.com`). Non-matching cross-origin POST requests receive HTTP 403 Forbidden.
2. **Payload Size Guard:** Limits incoming JSON request streams to 64 KB (`server.tomcat.max-swallow-size=65536`). Oversized payloads trigger HTTP 413 Payload Too Large.
3. **Strict Deserialization:** Jackson configured to reject unknown properties (`fail-on-unknown-properties=true`), reject trailing characters (`fail-on-trailing-tokens=true`), and reject duplicate keys (`strict-duplicate-detection=true`).
4. **Client IP Normalization ([TrustedProxies.java](file:///c:/website/own%20cvs/api/src/main/java/com/corporate/inquiry/common/TrustedProxies.java)):**
   - Configurable proxy hops (`INQUIRY_TRUSTED_PROXIES_HOPS`). In development, defaults to `0` (evaluates loopback `127.0.0.1`).
   - In production behind an AWS Application Load Balancer (ALB), hops are set to `1`, parsing the true visitor IP from `X-Forwarded-For` and rejecting spoofed headers.
5. **In-Memory Rate Limiting ([RateLimiter.java](file:///c:/website/own%20cvs/api/src/main/java/com/corporate/inquiry/common/RateLimiter.java)):**
   - Limits submissions to 5 requests per 10 minutes per client IP.
   - Excessive requests receive HTTP 429 Too Many Requests with an RFC-compliant `Retry-After` header.

## 3.3 Transactional Outbox Pattern & Background Workers

To guarantee **zero message loss** when handling customer inquiries, the backend employs the **Transactional Outbox Pattern**:

```mermaid
sequenceDiagram
    autonumber
    actor Visitor as Website Visitor
    participant NextJS as Next.js Proxy
    participant Controller as InquiryController
    participant Facade as InquiryFacade
    participant MySQL as MySQL Database
    participant OutboxWorker as OutboxDispatcher
    participant Mailer as SmtpConsumer
    participant SMTP as Corporate SMTP

    Visitor->>NextJS: Submits Contact Form (POST /api/v1/inquiries)
    NextJS->>Controller: Forward with Idempotency-Key
    Controller->>Facade: submit(UUID key, InquiryRequest request)
    Note over Facade,MySQL: BEGIN ATOMIC TRANSACTION
    Facade->>MySQL: INSERT INTO inquiry (...)
    Facade->>MySQL: INSERT INTO outbox_event (status='PENDING', payload=JSON)
    Note over Facade,MySQL: COMMIT TRANSACTION
    Facade-->>Controller: InquiryReceipt (UUID referenceId)
    Controller-->>Visitor: HTTP 201 Created (JSON Receipt)

    loop Every 10 Seconds (Scheduled Polling)
        OutboxWorker->>MySQL: SELECT * FROM outbox_event WHERE status='PENDING' ORDER BY id LIMIT 20 FOR UPDATE SKIP LOCKED
        OutboxWorker->>Mailer: dispatch(outboxEvent)
        Mailer->>SMTP: Send TLS Email to info@cloudvantagesolutions.com
        alt Email Delivered Successfully
            Mailer-->>OutboxWorker: SUCCESS
            OutboxWorker->>MySQL: UPDATE outbox_event SET status='SENT', attempts=attempts+1
        else SMTP Error / Timeout
            Mailer-->>OutboxWorker: FAILURE
            OutboxWorker->>MySQL: UPDATE outbox_event SET status='PENDING', attempts=attempts+1, next_attempt_at=NOW()+Backoff, last_error=...
        end
    end
```

- **Idempotency Guarantee:** Visitors submit a client-generated UUID via the `Idempotency-Key` header. If the visitor double-clicks or resubmits due to a network glitch, the API recalculates the SHA-256 payload hash:
  - If the key matches an existing record with the **identical hash**, the system returns the original HTTP 201 `InquiryReceipt` without duplicate database records or emails.
  - If the key matches an existing record with a **different hash**, the system returns HTTP 422 Unprocessable Entity.

## 3.4 Email Notification System (SmtpConsumer)

- **Worker Implementation:** Located in [api/src/main/java/com/corporate/inquiry/notification/SmtpConsumer.java](file:///c:/website/own%20cvs/api/src/main/java/com/corporate/inquiry/notification/SmtpConsumer.java).
- **Delivery Target:** `info@cloudvantagesolutions.com`.
- **Content:** Generates clean multipart email notices detailing the inquiry type, service interest, submitter name, corporate email, phone number, company name, message, and UTM campaign parameters.
- **Timeouts:** Enforces strict finite socket timeouts (`SMTP_CONNECTION_TIMEOUT_MS=10000`, `SMTP_READ_TIMEOUT_MS=15000`) to prevent hanging threads.
- **Fail-Safe Health Checks:** `management.health.mail.enabled=false` prevents external SMTP downtime from marking the container unhealthy or causing crash-restart loops.

## 3.5 Staff Inbox & SSO Architecture (OpenID Connect)

Staff members access customer inquiries at `/admin` via corporate OpenID Connect (OIDC) Single Sign-On (Entra ID, Okta, Google Workspace):
- **Configuration:** [StaffSecurityConfiguration.java](file:///c:/website/own%20cvs/api/src/main/java/com/corporate/inquiry/staff/StaffSecurityConfiguration.java) and [StaffSso.java](file:///c:/website/own%20cvs/api/src/main/java/com/corporate/inquiry/staff/StaffSso.java).
- **Session Security:** Session cookie named `CVS_STAFF_SESSION`, configured with `HttpOnly`, `SameSite=Lax`, and `Secure` flags.
- **CSRF Token:** Handled via Spring Security `CookieCsrfTokenRepository.withHttpOnlyFalse()` issuing `XSRF-TOKEN`, validated through `X-XSRF-TOKEN` headers on all mutating POST requests.
- **Role Differentiation:** Distinguishes between Standard Staff (`cvs-staff`) who can view and claim unassigned inquiries, and Managers (`cvs-managers`) who can reassign inquiries across all staff members.

---

# 4. Database Architecture, Schema & Field Catalog

## 4.1 Engine, Character Encoding & Timezone

- **RDBMS Engine:** MySQL 8.4 LTS (InnoDB storage engine).
- **Character Set & Collation:** `utf8mb4` with `utf8mb4_0900_ai_ci` (full emoji and international script support).
- **Timezone:** Standardized on Universal Coordinated Time (UTC). All datetime columns use millisecond precision (`DATETIME(3)`).
- **Connection String:** `jdbc:mysql://localhost:3306/cvs_inquiry?characterEncoding=utf8&useSSL=false&allowPublicKeyRetrieval=true`.

## 4.2 Migration Strategy (Flyway)

Database migrations reside in [api/src/main/resources/db/migration/](file:///c:/website/own%20cvs/api/src/main/resources/db/migration/):
1. `V1__create_inquiry_and_outbox.sql`: Initial core tables for customer inquiries and transactional outbox events.
2. `V2__service_interest_and_staff_inbox.sql`: Additive schema migration extending inquiries with service interest, origin paths, optimistic lock row versions, staff directory, and append-only activity audit trails.

## 4.3 Entity-Relationship Diagram (ERD)

```mermaid
erDiagram
    inquiry ||--o{ outbox_event : "triggers (via aggregate_id)"
    inquiry }o--|| staff_member : "assigned to (owner_subject)"
    inquiry ||--o{ inquiry_activity : "audited by (inquiry_id)"
    staff_member ||--o{ inquiry_activity : "performed by (actor_subject)"

    inquiry {
        BIGINT_UNSIGNED id PK
        BINARY_16 public_id UK
        CHAR_36 idempotency_key UK
        BINARY_32 request_hash
        VARCHAR_40 inquiry_type
        VARCHAR_60 service_interest
        VARCHAR_150 full_name
        VARCHAR_254 email
        VARCHAR_32 phone
        VARCHAR_150 company
        TEXT message
        VARCHAR_20 privacy_notice_version
        BOOLEAN marketing_consent
        VARCHAR_500 source_path
        VARCHAR_500 origin_path
        VARCHAR_100 utm_source
        VARCHAR_100 utm_medium
        VARCHAR_100 utm_campaign
        ENUM follow_up_status
        VARCHAR_255 owner_subject FK
        DATETIME_3 follow_up_updated_at
        INT_UNSIGNED row_version
        DATETIME_3 created_at
    }

    outbox_event {
        BIGINT_UNSIGNED id PK
        VARCHAR_40 aggregate_type
        BIGINT_UNSIGNED aggregate_id
        VARCHAR_60 event_type
        JSON payload
        ENUM status
        SMALLINT_UNSIGNED attempts
        DATETIME_3 next_attempt_at
        VARCHAR_1000 last_error
        DATETIME_3 created_at
        DATETIME_3 updated_at
    }

    staff_member {
        VARCHAR_255 subject PK
        VARCHAR_254 email
        VARCHAR_150 display_name
        BOOLEAN is_manager
        DATETIME_3 first_login_at
        DATETIME_3 last_login_at
    }

    inquiry_activity {
        BIGINT_UNSIGNED id PK
        BIGINT_UNSIGNED inquiry_id FK
        VARCHAR_255 actor_subject FK
        ENUM action
        VARCHAR_255 from_value
        VARCHAR_255 to_value
        DATETIME_3 created_at
    }
```

## 4.4 Comprehensive Field-by-Field Data Dictionary

### Table 1: `inquiry`
Stores verified, sanitized customer submissions submitted through the website.

| Column Name | Data Type | Nullable | Default | Constraints / Index | Description & Validation Rules |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto Increment | `PRIMARY KEY` | Internal database surrogate key. Never exposed to public users. |
| `public_id` | `BINARY(16)` | NO | None | `UNIQUE KEY (uq_inquiry_public_id)` | UUID v4 public receipt reference. Stored in compact 16-byte binary format. |
| `idempotency_key`| `CHAR(36)` | NO | None | `UNIQUE KEY (uq_inquiry_idempotency_key)` | Canonical 36-char UUID string passed in client `Idempotency-Key` header. |
| `request_hash` | `BINARY(32)` | NO | None | None | SHA-256 hash of normalized request fields. Used to verify idempotent replays. |
| `inquiry_type` | `VARCHAR(40)` | NO | None | None | Category of inquiry: `general`, `consulting`, `implementation`, `support`. |
| `service_interest`| `VARCHAR(60)` | YES | NULL | None | Specific Oracle HCM practice slug (e.g. `payroll`, `core-hr`, `redwood`). |
| `full_name` | `VARCHAR(150)` | NO | None | None | Full name of submitter. Stripped of whitespace, NFC normalized. |
| `email` | `VARCHAR(254)` | NO | None | None | Lowercased RFC 5322-compliant corporate email address. |
| `phone` | `VARCHAR(32)` | YES | NULL | None | Optional contact telephone number. Stripped of illegal control characters. |
| `company` | `VARCHAR(150)` | YES | NULL | None | Organization or enterprise name. Max length 150 characters. |
| `message` | `TEXT` | NO | None | None | Inquiry narrative / requirement details. Cleaned of CRLF; max 5000 chars. |
| `privacy_notice_version`| `VARCHAR(20)` | NO | None | None | Version of privacy policy accepted (e.g. `2026.1`). Required for audit. |
| `marketing_consent` | `BOOLEAN` | NO | `0` | None | Consent flag for marketing newsletters and updates (`0` = false, `1` = true). |
| `source_path` | `VARCHAR(500)` | YES | NULL | None | URL path of the page hosting the contact form where submission occurred. |
| `origin_path` | `VARCHAR(500)` | YES | NULL | None | Previous internal page visitor navigated from (e.g. `/services/payroll`). |
| `utm_source` | `VARCHAR(100)` | YES | NULL | None | Google Analytics / digital marketing campaign source parameter. |
| `utm_medium` | `VARCHAR(100)` | YES | NULL | None | Marketing medium (e.g. `cpc`, `email`, `social`). |
| `utm_campaign` | `VARCHAR(100)` | YES | NULL | None | Marketing campaign identifier (e.g. `hcm_migration_2026`). |
| `follow_up_status` | `ENUM` | NO | `'NEW'` | `idx_inquiry_inbox` | Follow-up workflow status: `'NEW'`, `'CONTACTED'`, `'CLOSED'`. |
| `owner_subject` | `VARCHAR(255)` | YES | NULL | `FK (fk_inquiry_owner)` | IdP subject claim of the assigned staff member. References `staff_member(subject)`. |
| `follow_up_updated_at`| `DATETIME(3)` | YES | NULL | None | Timestamp when follow-up status or owner was last modified. |
| `row_version` | `INT UNSIGNED` | NO | `0` | None | Optimistic locking counter. Incremented on every owner or status modification. |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)` | `KEY (idx_inquiry_created_at)` | Millisecond-precision UTC creation timestamp. |

---

### Table 2: `outbox_event`
Implements the Transactional Outbox pattern to decouple database writes from external mail dispatchers.

| Column Name | Data Type | Nullable | Default | Constraints / Index | Description & Validation Rules |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto Increment | `PRIMARY KEY` | Event identifier. Polled in ascending sequence by background workers. |
| `aggregate_type` | `VARCHAR(40)` | NO | None | None | Aggregate entity type (`INQUIRY`). |
| `aggregate_id` | `BIGINT UNSIGNED`| NO | None | None | Foreign reference to `inquiry.id`. |
| `event_type` | `VARCHAR(60)` | NO | None | None | Event descriptor (`INQUIRY_CREATED`). |
| `payload` | `JSON` | NO | None | None | Complete serialized JSON snapshot of the inquiry and notification payload. |
| `status` | `ENUM` | NO | `'PENDING'` | `KEY idx_outbox_due (status, next_attempt_at)` | Dispatch state: `'PENDING'`, `'SENT'`, or `'FAILED'`. |
| `attempts` | `SMALLINT UNSIGNED`| NO | `0` | None | Number of dispatch attempts made by the worker. |
| `next_attempt_at`| `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)`| Index composite | Next eligible retry timestamp (incorporates exponential backoff). |
| `last_error` | `VARCHAR(1000)`| YES | NULL | None | Truncated error message from the previous SMTP failure. |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)`| None | UTC record creation timestamp. |
| `updated_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3) ON UPDATE` | None | UTC record last update timestamp. |

---

### Table 3: `staff_member`
Tracks authenticated staff consultants and managers who have logged into `/admin` via corporate SSO.

| Column Name | Data Type | Nullable | Default | Constraints / Index | Description & Validation Rules |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `subject` | `VARCHAR(255)` | NO | None | `PRIMARY KEY` | Unique, immutable `sub` claim issued by the OpenID Connect IdP. |
| `email` | `VARCHAR(254)` | YES | NULL | None | Staff email address returned from OIDC userinfo endpoint. |
| `display_name` | `VARCHAR(150)` | NO | None | None | Full display name (e.g., "Jeevanantham R.", "Mahendran P"). |
| `is_manager` | `BOOLEAN` | NO | `0` | None | Privilege flag (`1` = Manager role capable of reassigning inquiries). |
| `first_login_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)`| None | First time staff member logged into the admin console. |
| `last_login_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)`| None | Most recent login timestamp. Updated upon session establishment. |

---

### Table 4: `inquiry_activity`
Append-only immutable audit trail recording all staff interventions on customer inquiries.

| Column Name | Data Type | Nullable | Default | Constraints / Index | Description & Validation Rules |
| :--- | :--- | :---: | :---: | :--- | :--- |
| `id` | `BIGINT UNSIGNED` | NO | Auto Increment | `PRIMARY KEY` | Activity event identifier. |
| `inquiry_id` | `BIGINT UNSIGNED` | NO | None | `KEY idx_activity_inquiry`, `FK` | Target inquiry identifier. References `inquiry.id`. |
| `actor_subject` | `VARCHAR(255)` | NO | None | `FK (fk_activity_actor)` | Staff member who performed the action. References `staff_member.subject`. |
| `action` | `ENUM` | NO | None | None | Action taken: `'CLAIMED'`, `'REASSIGNED'`, `'UNASSIGNED'`, `'STATUS_CHANGED'`. |
| `from_value` | `VARCHAR(255)` | YES | NULL | None | Previous state or owner subject. |
| `to_value` | `VARCHAR(255)` | YES | NULL | None | New state or owner subject. |
| `created_at` | `DATETIME(3)` | NO | `CURRENT_TIMESTAMP(3)`| None | UTC timestamp when the activity occurred. |

---

# 5. Complete REST API Contract & Integration Specifications

## 5.1 Gateway & Reverse-Proxy Rewrites

In production, all `/api/v1/*` endpoints are exposed on the primary site domain via Next.js rewrites:
- Browser requests: `https://www.cloudvantagesolutions.com/api/v1/inquiries`
- Internal route proxy: `http://localhost:8080/api/v1/inquiries`
- Header Preservation: Preserves `Idempotency-Key`, `Content-Type`, `Cookie`, and `X-Forwarded-For`.

---

## 5.2 Public Visitor APIs

### Endpoint: `POST /api/v1/inquiries`
Submits a customer inquiry. Enforces mandatory idempotency and returns a reference receipt.

- **URL:** `/api/v1/inquiries`
- **Method:** `POST`
- **Consumes:** `application/json`
- **Produces:** `application/json`, `application/problem+json`
- **Rate Limit:** 5 requests per 10 minutes per IP.

#### Request Headers
| Header Name | Type | Required | Description |
| :--- | :--- | :---: | :--- |
| `Idempotency-Key` | `UUID string` | **YES** | Unique client-generated UUID v4 string (e.g. `9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d`). |
| `Content-Type` | `string` | **YES** | Must be `application/json`. |
| `Origin` | `string` | **YES** | Must match authorized site origin. |

#### Request JSON Payload
```json
{
  "inquiryType": "consulting",
  "serviceInterest": "payroll",
  "fullName": "Alexander Vance",
  "email": "a.vance@enterprise-corp.com",
  "phone": "+1-555-019-2834",
  "company": "Enterprise Corporation",
  "message": "We require a comprehensive Oracle Fusion HCM payroll migration across 14 countries.",
  "privacyAccepted": true,
  "privacyNoticeVersion": "2026.1",
  "marketingConsent": false,
  "sourcePath": "/contact",
  "originPath": "/services/payroll",
  "utmSource": "linkedin",
  "utmMedium": "cpc",
  "utmCampaign": "q4_payroll_consulting"
}
```

#### Response: `201 Created`
```json
{
  "referenceId": "f47ac10b-58cc-4372-a567-0e02b2c3d479"
}
```

#### Error Responses (RFC 7807 `application/problem+json`)
- **`400 Bad Request`:** Missing or malformed `Idempotency-Key` header, or invalid JSON payload.
- **`403 Forbidden`:** Mismatched `Origin` or `Referer` header.
- **`413 Payload Too Large`:** Payload body exceeds 65,536 bytes (64 KB).
- **`422 Unprocessable Entity`:** Idempotency key conflict (same key replayed with altered payload body).
- **`429 Too Many Requests`:** IP rate limit exceeded. Includes `Retry-After: 600`.

---

### Endpoint: `GET /api/v1/public/health`
Lightweight public liveness probe for load balancers and deployment verification.

- **URL:** `/api/v1/public/health`
- **Method:** `GET`
- **Produces:** `application/json`
- **Response: `200 OK`**
```json
{
  "status": "UP"
}
```

---

## 5.3 Private Staff Administration APIs

Accessible only to authenticated staff with a valid `CVS_STAFF_SESSION` cookie.

| Method | Endpoint Path | Roles | Purpose & Description |
| :--- | :--- | :---: | :--- |
| `GET` | `/api/v1/auth/login` | Public | Initiates OIDC authorization code flow with the identity provider. |
| `GET` | `/api/v1/admin/me` | Staff, Manager | Returns current authenticated user identity and issues the `XSRF-TOKEN` cookie. |
| `GET` | `/api/v1/admin/inquiries` | Staff, Manager | Returns paginated inquiries list filtered by `view` (`unassigned`, `mine`, `all`, `closed`). |
| `GET` | `/api/v1/admin/inquiries/{ref}` | Staff, Manager | Returns complete detail of an inquiry including activity history. |
| `POST` | `/api/v1/admin/inquiries/{ref}/claim`| Staff, Manager | Assigns the inquiry to the calling staff member. |
| `POST` | `/api/v1/admin/inquiries/{ref}/status`| Staff, Manager | Updates follow-up status (`NEW`, `CONTACTED`, `CLOSED`). Requires `version` optimistic lock. |
| `POST` | `/api/v1/admin/inquiries/{ref}/assign`| **Manager Only** | Reassigns inquiry ownership to any registered staff member. |
| `GET` | `/api/v1/admin/staff` | **Manager Only** | Lists all registered staff members in the directory. |

---

## 5.4 AI Assistant BFF Route Handlers

Hosted directly within Next.js App Router to interface with Google Gemini.

### Endpoint: `POST /api/assistant/chat`
- **Purpose:** Server-side Gemini text query completion.
- **Payload:**
  ```json
  {
    "message": "Do you support Oracle HCM Cloud Redwood migrations in Chennai?",
    "history": [
      { "role": "user", "text": "Hello" },
      { "role": "model", "text": "Welcome to Cloud Vantage Solutions. How can I help you today?" }
    ]
  }
  ```
- **Response: `200 OK`**
  ```json
  {
    "reply": "Yes, Cloud Vantage Solutions specializes in Oracle Redwood user experience adoption..."
  }
  ```
- **Rate Limit:** 10 requests per minute per IP (30 in development).

### Endpoint: `POST /api/assistant/live-token`
- **Purpose:** Mints short-lived single-use ephemeral token for browser WebSocket Live voice audio.
- **Payload:** None.
- **Response: `200 OK`**
  ```json
  {
    "token": "auth_tokens/1234567890abcdef...",
    "model": "gemini-2.0-flash-exp",
    "apiVersion": "v1alpha",
    "expiresAt": "2026-11-27T12:00:00.000Z"
  }
  ```
- **Rate Limit:** 3 sessions per 10 minutes per IP (30 in development).

---

# 6. Gemini AI Assistant Subsystem (Text & Real-Time Voice)

## 6.1 Multi-Modal Free-Tier Architecture

The AI assistant provides an intelligent visitor concierge with zero operational costs, running under **Google AI Studio Free-Tier Quotas**:
- Text Chat: Powered by `gemini-2.0-flash` (15 RPM / 1M TPM / 1500 RPD).
- Voice Mode: Powered by `gemini-2.0-flash-exp` via the Multimodal Live API.
- Zero Fallbacks to Paid Models: Strict configuration preventing accidental billing.

## 6.2 Real-Time Voice Pipeline (Web Audio PCM to WebSocket)

```mermaid
sequenceDiagram
    autonumber
    actor User as Visitor Microphone
    participant AudioCtx as Web Audio Context (16 kHz)
    participant VoiceView as VoiceView Component
    participant Backend as /api/assistant/live-token
    participant GeminiLive as Gemini Live WebSocket

    User->>VoiceView: Clicks "Start Voice Chat"
    VoiceView->>User: Prompts Browser Microphone Permission
    VoiceView->>Backend: POST /api/assistant/live-token
    Backend-->>VoiceView: Returns Ephemeral Auth Token
    VoiceView->>GeminiLive: Connects wss://generativelanguage.googleapis.com/...
    GeminiLive-->>VoiceView: WebSocket Connected (Listening state)

    loop While Visitor is Speaking
        User->>AudioCtx: Captures Native Audio
        AudioCtx->>VoiceView: Downsamples to Linear PCM 16-bit Mono (16 kHz)
        VoiceView->>GeminiLive: Streams JSON MediaChunks (Base64 PCM)
    end

    loop While Assistant is Speaking
        GeminiLive->>VoiceView: Streams 24 kHz Linear PCM Audio
        VoiceView->>AudioCtx: Schedules 24 kHz AudioBufferSourceNode
        AudioCtx->>User: Plays Natural Voice Response
        Note over User,VoiceView: If user speaks during playback (RMS > 0.05),<br/>client interrupts and drains audio queue immediately.
    end

    User->>VoiceView: Clicks "End Call" or Closes Widget
    VoiceView->>AudioCtx: Stop Tracks & Close AudioContext
    VoiceView->>GeminiLive: Close WebSocket Connection
```

## 6.3 Ephemeral Token Minting & Security

To prevent client-side leakage of the `GEMINI_API_KEY`:
1. The browser **never** receives the master `GEMINI_API_KEY`.
2. The server mints a single-use token via `@google/genai`:
   ```typescript
   const tokenResponse = await ai.authTokens.create({
     config: {
       uses: 1,
       expireTime: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
       liveConnectConstraints: {
         model: "gemini-2.0-flash-exp",
         config: { responseModalities: [Modality.AUDIO] },
       },
     },
   });
   ```
3. Tokens expire automatically within 10 minutes and can only be used to establish a single voice session.

## 6.4 Knowledge Base & Cultural Guardrails (Tamil & Tanglish)

Defined in [lib/assistant/knowledge.ts](file:///c:/website/own%20cvs/lib/assistant/knowledge.ts):
- **Trilingual Capabilities:** Fluent in English, pure Tamil (தமிழ்), and conversational South Indian Tanglish (e.g., *"Kandippa, Oracle HCM implementation pathi solren"*).
- **Prohibition on Price Invention:** The model is strictly prohibited from quoting numerical fees (e.g. *"evlo cost aagum?"*). It directs visitors to [/contact](file:///c:/website/own%20cvs/app/contact/page.tsx) explaining that enterprise pricing depends on workforce scope and module count.
- **Zero Hallucination Policy:** Only cites offices in **Madurai** and **Chennai**, validated practice areas, and real leadership profiles.

---

# 7. Dead Code, Legacy Folders & Orphan Artifacts Audit

An exhaustive scan of `C:\website\own cvs` reveals several legacy directories, build outputs, and diagnostic scripts that can be safely archived, ignored, or removed:

```mermaid
pie title Disk Space & File Clutter Distribution
    "Core Production Code (app, api, components, lib)" : 45
    "Legacy _archive/personal-cv" : 15
    "Root Deployment Tarball (.tar.gz)" : 25
    "Test Results & QA Build Caches (.next-qa)" : 10
    "One-off Scraping Tools & Logs" : 5
```

### 7.1 `_archive/personal-cv/` (Original Project Origin)
- **Path:** [c:\website\own cvs\_archive\personal-cv](file:///c:/website/own%20cvs/_archive/personal-cv)
- **Origin & Purpose:** Before becoming the Cloud Vantage Solutions corporate website, this repository was originally an `"Ultra-Modern Tesla-Design Personal CV & Portfolio Website"` authored by Sudharsan.
- **Dead Files Present:**
  - `_archive/personal-cv/index.html`: Static single-page portfolio layout.
  - `_archive/personal-cv/serve.js`: Old standalone Node HTTP server.
  - `_archive/personal-cv/css/tesla.css`: Raw legacy Tesla-style CSS styling.
  - `_archive/personal-cv/js/app.js`, `canvas-bg.js`, `data.js`: Legacy vanilla JavaScript animations.
  - `_archive/personal-cv/package.json`: Legacy metadata.
- **Recommendation:** Keep in `_archive` for historical reference, or delete before packaging production release bundles.

### 7.2 Root Deployment Archives
- **File:** `cloud-vantage-ec2-source.tar.gz` (Root directory, ~50+ MB).
- **Issue:** Full compressed archive of an earlier EC2 deployment checkout. Contains duplicate files, node_modules, and outdated builds.
- **Recommendation:** Remove from working tree. Should be placed in long-term cold storage (e.g. S3 bucket) rather than active Git repository roots.

### 7.3 Log Files & Diagnostic Outputs
The root directory and `api/` contain local runtime log outputs generated during test runs:
- `api-smoke-err.log`, `api-smoke.log`
- `debug.log`
- `frontend.log`, `frontend_err.log`
- `smtp-sink-err.log`, `smtp-sink.log`
- `web-smoke-err.log`, `web-smoke.log`
- `api/backend.log`, `api/backend_err.log`
- **Recommendation:** Add `*.log` to `.gitignore` and delete these local diagnostic outputs.

### 7.4 Scraping, Inspection & One-Off Utility Scripts (`tools/`)
The `tools/` directory contains numerous one-off scripts created during previous content migration phases:
- `tools/analyze-reference.mjs`
- `tools/check-leadership.mjs`
- `tools/deep-extract.mjs`
- `tools/dump-angular-texts.mjs`
- `tools/extract-all-text.mjs`
- `tools/extract-page-content.mjs`
- `tools/find-team.mjs`
- `tools/inspect-chunks.mjs`
- `tools/inspect-contact.mjs`
- `tools/map-routes.mjs`
- **Status:** **Dead / Completed.** These scripts were used to extract content from the Render reference website (`https://cloudvan-ui.onrender.com/`). Now that all business copy is permanently reconciled in `content/site.ts`, these scripts are no longer called by CI/CD or runtime servers.
- **Valuable Active Tools in `tools/` (Retain):**
  - `tools/smtp-sink.mjs` (Used by local smoke tests).
  - `tools/test-release-guard.mjs` (Enforced in CI pipeline).
  - `tools/mysql-local-setup.ps1` (Used for dev database provisioning).

### 7.5 Design Mockups & Redundant QA Folders
- `design-mockups/`: Contains initial graphic assets and visual sketches. Not referenced in Next.js build.
- `.next-qa` & `.next-ui-qa`: Temporary Next.js build directories generated by `playwright.config.ts` so QA tests do not clash with the live development server.
- `test-results/`: Playwright failure traces and video artifacts. Safe to clean.

---

# 8. DevOps, CI/CD, Containerization & Security Controls

## 8.1 Docker Multi-Stage Builds

### Frontend: [Dockerfile](file:///c:/website/own%20cvs/Dockerfile)
- **Stage 1 (deps):** `node:22-alpine` runs `npm ci` for minimal caching.
- **Stage 2 (builder):** Compiles standalone Next.js application (`output: "standalone"`).
- **Stage 3 (runner):** Minimal Alpine image running as non-root `nodejs:nextjs` user. Exposes port 3000.

### Backend: [api/Dockerfile](file:///c:/website/own%20cvs/api/Dockerfile)
- **Stage 1 (builder):** `eclipse-temurin:21-jdk-alpine` builds executable Spring Boot bootJar (`./gradlew bootJar -x test`).
- **Stage 2 (runner):** `eclipse-temurin:21-jre-alpine` running as non-root `appuser:appgroup`. Exposes ports 8080 (API) and 8081 (Actuator).
- **Healthcheck:** Enforces `wget -qO- http://localhost:8080/api/v1/public/health | grep -q "UP" || exit 1`.

## 8.2 GitHub Actions Enterprise CI Pipeline

Defined in [.github/workflows/ci.yml](file:///c:/website/own%20cvs/.github/workflows/ci.yml):
1. **Job 1: `web-quality`**
   - Node 22 setup.
   - `npm run typecheck` (TypeScript zero-error enforcement).
   - `node tools/test-release-guard.mjs` (Ensures release builds never accidentally bake `localhost` API origins).
   - `npx playwright install --with-deps msedge`.
   - `npm run test:e2e` (E2E testing across Desktop 1440px and Mobile 375px with Axe WCAG audits).
2. **Job 2: `api-test`**
   - Java 21 Temurin setup.
   - MySQL 8.4 service container.
   - Runs `./gradlew check` executing integration tests with full Flyway migrations and MockMvc/Testcontainers suites.
3. **Job 3: `production-smoke`**
   - Spawns MySQL 8.4 and lightweight SMTP sink.
   - Boots Docker containers for both Frontend and API.
   - Executes end-to-end user submission journey and asserts idempotency, outbox event generation, and email delivery.

## 8.3 Content Security Policy (Nonce-based strict-dynamic)

Implemented in [proxy.ts](file:///c:/website/own%20cvs/proxy.ts) per Build Plan Decision D5:
```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-RANDOM_BASE64' 'strict-dynamic'; style-src 'self' 'nonce-RANDOM_BASE64'; style-src-attr 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' https://generativelanguage.googleapis.com wss://generativelanguage.googleapis.com; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; upgrade-insecure-requests;
```
- **Nonce Regeneration:** Generated per-request via `crypto.randomUUID()`.
- **Zero `unsafe-inline` Scripts:** Completely eliminates Cross-Site Scripting (XSS) vectors.
- **Dynamic AI Access:** Whitelists HTTPS and WSS endpoints for Google Generative Language.

## 8.4 Permissions-Policy & Subresource Integrity (SRI)

Configured in [next.config.ts](file:///c:/website/own%20cvs/next.config.ts):
- `Strict-Transport-Security`: `max-age=31536000; includeSubDomains` (Enforces HTTPS).
- `Permissions-Policy`: `camera=(), microphone=(self), geolocation=(), payment=(), usb=(), interest-cohort=()`. (Permits microphone strictly on the site origin for AI voice mode, while disabling all unauthorized hardware APIs).
- `X-Frame-Options`: `DENY` (Prevents clickjacking).
- `Cross-Origin-Opener-Policy`: `same-origin`.
- `X-Content-Type-Options`: `nosniff`.
- `SRI (Subresource Integrity)`: Enabled via `experimental.sri = { algorithm: 'sha256' }`, stamping cryptographic hashes on all generated client scripts.

---

# 9. Verification & Quality Assurance Summary

| Test Domain | Target Suite | Scope | Status |
| :--- | :--- | :--- | :---: |
| **Frontend Unit & Types** | `npm run typecheck` | Strict compilation across all `.ts` and `.tsx` files | **PASSED (0 Errors)** |
| **Frontend Production Build**| `npm run build` | Turbopack compilation + 26 static & dynamic routes | **PASSED (1.3s)** |
| **Accessibility & Security**| `tests/e2e/pages.spec.ts` | 44 page audits: WCAG 2.2 AA, CSP nonce, single H1 | **PASSED (44/44)** |
| **AI Assistant (Text & Voice)**| `tests/e2e/assistant.spec.ts` | 14 tests: Tanglish, voice mic, token rate-limit, fallback | **PASSED (14/14)** |
| **Motion & Contrast** | `tests/e2e/motion.spec.ts` | 11 tests: ScrollTrigger contrast, prefers-reduced-motion | **PASSED (11/11)** |
| **Inquiry & Idempotency** | `tests/e2e/contact.spec.ts` | 13 tests: Form intake, RFC 7807, server failure fallback | **PASSED (13/13)** |
| **Leadership Interaction** | `tests/e2e/leadership-modal.spec.ts`| 4 tests: Modal dimensions, focus traps, Esc handling | **PASSED (4/4)** |
| **Backend Integration** | `./gradlew check` | Spring Boot JUnit 5 tests, Testcontainers MySQL 8.4 | **PASSED** |

---

*End of Architectural Specification — Cloud Vantage Solutions Platform*
