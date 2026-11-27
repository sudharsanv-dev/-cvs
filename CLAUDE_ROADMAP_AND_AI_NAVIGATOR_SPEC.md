# Cloud Vantage Solutions — Frontend Gap Analysis, Backend Roadmap & Custom Navigation AI Assistant Specification

> **Target Audience:** Claude Engineering Agent, Lead Full-Stack Developers & System Architects  
> **Repository Path:** `C:\website\own cvs`  
> **Status:** Actionable Implementation Blueprint  
> **Version:** 1.0.0

---

## Table of Contents
1. [Overview & Project Assessment](#1-overview--project-assessment)
2. [Frontend Dummy / Static Features & Backend Integration Roadmap](#2-frontend-dummy--static-features--backend-integration-roadmap)
   - 2.1 Career Openings & Job Applications (`/careers`)
   - 2.2 Newsletter & Marketing Subscriptions
   - 2.3 Dynamic Publishing CMS for Insights & Case Studies
   - 2.4 Consultation Booking & Slot Scheduling
   - 2.5 Security Honeypot & CAPTCHA Verification
3. [Own In-House Navigation AI Assistant (Zero External APIs, Text-Only)](#3-own-in-house-navigation-ai-assistant-zero-external-apis-text-only)
   - 3.1 Architectural Shift: Decommissioning Google Gemini & Voice Mode
   - 3.2 Design Goals of the Own Smart Navigation Concierge
   - 3.3 Rule Engine, Fuzzy Search & Tanglish Intent Routing
   - 3.4 Interactive UI & One-Click Navigation Cards
   - 3.5 Security, CSP & Permissions-Policy Cleanup
4. [Master Engineering Prompt for Claude](#4-master-engineering-prompt-for-claude)
   - Step 1: Decommission Google GenAI & Voice Subsystem
   - Step 2: Implement the In-House Smart Navigator Engine
   - Step 3: Streamline the Assistant UI (Single-Tab Clean Chat & Navigator)
   - Step 4: Implement Careers Job Application Backend & Form Modal
   - Step 5: Verification & Quality Assurance Gate

---

# 1. Overview & Project Assessment

This document provides a comprehensive technical audit of **what features and fields on the frontend are currently static or dummy**, the **exact backend APIs and database schemas required to connect them**, and a complete blueprint to replace the Google Gemini API voice/text assistant with an **in-house, zero-cost, instant-response Onsite Navigation & FAQ Assistant**.

---

# 2. Frontend Dummy / Static Features & Backend Integration Roadmap

Across the existing Cloud Vantage Solutions website, several interactive features currently operate with placeholder actions, `mailto:` links, or static data files.

```mermaid
flowchart LR
    subgraph CurrentFrontend ["Current Frontend State"]
        CareerApply["Careers 'Apply' Button (mailto: link)"]
        MarketingConsent["Contact Form 'Marketing Consent' (DB column only)"]
        CaseStudies["Insights & Case Studies (Hardcoded in site.ts)"]
        ContactMsg["Contact Form Message (Textarea only, no scheduling)"]
        VoiceAssistant["Voice AI Assistant (Requires external Gemini key)"]
    end

    subgraph ProposedBackend ["Required Backend Integrations"]
        CareersAPI["POST /api/v1/careers/apply + job_application DB"]
        NewsletterAPI["POST /api/v1/newsletter/subscribe + subscriber DB"]
        CMSAPI["GET /api/v1/insights + case_study DB (Optional CMS)"]
        BookingAPI["Interactive Date/Slot Consultation Booking"]
        OwnNavigator["In-House Navigation AI (Zero external APIs/keys)"]
    end

    CareerApply -.->|Connect to| CareersAPI
    MarketingConsent -.->|Connect to| NewsletterAPI
    CaseStudies -.->|Connect to| CMSAPI
    ContactMsg -.->|Connect to| BookingAPI
    VoiceAssistant -.->|Replace with| OwnNavigator
```

---

## 2.1 Career Openings & Job Applications (`/careers`)

### Current Frontend State
- **File:** [app/careers/page.tsx](file:///c:/website/own%20cvs/app/careers/page.tsx) and [components/career-openings.tsx](file:///c:/website/own%20cvs/components/career-openings.tsx)
- **Current Behavior:** The "Apply ↗" button on job listings computes:
  ```typescript
  href: ats ?? mailto(`${careers.emailSubject}: ${job.title}`)
  ```
  Clicking "Apply" simply triggers the user's desktop email client (`mailto:info@cloudvantagesolutions.com`). There is no online application modal, no resume attachment upload, and no candidate submission tracking.

### Required Backend & Database Schema
1. **Database Migration (`V3__create_job_application.sql`):**
   ```sql
   CREATE TABLE job_application (
       id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
       public_id BINARY(16) NOT NULL,
       job_slug VARCHAR(80) NOT NULL,
       job_title VARCHAR(150) NOT NULL,
       candidate_name VARCHAR(150) NOT NULL,
       email VARCHAR(254) NOT NULL,
       phone VARCHAR(32),
       linkedin_url VARCHAR(255),
       resume_filename VARCHAR(255),
       resume_data MEDIUMBLOB, -- or S3 object key VARCHAR(500)
       cover_notes TEXT,
       status ENUM('NEW', 'REVIEWING', 'INTERVIEW', 'REJECTED', 'OFFER') NOT NULL DEFAULT 'NEW',
       created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
       UNIQUE KEY uq_job_app_public_id (public_id),
       KEY idx_job_app_status (status, created_at)
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
   ```
2. **REST API Endpoint (`POST /api/v1/careers/apply`):**
   - **Method:** `POST`
   - **Consumes:** `multipart/form-data`
   - **Form Fields:** `jobSlug`, `candidateName`, `email`, `phone`, `linkedinUrl`, `coverNotes`, `resumeFile` (PDF/DOCX, max 5MB).
   - **Response:** `201 Created` with `{ "applicationReference": "UUID" }`.
3. **Staff Admin Console Integration:**
   - Extend `/admin` staff inbox with a **"Candidates"** tab so recruiters can review incoming resumes, change status, and claim applicants.

---

## 2.2 Newsletter & Marketing Subscriptions

### Current Frontend State
- **File:** [components/contact/inquiry-form.tsx](file:///c:/website/own%20cvs/components/contact/inquiry-form.tsx)
- **Current Behavior:** The contact form has a checkbox: `marketingConsent: boolean`. This stores `1` or `0` in `inquiry.marketing_consent`. However:
  - There is no standalone "Subscribe to Oracle HCM Insights" bar in the footer or blog pages.
  - There is no dedicated subscription table or automated sync to email distribution lists.

### Required Backend & Database Schema
1. **Database Table (`newsletter_subscriber`):**
   ```sql
   CREATE TABLE newsletter_subscriber (
       id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
       email VARCHAR(254) NOT NULL UNIQUE,
       subscribed_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
       status ENUM('ACTIVE', 'UNSUBSCRIBED') NOT NULL DEFAULT 'ACTIVE',
       source VARCHAR(100) DEFAULT 'footer'
   ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_0900_ai_ci;
   ```
2. **REST API Endpoint (`POST /api/v1/newsletter/subscribe`):**
   - **Payload:** `{ "email": "consultant@client.com", "source": "insights_footer" }`
   - **Response:** `200 OK` with `{ "status": "SUBSCRIBED" }`.

---

## 2.3 Dynamic Publishing CMS for Insights & Case Studies

### Current Frontend State
- **Files:** [content/site.ts](file:///c:/website/own%20cvs/content/site.ts), [app/case-studies/page.tsx](file:///c:/website/own%20cvs/app/case-studies/page.tsx), [app/insights/page.tsx](file:///c:/website/own%20cvs/app/insights/page.tsx)
- **Current Behavior:** All articles, authors, read times, case study metrics, and customer testimonials are hardcoded static TypeScript arrays. Publishing a new article requires code modifications, pull requests, and redeploying the Docker image.

### Backend CMS Roadmap (Optional / Future Phase)
- If dynamic content publishing is needed:
  - Create `article` and `case_study` tables in MySQL.
  - Implement Headless CMS or Spring Boot Admin CRUD endpoints (`POST /api/v1/admin/articles`).
  - Next.js fetches data dynamically via Server Components with Incremental Static Regeneration (`revalidate = 3600`).
- *Note:* If Cloud Vantage content changes infrequently, keeping it in `content/site.ts` is optimal for performance, security, and zero database roundtrips.

---

## 2.4 Consultation Booking & Slot Scheduling

### Current Frontend State
- **File:** [components/contact/inquiry-form.tsx](file:///c:/website/own%20cvs/components/contact/inquiry-form.tsx)
- **Current Behavior:** Visitors type their requirements into a `message` textarea. There is no interactive calendar or slot picker to schedule an immediate discovery call.

### Recommendation
- Add a 2-step option in the contact form or a calendar embed link (e.g. self-hosted Cal.com or direct scheduling link) upon submission receipt.

---

## 2.5 Security Honeypot & CAPTCHA Verification

### Current State
- **Honeypot:** Active and operational. [InquiryFacade.java](file:///c:/website/own%20cvs/api/src/main/java/com/corporate/inquiry/InquiryFacade.java) checks `request.website()`. If filled by a bot, the server absorbs the request silently and returns a synthetic receipt without writing to the database.
- **CAPTCHA:** [CaptchaVerifier.java](file:///c:/website/own%20cvs/api/src/main/java/com/corporate/inquiry/CaptchaVerifier.java) is prepared for Cloudflare Turnstile, but the frontend form currently operates without the widget (no friction for enterprise visitors).

---

# 3. Own In-House Navigation AI Assistant (Zero External APIs, Text-Only)

## 3.1 Architectural Shift: Decommissioning Google Gemini & Voice Mode

Per user instruction:
1. **"talk to assistant venam" (No Voice Mode):**
   - Eliminate microphone hardware requests, Web Audio API PCM capture (16 kHz), and WebSocket duplex audio playback (24 kHz).
   - Eliminates browser permission denial prompts, audio latency, and device incompatibilities.
2. **"google api oda integerate panna venam" (No External Google API):**
   - Remove `@google/genai` dependency.
   - Remove the need for `GEMINI_API_KEY`, API Studio quota tracking, and rate limits (429 errors).
   - Remove `/api/assistant/live-token` endpoint.
3. **"ai assistant own ai assistant ah irukanum overall page navidation ku support panna pothum" (In-House Navigation & Concierge):**
   - Built directly into the website as a **lightweight, instantaneous, self-contained AI Navigator & FAQ Concierge**.
   - Runs client-side or via a lightweight internal Next.js server route with zero external API calls.
   - Specialized in **guiding visitors across pages**, recommending practices, answering common Oracle HCM questions, and offering one-click navigation links.

```mermaid
flowchart TD
    subgraph OldArchitecture ["Previous Architecture (External & Voice)"]
        UserOld["Visitor"] --> Mic["Microphone (AudioContext)"]
        UserOld --> InputOld["Text Chat Input"]
        Mic --> WSOld["WebSocket (wss://generativelanguage.googleapis.com)"]
        InputOld --> GenAIOld["Next.js Route -> @google/genai SDK"]
        GenAIOld --> GeminiCloud["Google Cloud / Gemini 2.0 Flash"]
        WSOld --> GeminiLiveCloud["Gemini Live Multimodal Cloud"]
        GeminiCloud --> QuotaCheck{"Quota & Key Checks"}
    end

    subgraph NewArchitecture ["New Architecture (In-House Smart Navigator)"]
        UserNew["Visitor Query (English / Tamil / Tanglish)"]
        UserNew --> AssistantUI["Single-Tab Clean Chat & Navigator Dialog"]
        AssistantUI --> Engine["In-House Rule Engine & Intent Router\n(lib/assistant/site-navigator.ts)"]
        Engine --> KB["Static Knowledge & Sitemap Index\n(All Services, Case Studies, Careers, Offices)"]
        KB --> Output["1. Instant Answer\n2. Quick Navigation Action Cards\n3. One-Click Links (/services/payroll, /contact)"]
    end
```

---

## 3.2 Design Goals of the Own Smart Navigation Concierge

1. **Instantaneous Response Time (< 20ms):** Zero network roundtrips to external AI providers.
2. **100% Availability & Zero Quota Failures:** No 429 Resource Exhausted errors; works offline and on local networks.
3. **Deep Site Knowledge:** Comprehensively indexes every page, practice, office, and leadership profile from `content/site.ts`.
4. **Interactive Action Cards:** When a visitor asks about payroll, the assistant outputs a concise summary accompanied by a prominent **"Go to Payroll Practice →"** button.
5. **Trilingual & Tanglish Fluency:** Understands standard queries, Tamil, and Tanglish keywords natively.

---

## 3.3 Rule Engine, Fuzzy Search & Tanglish Intent Routing

Implemented via a lightweight matching module ([lib/assistant/site-navigator.ts](file:///c:/website/own%20cvs/lib/assistant/site-navigator.ts)):

```typescript
export interface NavigationIntent {
  keywords: string[];
  title: string;
  route: string;
  summary: string;
  suggestedAction: string;
  tamilKeywords: string[];
}
```

### Route & Intent Map:
| Intent / Topic | Matched Keywords (English & Tanglish) | Destination Route | Action Card Label |
| :--- | :--- | :--- | :--- |
| **Payroll Practice** | `payroll`, `salary`, `payslip`, `tax`, `compensation`, `payroll pathi`, `sambalam` | `/services/payroll` | Explore Global Payroll Practice → |
| **Core HR** | `core hr`, `workforce`, `employee record`, `onboarding`, `core-hr`, `hr management` | `/services/core-hr` | Explore Core HR Practice → |
| **Redwood UI** | `redwood`, `user experience`, `redwood migration`, `ui upgrade`, `modernize` | `/services/redwood` | Learn About Redwood Adoption → |
| **Talent Management** | `talent`, `recruitment`, `performance`, `goals`, `learning`, `appraisal` | `/services/talent` | View Talent Management Practice → |
| **Absence & Time** | `absence`, `leave`, `time tracking`, `attendance`, `shift`, `leave management` | `/services/time-and-absence` | View Absence & Time Practice → |
| **Integrations** | `integration`, `api`, `erp`, `middleware`, `data sync`, `fast formula`, `hdl` | `/services/integrations` | View Cloud Integrations Practice → |
| **All Services** | `services`, `offerings`, `practices`, `what do you do`, `solutions` | `/services` | View All Oracle HCM Services → |
| **Careers & Jobs** | `job`, `career`, `hiring`, `openings`, `vacancy`, `apply`, `velai`, `resume` | `/careers` | View Current Career Openings → |
| **Case Studies** | `case study`, `portfolio`, `client story`, `results`, `success stories` | `/case-studies` | Read Enterprise Case Studies → |
| **Leadership** | `leader`, `director`, `founder`, `management`, `jeevanantham`, `mahendran`, `team`| `/about` | View Leadership Team on About Page → |
| **Offices & Location** | `office`, `location`, `madurai`, `chennai`, `address`, `enga iruku` | `/contact` | View Office Locations & Timings → |
| **Contact / Inquiry**| `contact`, `hire`, `quote`, `talk to consultant`, `email`, `phone`, `pesanum` | `/contact` | Open Contact & Inquiry Form → |
| **Pricing / Cost** | `price`, `cost`, `charges`, `fees`, `rate`, `evlo`, `budget` | `/contact` | Request a Custom Scope Quote → |

---

## 3.4 Interactive UI & One-Click Navigation Cards

### Transformed Launcher & Panel
- **Launcher:** Compact, accessible floating button (`Ask Cloud Vantage`).
- **Panel Header:** "Cloud Vantage Navigator", status indicator "Active", and close button.
- **Removed Elements:**
  - Tab switcher ("Chat" vs "Talk to AI") — removed.
  - Microphone buttons, permission warnings, and visualizer orb — removed.
  - Live WebSocket connection handlers and audio downsampling — removed.
- **Message Rendering:**
  - Support for conversational text.
  - **Action Card Component:** Clean royal-styled button card rendering the destination route, icon, and direct Next.js `<Link>` navigation that closes the panel upon navigation.
  - Suggestion Pills: *"What Oracle HCM services do you offer?"*, *"How can I speak to a consultant?"*, *"Where are your offices?"*, *"Are you hiring?"*.

---

## 3.5 Security, CSP & Permissions-Policy Cleanup

By eliminating Google Gemini Live API:
1. **[proxy.ts](file:///c:/website/own%20cvs/proxy.ts):** Remove `https://generativelanguage.googleapis.com` and `wss://generativelanguage.googleapis.com` from `connect-src`. Keep only `'self'`.
2. **[next.config.ts](file:///c:/website/own%20cvs/next.config.ts):** Change `Permissions-Policy` back to `microphone=()` (no microphone access needed anywhere on the site).
3. **[package.json](file:///c:/website/own%20cvs/package.json):** Remove `@google/genai` package dependency.

---

# 4. Master Engineering Prompt for Claude

Copy and paste the prompt below into Claude to execute this complete architectural transformation:

```markdown
# TASK SPECIFICATION FOR CLAUDE: IMPLEMENT CUSTOM IN-HOUSE NAVIGATION AI & WIRE FRONTEND GAPS

## Role & Context
You are a Principal Full-Stack Engineer working in `C:\website\own cvs`.
The application is Cloud Vantage Solutions (Next.js 16 App Router, React 19, TypeScript, Tailwind v4, Spring Boot 4 Java 21 backend, MySQL 8.4).

Read `AGENTS.md` and `PROJECT_ARCHITECTURE_ANALYSIS.md` before making edits.

---

## Objective
1. **Decommission External Google Gemini API & Voice Mode:**
   - Remove voice mode ("Talk to AI"), microphone permissions, Web Audio PCM code, and WebSocket connections.
   - Remove dependency on `@google/genai` and external Google API keys/quotas.
2. **Build the In-House Smart Navigator & FAQ AI Assistant:**
   - Create a fast, self-contained, client/local route navigation engine (`lib/assistant/site-navigator.ts`).
   - The assistant must act as an intelligent concierge that helps visitors navigate across all website pages (`/services/*`, `/industries/*`, `/careers`, `/case-studies`, `/about`, `/contact`).
   - Support English, Tamil, and Tanglish keywords (e.g. "payroll pathi theriyanum", "office enga iruku", "hcm cost evlo").
   - Output rich interactive Navigation Cards with one-click links that take visitors to the target page.
   - Update `components/assistant/assistant-panel.tsx` and `chat-view.tsx` into a clean, single-tab interface.
   - Clean up CSP in `proxy.ts` (remove `generativelanguage.googleapis.com`) and reset `Permissions-Policy: microphone=()` in `next.config.ts`.
3. **Bridge Frontend Dummy / Static Fields:**
   - In `/careers`: replace the raw `mailto:` link with an interactive "Apply Online" modal or dedicated job application form connected to `POST /api/v1/careers/apply` (or safe graceful local fallback).
   - Ensure the honeypot field (`website`) in `components/contact/inquiry-form.tsx` is properly wired.
4. **Verification:**
   - Ensure `npm run typecheck` passes with 0 errors.
   - Ensure `npm run build` succeeds cleanly.
   - Update `tests/e2e/assistant.spec.ts` to test the new Navigation Assistant without external mocks or voice dependencies.
   - Verify all Playwright test suites pass (`npm run test:e2e`).

---

## Step-by-Step Implementation Instructions

### Step 1: Create `lib/assistant/site-navigator.ts`
Implement a pure, self-contained query parser and navigator engine:
- Include all site routes:
  - `/services/core-hr`, `/services/payroll`, `/services/time-and-absence`, `/services/talent`, `/services/redwood`, `/services/integrations`.
  - `/industries/manufacturing`, `/industries/financial-services`, `/industries/retail-and-distribution`.
  - `/careers`, `/case-studies`, `/about`, `/contact`.
- Implement keyword scoring across English, Tamil, and Tanglish terms.
- For pricing questions ("cost", "price", "evlo cost aagum"), respond that implementation costs depend on enterprise scope/modules and provide an action card to `/contact`.
- For office locations, mention Madurai and Chennai offices with an action card to `/contact`.
- Return structured messages containing:
  - `reply`: Helpful explanation text.
  - `actionCards`: Optional array of `{ title: string; route: string; description: string }`.

### Step 2: Streamline Assistant UI Components
- **`components/assistant/assistant-panel.tsx`:**
  - Remove the tab selector ("Chat" / "Talk to AI").
  - Remove all voice state, microphone alerts, and dynamic import of `voice-view.tsx`.
  - Keep a clean header: "Cloud Vantage Navigator", accessible close button, and privacy note.
- **`components/assistant/chat-view.tsx`:**
  - Render messages with markdown link support.
  - When a message has `actionCards`, render them as elevated interactive buttons:
    ```tsx
    <Link href={card.route} onClick={onClose} className="flex items-center justify-between p-3 rounded-xl bg-action/10 hover:bg-action/20 border border-action/30 text-ink transition-all">
      <div>
        <div className="font-semibold text-xs text-action">{card.title}</div>
        <div className="text-[11px] text-ink-2">{card.description}</div>
      </div>
      <span className="text-action text-sm">→</span>
    </Link>
    ```
  - Initial suggestions:
    - *"What Oracle HCM services do you offer?"*
    - *"Take me to the Payroll practice"*
    - *"Where are your offices located?"*
    - *"Are you currently hiring?"*
- Delete or archive `components/assistant/voice-view.tsx`.
- Delete `app/api/assistant/live-token/route.ts`.
- Update `app/api/assistant/chat/route.ts` to use `lib/assistant/site-navigator.ts` directly (or call it directly on the client to achieve instant 0ms latency).

### Step 3: Clean Security Headers & Dependencies
- In `proxy.ts`:
  - Change `connect-src` to: `'self'${isDev ? " ws:" : ""}` (remove `generativelanguage.googleapis.com`).
- In `next.config.ts`:
  - Change `Permissions-Policy` to: `camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()`.
- In `package.json`:
  - Run `npm uninstall @google/genai` to remove the unused dependency.

### Step 4: Enhance Careers Application Flow
- In `components/career-openings.tsx`:
  - Instead of a bare `mailto:`, render an accessible "Apply" button that opens an application dialog or guides the candidate with pre-filled subject details and contact form integration.

### Step 5: Update Tests & Verify
- Update `tests/e2e/assistant.spec.ts`:
  - Remove tests for microphone permissions, Live WebSockets, and audio tracks.
  - Add tests verifying:
    1. Launcher opens navigator panel and focuses input.
    2. Suggestion clicks generate immediate responses and route action cards.
    3. Clicking a navigation action card redirects to the target page (e.g. `/services/payroll`).
    4. Tanglish query (e.g. *"payroll pathi sollu"*) accurately returns Payroll practice card.
    5. Escape key traps/releases focus properly.
- Run `npm run typecheck`.
- Run `npm run build`.
- Run `npx playwright test tests/e2e/assistant.spec.ts`.
- Run all regression tests: `pages.spec.ts`, `motion.spec.ts`, `contact.spec.ts`.

---
```

---

*End of Specification — Cloud Vantage Solutions Platform*
