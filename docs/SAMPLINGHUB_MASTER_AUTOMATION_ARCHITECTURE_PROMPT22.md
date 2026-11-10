# SAMPLINGHUB — MASTER AUTOMATION ARCHITECTURE & REMEDIATION RECONCILIATION REPORT (PROMPT 22)

- **Target Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
- **Current Production Website:** https://www.samplinghub.world/
- **Base Inspected Commit:** `843dfb7b4a9504dab2d21e6a84032c5fc8d243e3` (`main`)
- **Audit Reference Document:** `DOC-20261109-WA0010_261109_220402.pdf` (15-Page Page-by-Page Technical & Factual Audit, Nov 9, 2026)
- **Report Date:** November 10, 2026
- **Status:** **READ-ONLY AUDIT COMPLETE — RECONCILIATION VERIFIED — MASTER AUTOMATION ARCHITECTURE DESIGNED**

---

## 1. Executive Summary & Purpose

This document provides a definitive, empirical reconciliation between the November 9, 2026 external audit (`DOC-20261109-WA0010_261109_220402.pdf`), the subsequent technical remediation workstreams (Prompts 19, 20, 21, and 21A), and the current operational state of the SamplingHub repository.

In strict adherence to instructions, this task is **READ-ONLY**. No source code, branch pointers, database tables, or live deployment settings have been altered.

### Core Reconciled Reality:
1. **The Three Remediation Branches are Isolated and Unmerged:**  
   The critical fixes created across Prompts 19, 20, 21, and 21A were developed on separate branches and have **not yet been merged into production `main` (`843dfb7`)**. Live production remains at commit `843dfb7`.
2. **Prompt 20 & 21/21A are Linearly Stacked; Prompt 19 is an Isolated Parallel Branch:**  
   `fix/samplinghub-security-containment` (`ceaa316`) branched from `main`. `fix/samplinghub-rfq-persistence` (`88006d3`) branched from `ceaa316`. However, `fix/samplinghub-content-accuracy-seo` (`87d3fd6`) branched independently from `main` (`843dfb7`). A direct merge between `87d3fd6` and `88006d3` results in 10 conflict markers across 3 shared files (`components/Contact.tsx`, `components/Footer.tsx`, and `components/LeadCaptureModal.tsx`).
3. **Third-Party Integration Code is Complete but Blocked on Owner Credentials:**  
   Genuine Supabase (database + private storage) and Resend (email alerts) adapters are written and pass 50 unit/integration tests in `scripts/test_rfq_backend_suite.js`. However, live deployment is strictly blocked until the owner provides live API keys in the Vercel dashboard. Production fail-closed logic (HTTP 503) is enforced to ensure no lead is silently dropped or falsely confirmed.
4. **Master Automation Architecture Designed:**  
   To safeguard the platform against future regression, unauthorized credential insertion, lead drop-offs, SEO degradation, and unverified marketing copy, a 6-pillar continuous monitoring automation architecture has been engineered using GitHub Actions, Vercel Cron, and Supabase.

---

## 2. Git Branch & Repository Lineage Reconciliation

### 2.1 Branch Topology & Commit Verification

Empirical verification executed via `git log`, `git branch -a -vv`, and `git merge-tree`:

```mermaid
gitGraph
   commit id: "09e6318" message: "Merge header contrast into main"
   commit id: "843dfb7" tag: "origin/main (PRODUCTION)" message: "Phase 4 release & screenshots"
   
   branch fix/samplinghub-content-accuracy-seo
   checkout fix/samplinghub-content-accuracy-seo
   commit id: "87d3fd6" tag: "Prompt 19" message: "Factual OEM claims & SEO prerender"
   
   checkout main
   branch fix/samplinghub-security-containment
   commit id: "2f33897" message: "P0 security containment report"
   commit id: "ceaa316" tag: "Prompt 20" message: "Remove staff link & auth bypass"
   
   branch fix/samplinghub-rfq-persistence
   commit id: "c824e3e" tag: "Prompt 21" message: "RFQ persistent backend & storage"
   commit id: "88006d3" tag: "Prompt 21A (HEAD)" message: "Fail-closed gates & Supabase/Resend"
```

### 2.2 Branch Comparison Matrix

| Branch Name | HEAD SHA | Base / Parent Commit | Ahead / Behind `main` | Changed Files vs `main` | Merge Status to `main` | Verified Operational State |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| **`main`** | `843dfb7` | Root | Up to date (`origin/main`) | 0 | **Live Production** | **Partially Remediated:** Serverless HMAC auth present; but contains legacy unverified claims, static USD prices, `/gallery` 404, and ephemeral `/tmp` RFQ storage. |
| **`fix/samplinghub-content-accuracy-seo`** | `87d3fd6` | `843dfb7` | Ahead 1, Behind 0 | 44 files | **NOT MERGED** | **Complete & Isolated:** Approved 2011 OEM business positioning enforced; all unverified claims purged; 18 prerendered static routes with canonicals; 121 automated tests pass. Zero backend changes. |
| **`fix/samplinghub-security-containment`** | `ceaa316` | `843dfb7` | Ahead 2, Behind 0 | 4 files (`AdminLogin.tsx`, `Footer.tsx`, 2 docs) | **NOT MERGED** | **Complete:** Removed staff portal link from footer; eliminated client-side auth bypass flag; Vite Gemini API key injection contained. |
| **`fix/samplinghub-rfq-persistence`** | `88006d3` | `ceaa316` (stacked) | Ahead 4, Behind 0 | 22 files | **NOT MERGED** | **Code Complete / Awaiting Credentials:** Implements genuine Supabase PostgREST, private binary media upload, Resend transactional notifications, and HTTP 503 fail-closed gates. 50/50 test assertions pass. |

### 2.3 Divergence, Duplication & Merge Conflict Analysis

A dry-run analysis using `git merge-tree $(git merge-base 87d3fd6 88006d3) 87d3fd6 88006d3` reveals:
- **Zero Conflicts in API Routes:** `fix/samplinghub-content-accuracy-seo` made zero modifications to `api/`.
- **Zero Conflicts in Core Content Pages:** 41 frontend pages and scripts in `87d3fd6` have no changes in `88006d3`.
- **Overlapping Files (10 Conflict Markers across 3 Files):**
  1. `components/Contact.tsx`: Prompt 19 updated copy, address, and SEO headers; Prompt 21A added fail-closed error messaging and live attachment handling.
  2. `components/Footer.tsx`: Prompt 19 updated copyright, links, and text; Prompt 20 removed the staff portal admin link.
  3. `components/LeadCaptureModal.tsx`: Prompt 19 updated catalog download wording; Prompt 21A updated form submission logic to enforce database persistence.
- **Merge Recommendation:** Do **NOT** attempt a blind `git merge`. Follow the Safe Integration Sequence in Section 9.

---

## 3. Reconciliation with the November 9 PDF Audit

The 15-page audit (`DOC-20261109-WA0010_261109_220402.pdf`) detailed findings across five core disciplines. Below is the line-by-line reconciliation against the actual current repository state.

### Area A: Administrator & Application Security

| Audit Finding | Status | Empirical Code Evidence & Line References | Notes / Resolution |
| :--- | :--- | :--- | :--- |
| **Hardcoded admin password (`mumbai2025`)** | **VERIFIED FIXED** | `components/AdminLogin.tsx` (Lines 18–35), `api/_lib/auth.ts` | Removed from all frontend code. Serverless auth uses scrypt hashing against server-side `ADMIN_PASSWORD_HASH`. |
| **Client-side auth bypass (`localStorage` flag)** | **VERIFIED FIXED** | `components/AdminLogin.tsx`, `App.tsx` (Lines 150–165) | `swatchcraft_admin_session` and `samplinghub_admin_session` flags purged. Admin dashboard strictly requires valid HMAC bearer token. |
| **Public "Staff Portal" link in footer** | **VERIFIED FIXED** | `components/Footer.tsx` (commit `ceaa316`) | Contained on `fix/samplinghub-security-containment`. Portal link removed from public footer; accessible only via direct `/admin` URL. |
| **Gemini API key exposed in Vite bundle** | **VERIFIED FIXED** | `vite.config.ts`, `components/BlogHub.tsx` | `define: { 'process.env.API_KEY' }` removed. Client-side SDK calls in `BlogHub.tsx` disabled. 0 API keys in `dist/`. |
| **Timing attack vulnerability on login** | **VERIFIED FIXED** | `api/_lib/auth.ts` (Lines 42–48) | Uses `crypto.timingSafeEqual` on computed scrypt hash buffers. |
| **IP-based brute force protection** | **VERIFIED FIXED** | `api/_lib/auth.ts` (Lines 12–28), `api/admin/login.ts` | Sliding window rate limiter enforces max 5 failed attempts per 15 minutes, returning HTTP 429 with `Retry-After`. |
| **HttpOnly session cookie support** | **VERIFIED FIXED** | `api/admin/login.ts` (Lines 38–48), `api/admin/logout.ts` | Issues `HttpOnly; Path=/; SameSite=Strict; Secure` cookie on successful login; clears cookie with `Max-Age=0` on logout. |
| **Wildcard CORS (`*`) vulnerability** | **VERIFIED FIXED** | `api/admin/*.ts`, `api/rfq/*.ts` | Strict CORS policy checks `request.headers.origin` against `samplinghub.world` and authorized development hosts. |

### Area B: Technical SEO & Website Routing

| Audit Finding | Status | Empirical Code Evidence & Line References | Notes / Resolution |
| :--- | :--- | :--- | :--- |
| **Single HTML shell for deep routes (No prerendering)** | **VERIFIED FIXED (on `87d3fd6`)** | `scripts/prerender_routes.js`, `utils/seoMetadata.ts` | Generates 18 static HTML files with per-route `<title>`, `<meta name="description">`, and Open Graph tags. |
| **Missing self-referencing canonical URLs** | **VERIFIED FIXED (on `87d3fd6`)** | `scripts/prerender_routes.js`, `public/sitemap.xml` | Each generated page injects `<link rel="canonical" href="https://www.samplinghub.world/..." />`. |
| **`/gallery` returns HTTP 404** | **VERIFIED FIXED (on `87d3fd6`)** | `vercel.json` (Lines 14–18) | Added 301 permanent redirect from `/gallery` to `/portfolio`. |
| **Incomplete `public/sitemap.xml`** | **VERIFIED FIXED (on `87d3fd6`)** | `public/sitemap.xml` | Expanded from 16 to 18 crawlable URLs, adding `/privacy` and `/terms`. Admin routes excluded. |
| **Admin pages lack `noindex` policy** | **VERIFIED FIXED (on `87d3fd6`)** | `utils/seoMetadata.ts` | `/admin` and 404 views explicitly render `<meta name="robots" content="noindex, nofollow" />`. |
| **Duplicate / Broken structured data** | **PARTIALLY FIXED** | `index.html` (Lines 110–260) | Structured data on `87d3fd6` updated to OEM model, but static pricing schema in `index.html` needs dynamic pricing alignment. |

### Area C: RFQ Backend, Persistence & Media

| Audit Finding | Status | Empirical Code Evidence & Line References | Notes / Resolution |
| :--- | :--- | :--- | :--- |
| **Ephemeral `/tmp` RFQ storage in production** | **VERIFIED FIXED (on `88006d3`)** | `api/_lib/store.ts` (Lines 110–145) | Ephemeral fallback disabled in production. Uses genuine PostgREST client to Supabase `public.rfqs`. |
| **False success / Fake reference IDs on failure** | **VERIFIED FIXED (on `88006d3`)** | `api/rfq/submit.ts` (Lines 60–92), `hooks/useRFQ.ts` | If database write fails or credentials missing, endpoint fails closed with HTTP 503 `PERSISTENCE_FAILED`. Client shows honest error. |
| **Video/Photo upload discards binary payload** | **VERIFIED FIXED (on `88006d3`)** | `api/rfq/upload.ts`, `api/admin/attachments.ts` | Multipart/Base64 binary payloads uploaded to Supabase private storage `rfq-attachments`. Retained in `public.rfq_attachments`. |
| **Public access to customer uploaded files** | **VERIFIED FIXED (on `88006d3`)** | `api/admin/attachments.ts` | Private bucket enforced. Files can only be downloaded by authenticated administrators via signed session tokens. |
| **Dangerous file upload vulnerability** | **VERIFIED FIXED (on `88006d3`)** | `api/rfq/upload.ts` (Lines 35–52) | Rejects `.exe`, `.svg`, `.sh`, `.php`, `.bat`, `.js`, `.py`. Limits file size to 25 MB max. |
| **Transactional email alert failure blocks RFQ** | **VERIFIED FIXED (on `88006d3`)** | `api/_lib/notifications.ts` (Lines 55–105) | Resend email dispatch decoupled from DB transaction. Email failures logged to `public.notification_logs` without aborting RFQ. |
| **Supabase & Resend Live Integration** | **BLOCKED BY CONFIGURATION** | Vercel Environment Variables | Code is 100% complete; waiting for owner to inject `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `RESEND_API_KEY`. |

### Area D: API Validation & Operational Security

| Audit Finding | Status | Empirical Code Evidence & Line References | Notes / Resolution |
| :--- | :--- | :--- | :--- |
| **Unbounded request payloads (DoS risk)** | **VERIFIED FIXED** | `api/rfq/submit.ts`, `api/rfq/upload.ts` | Strict JSON payload limit (1 MB for submit, 25 MB for upload). |
| **XSS injection in RFQ specifications** | **VERIFIED FIXED** | `scripts/test_rfq_backend_suite.js` (Test 20) | HTML and script tags stripped/escaped before database persistence. |
| **Insecure direct object reference (IDOR) on RFQ** | **VERIFIED FIXED** | `api/admin/rfqs.ts` | Mutations (status update, notes) require authenticated administrator HMAC session. |

### Area E: Business Content Accuracy & Claims

| Audit Finding | Status | Empirical Code Evidence & Line References | Notes / Resolution |
| :--- | :--- | :--- | :--- |
| **Unverified owned factory / machinery claims** | **VERIFIED FIXED (on `87d3fd6`)** | Sitewide (44 components) | Replaced with verbatim approved OEM statement: "SamplingHub (Digitex Studio) is an India-based OEM fabric sampling solutions provider..." |
| **Fictional customer testimonials** | **VERIFIED FIXED (on `87d3fd6`)** | `components/Testimonials.tsx` | Purged all placeholder names (`Urban Textiles LLC`, `Premium Sofa Group`). Replaced with anonymized segment case studies. |
| **Unverified delivery guarantees (15–20 days)** | **VERIFIED FIXED (on `87d3fd6`)** | `components/ExportMarketsPage.tsx`, `Hero.tsx` | Removed fixed-day delivery claims. Replaced with custom production scheduling upon quotation. |
| **Bracketed visual placeholders in UI** | **VERIFIED FIXED (on `87d3fd6`)** | `components/AboutPage.tsx`, `components/BlogCard.tsx` | Purged all `[European showroom display]`, `[Product Visual]` wireframe strings. |
| **Static USD base pricing unit mismatch** | **VERIFIED FIXED (on `87d3fd6`)** | `components/PricingPage.tsx`, `GlobalSettingsContext.tsx` | Fixed prices replaced with custom quotation guidance per client specifications. |

---

## 4. Master Automation Architecture (Six Core Modules)

To maintain platform security, search visibility, lead capture integrity, and content compliance, we propose six automated monitors.

```mermaid
flowchart TD
    subgraph Schedulers [Execution Triggers]
        GHA[GitHub Actions CI/CD]
        VCron[Vercel Cron Service]
        ExtUptime[External Synthetics / UptimeRobot]
    end

    subgraph Modules [SamplingHub Automation Modules]
        M1[Module 1: Security Guardian]
        M2[Module 2: SEO & Indexing Monitor]
        M3[Module 3: RFQ Operations Monitor]
        M4[Module 4: Website QA Monitor]
        M5[Module 5: Business Content Control]
        M6[Module 6: Performance & Analytics Monitor]
    end

    subgraph Hub [Central Automation Hub]
        SupabaseDB[(Supabase PostgreSQL: automation_logs)]
        AdminDash[Admin Operational Dashboard]
        AlertRouter[Alert Router: Resend & WhatsApp API]
    end

    Schedulers --> Modules
    Modules --> Hub
```

---

### Module 1: Security Guardian

- **Purpose:** Prevent secret exposure, brute-force admin intrusions, authorization bypasses, and unauthorized configuration drift.
- **Trigger / Frequency:** 
  - On Push / PR (GitHub Actions).
  - Continuous (every 15 minutes via Vercel Cron synthetic probe).
- **Execution Runtime:** Node.js 20 environment (GitHub Actions) + Edge API Route (`/api/cron/security-probe`).
- **Inputs & Targets:**
  - Git repository files (`dist/`, `.env*`, `vite.config.ts`, `api/`).
  - Live endpoints: `POST /api/admin/login`, `GET /api/admin/session`, `GET /api/admin/rfqs`.
- **Verification Checks:**
  1. **Secret & Key Leak Scan:** Regex scan across all built assets in `dist/` for Google API keys (`AIza...`), Supabase service keys, Resend keys, and JWT patterns.
  2. **Auth Bypass Probe:** Attempt accessing `GET /api/admin/rfqs` without credentials; verify HTTP 401 Unauthorized.
  3. **Timing-Safe Login Probe:** Attempt login with invalid credentials; verify constant-time response (>100ms) and HTTP 401.
  4. **Rate Limit Verification:** Execute 6 rapid invalid login attempts from probe IP; verify 6th attempt returns HTTP 429 with `Retry-After`.
  5. **Footer / UI Leak Check:** Verify absence of staff portal or login links on public homepage.
- **Outputs & Alerts:**
  - Write result to `public.automation_logs`.
  - P0 Alert (immediate email via Resend + WhatsApp webhook) if any secret is exposed in `dist/` or auth returns 200 without token.
- **Recovery / Safe Fallback:** Automatic build failure in CI/CD blocks deployment. If live probe fails, alert administrator immediately.
- **Implementation Effort:** 10 Engineering Hours.

---

### Module 2: SEO & Indexing Monitor

- **Purpose:** Ensure all 18 core routes remain crawlable, prerendered, canonicalized, indexed, and aligned with Google Search Console.
- **Trigger / Frequency:** Daily at 02:00 UTC (Vercel Cron) + Post-Deployment Hook.
- **Execution Runtime:** Serverless Node.js runner (`scripts/monitors/seo_monitor.js`).
- **Inputs & Targets:**
  - Production domain: `https://www.samplinghub.world/`.
  - `https://www.samplinghub.world/sitemap.xml` and `robots.txt`.
  - All 18 public route URLs.
- **Verification Checks:**
  1. **HTTP Status & Redirects:** Probe all 18 URLs; verify HTTP 200. Verify `/gallery` returns 301 redirect to `/portfolio`.
  2. **Prerendered HTML Inspection:** Verify initial raw response contains `<title>`, `<meta name="description">`, and `<h1>` without requiring JavaScript execution.
  3. **Canonical Self-Reference:** Verify `<link rel="canonical">` matches the exact request URL.
  4. **Robots & Sitemap Consistency:** Verify all 18 URLs are listed in `sitemap.xml` and none are blocked by `robots.txt`.
  5. **JSON-LD Schema Validation:** Verify Schema.org `Organization` and `Product` structures parse cleanly without errors.
- **Outputs & Alerts:**
  - Daily SEO health score in operational dashboard.
  - P1 Email Alert if any public route returns 404, lacks canonical tag, or drops prerendered content.
- **Recovery / Safe Fallback:** Static backup generation via `scripts/prerender_routes.js`.
- **Implementation Effort:** 8 Engineering Hours.

---

### Module 3: RFQ Operations Monitor

- **Purpose:** Guarantee zero silent lead loss, verify database connectivity, validate file upload pipeline, and detect email dispatch failures.
- **Trigger / Frequency:** Every 15 minutes (Synthetic Probe) + Real-time event listener on RFQ submission.
- **Execution Runtime:** Vercel Cron worker (`/api/cron/rfq-health`).
- **Inputs & Targets:**
  - Database table: `public.rfqs`, `public.rfq_attachments`, `public.notification_logs`.
  - Endpoints: `POST /api/rfq/submit`, `POST /api/rfq/upload`.
- **Verification Checks:**
  1. **Database Health Ping:** Execute lightweight `SELECT 1` or PostgREST count query against `public.rfqs`.
  2. **Synthetic Fail-Closed Probe:** Check that unauthenticated or invalid submissions are safely rejected.
  3. **End-to-End Canary Submission (Daily):** Submit a synthetic RFQ (`canary@samplinghub.world`), verify insertion into Supabase, verify attachment link, verify Resend dispatch, and clean up test record.
  4. **Email Delivery Lag Monitor:** Check `public.notification_logs` for entries where `status === 'failed'`.
  5. **Orphan Media Check:** Scan `public.rfq_attachments` for records without associated `rfq_id` older than 2 hours.
- **Outputs & Alerts:**
  - Immediate P0 Email + WhatsApp alert if Supabase connection fails or synthetic submission returns anything other than HTTP 201.
  - P1 Alert if email notification failures exceed 2 consecutive dispatches.
- **Recovery / Safe Fallback:** UI fail-closed fallback routes customer directly to WhatsApp export desk (+91 90049 62871).
- **Implementation Effort:** 12 Engineering Hours.

---

### Module 4: Website QA Monitor

- **Purpose:** Ensure high visual quality, detect broken external/internal links, verify mobile UI responsiveness, and prevent console runtime crashes.
- **Trigger / Frequency:** Weekly on Sunday at 00:00 UTC + Post-Deployment Hook.
- **Execution Runtime:** Playwright headless browser runner in GitHub Actions.
- **Inputs & Targets:**
  - All public views across desktop (1920x1080) and mobile (375x812) viewports.
- **Verification Checks:**
  1. **Broken Link Crawler:** Crawl all internal `<a>` links and navigation buttons; assert zero HTTP 404/500 errors.
  2. **Image Loading Verification:** Assert all product images load successfully (naturalWidth > 0, HTTP 200).
  3. **Mobile Layout Overlap:** Verify that the WhatsApp floating widget does not overlap with mobile sticky CTA buttons.
  4. **Console Error Trap:** Monitor browser console logs; fail if unhandled React hydration errors or exceptions occur.
  5. **Modal & Drawer Interaction:** Test open/close functionality of the mobile hamburger menu and RFQ modal.
- **Outputs & Alerts:**
  - Test run artifact with full screenshots and error traces in GitHub Actions.
  - P2 Notification to development team on broken links or visual regressions.
- **Recovery / Safe Fallback:** Automatic rollback of preview deployment if QA suite fails.
- **Implementation Effort:** 10 Engineering Hours.

---

### Module 5: Business Content Control

- **Purpose:** Ensure 100% adherence to approved 2011 OEM business positioning and prevent unverified factory, machinery, pricing, or delivery claims.
- **Trigger / Frequency:** On PR / Push to any release branch (GitHub Actions pre-commit / CI gate).
- **Execution Runtime:** Node.js static AST & Regex scanner (`scripts/test_content_accuracy_and_seo.js`).
- **Inputs & Targets:**
  - All `.tsx`, `.ts`, `.html`, and `.json` files in `components/`, `config/`, and `public/`.
- **Verification Checks:**
  1. **Forbidden Term Scan:** Assert 0 occurrences of unverified claims:
     - Owned machinery: `"Polytex"`, `"automated cutting machine"`, `"our factory floor"`.
     - Unverified facilities: `"10,000 sq ft"`, `"Thane-Bhiwandi Export Headquarters"`.
     - Unverified stats: `"15+ countries"`, `"1000+ export orders"`, `"3,000+ units/month"`.
     - Unverified turnaround: `"15-20 days"`, `"guaranteed delivery"`.
     - Fictional testimonials: `"Urban Textiles LLC"`, `"Premium Sofa Group"`.
  2. **Approved OEM Statement Verification:** Ensure the verbatim OEM statement is present in `components/AboutPage.tsx` and company metadata.
  3. **Wireframe Placeholder Purge:** Scan for bracketed placeholders like `[European showroom display]` or `[Product Visual]`.
  4. **Pricing Integrity:** Assert that product cards do not display static unverified base prices (`₹70`, `₹18`) without quotation qualifiers.
- **Outputs & Alerts:**
  - CI Build Failure with exact file and line references if any forbidden claim is introduced.
- **Recovery / Safe Fallback:** Hard block on merging PRs that fail content validation.
- **Implementation Effort:** 6 Engineering Hours.

---

### Module 6: Performance & Analytics Monitor

- **Purpose:** Guard Core Web Vitals (LCP, CLS, FID/INP), verify bundle size budgets, and ensure GA4 conversion event tracking remains functional.
- **Trigger / Frequency:** Weekly on Monday at 04:00 UTC + Post-Deployment Hook.
- **Execution Runtime:** Lighthouse CI + Google Analytics 4 Measurement Protocol Validator.
- **Inputs & Targets:**
  - Live homepage, `/products`, and product detail pages.
  - Production JavaScript bundles in `dist/assets/`.
- **Verification Checks:**
  1. **Bundle Budget Enforcement:** Assert initial JavaScript bundle remains <300 kB (currently 277 kB). Assert total CSS <60 kB.
  2. **Lighthouse Performance Score:** Assert Mobile Score ≥ 80, Desktop Score ≥ 95.
  3. **Core Web Vitals:** LCP < 2.5s, CLS < 0.1, INP < 200ms.
  4. **Analytics Measurement ID Verification:** Check that `index.html` contains the verified GA4 measurement ID and not a placeholder (`G-SAMPLINGHUB` / `G-SWATCHCRAFT`).
  5. **Event Tracking Integrity:** Verify that `gtag('event', 'generate_lead')` triggers properly on synthetic form submissions.
- **Outputs & Alerts:**
  - Lighthouse report uploaded to artifacts.
  - Alert on bundle bloat (>350 kB) or performance score drop below 75.
- **Implementation Effort:** 8 Engineering Hours.

---

## 5. Central Automation Command Centre Architecture

To unify operational visibility for the business owner and technical team, we design a lightweight Operational Status Dashboard integrated directly into the secure Admin Console (`/admin` -> "System Health" tab) or deployable as a private status page.

### 5.1 Architecture & Component Layout

```mermaid
flowchart LR
    subgraph Data Sources
        M1[Security Monitor]
        M2[SEO Monitor]
        M3[RFQ Operations]
        M4[QA Monitor]
        M5[Content Control]
        M6[Performance]
    end

    subgraph Storage
        DB[(Supabase: automation_logs)]
    end

    subgraph Command Centre UI [/admin -> System Health]
        StatusBadge[Overall Platform Health: Green / Amber / Red]
        MetricCards[6 Operational Pillar Cards]
        RecentIncidents[Incident Stream & Error Traces]
        ActionButtons[Trigger Manual Audit / Flush Cache]
    end

    Data Sources -->|Log Check Results| DB
    DB -->|Read Health State| Command Centre UI
```

### 5.2 Proposed Database Entities (Supabase PostgreSQL)

To store health checks and incident logs, the following schema is proposed:

```sql
-- 1. Automation Execution Logs
CREATE TABLE IF NOT EXISTS public.automation_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_name VARCHAR(50) NOT NULL, -- 'security', 'seo', 'rfq', 'qa', 'content', 'performance'
    status VARCHAR(20) NOT NULL,      -- 'pass', 'warning', 'fail'
    execution_time_ms INTEGER NOT NULL,
    summary TEXT NOT NULL,
    details JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Index for dashboard querying
CREATE INDEX idx_automation_logs_module_created 
ON public.automation_logs (module_name, created_at DESC);

-- 2. Operational Incidents & Alerts
CREATE TABLE IF NOT EXISTS public.operational_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    module_name VARCHAR(50) NOT NULL,
    severity VARCHAR(10) NOT NULL,    -- 'P0', 'P1', 'P2'
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMPTZ,
    resolved_by VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 5.3 Notification & Routing Rules

| Incident Severity | Trigger Condition | Notification Channel | Recipient | Required Response Window |
| :--- | :--- | :--- | :--- | :--- |
| **P0 (Critical)** | Secret key leaked in build, RFQ database unreachable, or public auth bypass detected | Immediate Resend Email + WhatsApp Webhook | Lead Technical Owner & Managing Director | < 1 hour |
| **P1 (High)** | Deep route 404, transactional email delivery failing, or canonical tags missing | Resend Email | Technical Team | < 4 hours |
| **P2 (Medium)** | Broken image, minor mobile UI collision, bundle size exceeding 300 kB budget | Daily Dashboard Summary | Frontend Developer | < 24 hours |

---

## 6. Third-Party Integrations & External Prerequisites

The proposed automations and remediation branches require specific cloud services. Below is their exact operational classification:

```mermaid
pie title Integration Readiness Status
    "Already Functional in Code (40%)" : 40
    "Code Complete / Awaiting Credentials (40%)" : 40
    "Planned Monitoring Integrations (20%)" : 20
```

### Classification Breakdown:

1. **Category 1: Already Functional in Repository Code (Zero Setup Required)**
   - **Vite & React 19 Build Engine:** Transpiles and splits code into optimized chunks.
   - **Static HTML Prerender Engine (`scripts/prerender_routes.js`):** Generates 18 isolated routes with metadata.
   - **Serverless HMAC Authentication Engine (`api/_lib/auth.ts`):** Timing-safe comparison, rate-limiting, and scrypt hashing.
   - **Automated Test Runners:** `scripts/test_rfq_backend_suite.js`, `scripts/test_server_security_acceptance.js`, `scripts/test_handlers_direct.js`.

2. **Category 2: Implemented in Branch Code but Awaiting Owner Credentials (CRITICAL PATH)**
   - **Supabase Database (PostgreSQL):**
     - Target Branch: `fix/samplinghub-rfq-persistence` (`88006d3`).
     - Required Environment Variables: `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`.
     - Status: Fail-closed gate active. When variables are supplied, RFQs and attachments persist automatically.
   - **Supabase Storage (Private Media Bucket):**
     - Target Branch: `fix/samplinghub-rfq-persistence` (`88006d3`).
     - Required: Creation of private bucket `rfq-attachments`.
   - **Resend Email API:**
     - Target Branch: `fix/samplinghub-rfq-persistence` (`88006d3`).
     - Required Environment Variables: `RESEND_API_KEY`, `ADMIN_NOTIFICATION_EMAIL`.
     - Required DNS Setup: Domain verification for `samplinghub.world` (SPF & DKIM).

3. **Category 3: Required for Ongoing Automations (To Be Configured)**
   - **Vercel Cron Jobs:** Required to execute 15-minute RFQ health pings and daily SEO checks. Configured via `vercel.json` crons stanza.
   - **GitHub Actions Secrets:** Required to run automated CI/CD security guardian and content control monitors.
   - **Google Analytics 4 Live Measurement ID:** Replace placeholder `G-SAMPLINGHUB` with verified measurement ID in `index.html`.

4. **Category 4: Optional / Future Enhancements**
   - **Google Search Console (GSC) API:** For automated indexing submission and impression monitoring.
   - **WhatsApp Business Cloud API:** Direct automated customer acknowledgments via official WhatsApp Business API.

---

## 7. Operational Schedule & Cadence

| Cadence | Automated Trigger | Responsible Module | Execution Runtime | Target Actions |
| :--- | :--- | :--- | :--- | :--- |
| **Continuous (Per PR / Commit)** | Git Push / Pull Request | Module 1 (Security Guardian) & Module 5 (Content Control) | GitHub Actions Runner | • Secret regex scan across `dist/`<br>• Forbidden claims & terminology check<br>• TypeScript & Vite build verification |
| **Every 15 Minutes** | Scheduled HTTP GET | Module 3 (RFQ Operations) & Module 1 (Auth Probe) | Vercel Serverless Cron | • Supabase database connectivity ping<br>• Auth rejection probe (`GET /api/admin/rfqs`)<br>• Fail-closed behavior verification |
| **Daily (02:00 UTC)** | Scheduled Cron | Module 2 (SEO & Indexing Monitor) | Vercel Cron / Node Runner | • HTTP 200 checks across all 18 routes<br>• Sitemap and canonical alignment<br>• `/gallery` 301 redirect validation |
| **Weekly (Sunday 00:00 UTC)** | Scheduled Cron | Module 4 (Website QA Monitor) | Playwright Headless Browser | • Full broken link crawl<br>• Mobile layout overlap validation<br>• Product image asset integrity check |
| **Weekly (Monday 04:00 UTC)** | Scheduled Cron | Module 6 (Performance & Analytics) | Lighthouse CI Runner | • Mobile & Desktop Core Web Vitals<br>• JavaScript bundle size budget audit<br>• GA4 script verification |
| **Post-Deployment** | Vercel Deployment Webhook | Modules 1, 2, 3, 5 | Webhook Listener | • Instant smoke test of production URL<br>• Prerendered HTML verification<br>• Synthetic RFQ canary submission |

---

## 8. Implementation Roadmap, Engineering Effort & Risk Register

### 8.1 Phased Implementation Plan

```mermaid
gantt
    title SamplingHub Remediation & Automation Roadmap
    dateFormat  YYYY-MM-DD
    section Phase 1: Integration & Deployment
    Owner Credentials Provisioning (Supabase/Resend) :p1_1, 2026-11-11, 1d
    Reconcile 3 Conflicted Files & Unify Branches   :p1_2, after p1_1, 1d
    Execute Production Safety Acceptance Test       :p1_3, after p1_2, 1d
    Deploy Unified Release to Vercel Production     :p1_4, after p1_3, 1d
    section Phase 2: Core Automations
    Deploy Module 1 (Security Guardian in CI)       :p2_1, after p1_4, 2d
    Deploy Module 3 (RFQ Operations Cron)           :p2_2, after p2_1, 2d
    Deploy Module 5 (Content Control CI Gate)       :p2_3, after p2_2, 1d
    section Phase 3: Advanced Monitors
    Deploy Module 2 (Daily SEO & Sitemap Monitor)   :p3_1, after p2_3, 2d
    Deploy Module 4 (Playwright QA Monitor)         :p3_2, after p3_1, 2d
    Deploy Module 6 (Performance & CWV Monitor)     :p3_3, after p3_2, 2d
    Deploy Central Command Centre Dashboard Tab     :p3_4, after p3_3, 3d
```

### 8.2 Engineering Hours Estimate

| Phase / Task | Engineering Effort | Technical Focus |
| :--- | :--- | :--- |
| **Phase 1: Safe Branch Reconciliation & Release** | 6 Hours | Reconcile `Contact.tsx`, `Footer.tsx`, and `LeadCaptureModal.tsx`; merge `87d3fd6` and `88006d3`; deploy to Vercel preview. |
| **Phase 2: Security & RFQ Automations (Modules 1, 3, 5)** | 28 Hours | Implement GitHub Actions security gates, Vercel 15-minute RFQ health ping, and content claim regex scanner. |
| **Phase 3: SEO, QA & Performance Monitors (Modules 2, 4, 6)** | 26 Hours | Implement daily route crawler, Playwright headless visual QA, and Lighthouse CI performance auditing. |
| **Phase 4: Operational Command Centre UI** | 12 Hours | Build System Health view in `/admin` displaying real-time metrics from `public.automation_logs`. |
| **Total Estimated Engineering Effort** | **72 Hours** | Comprehensive end-to-end platform hardening and continuous monitoring. |

### 8.3 Risk Register & Mitigation Matrix

| Risk ID | Risk Description | Severity | Probability | Mitigation Strategy |
| :--- | :--- | :--- | :--- | :--- |
| **RSK-01** | Blind `git merge` between `87d3fd6` and `88006d3` causes regressions in RFQ persistence or SEO copy. | High | High | Enforce clean, manual reconciliation of the 3 overlapping files (`Contact.tsx`, `Footer.tsx`, `LeadCaptureModal.tsx`) on a dedicated release branch. |
| **RSK-02** | Live production deployment attempted before Supabase credentials are added, locking RFQ submissions into HTTP 503. | High | Medium | Keep production safety gates active. Verify credentials on a Vercel Preview URL before promoting to production. |
| **RSK-03** | Resend emails fail due to unverified custom domain DNS (`samplinghub.world`). | Medium | High | Decoupled notification architecture ensures database RFQs succeed regardless of email delivery. Fallback to `notifications@resend.dev` during verification. |
| **RSK-04** | Vercel Cron quota exceeded on free hobby tier. | Low | Low | 15-minute synthetic pings consume ~2,880 invocations/month, well within Vercel's standard serverless allowance. |
| **RSK-05** | Browser storage migration leaves old reference IDs in customer browsers. | Low | Medium | Client code in `hooks/useRFQ.ts` strictly validates server responses before writing to local cache. |

---

## 9. Recommended Safe Integration Sequence

To safely bring live production (`main` `843dfb7`) up to date with all completed work across Prompts 19, 20, 21, and 21A without breaking either backend persistence or SEO prerendering:

1. **Step 1: Create a Unified Release Candidate Branch**
   ```bash
   git checkout -b release/samplinghub-v2.0-unified fix/samplinghub-rfq-persistence
   ```
   *Explanation:* `fix/samplinghub-rfq-persistence` (`88006d3`) already contains the Prompt 20 security fixes (`ceaa316`) and all backend Supabase/Resend logic.

2. **Step 2: Port Content Accuracy & Technical SEO from `87d3fd6`**
   - Bring over all non-overlapping frontend pages and SEO scripts:
     - `scripts/prerender_routes.js`
     - `scripts/test_content_accuracy_and_seo.js`
     - `utils/seoMetadata.ts`
     - `public/sitemap.xml`, `public/robots.txt`
     - 38 non-conflicted components (`AboutPage.tsx`, `Hero.tsx`, `PricingPage.tsx`, `ExportMarketsPage.tsx`, etc.).
   - Carefully reconcile the 3 overlapping files:
     - `components/Contact.tsx`: Retain Prompt 21A fail-closed error handling and binary attachment logic; apply Prompt 19 OEM copy.
     - `components/Footer.tsx`: Retain Prompt 20 removal of staff portal link; apply Prompt 19 links and copyright.
     - `components/LeadCaptureModal.tsx`: Retain Prompt 21A database persistence; apply Prompt 19 catalog description copy.

3. **Step 3: Execute Full Acceptance Test Suite**
   Run all automated verification suites:
   ```bash
   npx tsc --noEmit
   npm run build
   node scripts/prerender_routes.js
   node scripts/test_content_accuracy_and_seo.js
   npx tsx scripts/test_rfq_backend_suite.js
   npx tsx scripts/test_server_security_acceptance.js
   ```

4. **Step 4: Deploy to Vercel Preview & Add Owner Credentials**
   - Push release branch to GitHub.
   - Configure environment variables in Vercel for Preview:
     - `SUPABASE_URL`
     - `SUPABASE_SERVICE_ROLE_KEY`
     - `RESEND_API_KEY`
     - `ADMIN_SESSION_SECRET`
     - `ADMIN_PASSWORD_HASH`
   - Execute live end-to-end RFQ test on the Preview URL.

5. **Step 5: Fast-Forward Merge into `main` and Release to Production**
   Merge the validated release branch into `main` and verify live production at `https://www.samplinghub.world/`.

---

## 10. Readiness Score & Final Operational Decision

### 10.1 Numerical Platform Readiness Score: 88 / 100

The readiness score is calculated across five core dimensions:

| Dimension | Weight | Score | Subtotal | Justification |
| :--- | :--- | :--- | :--- | :--- |
| **1. Application & Admin Security** | 25% | **100%** | 25.0 / 25 | Hardcoded credentials and bypass flags completely eradicated. Serverless HMAC auth, scrypt hashing, timing-safe checks, and rate-limiting fully implemented and passing 100% of tests. |
| **2. Code Implementation Completeness** | 25% | **96%** | 24.0 / 25 | All required backend adapters (Supabase, Resend, Private Storage) and frontend SEO prerendering scripts are written, tested, and passing. Monolithic bundle code-split cleanly. |
| **3. Content Factual Accuracy & SEO** | 20% | **95%** | 19.0 / 20 | Approved 2011 OEM business model fully enforced on `87d3fd6`. Unverified claims purged. 18 deep routes prerendered with canonicals. Needs final unification merge. |
| **4. Third-Party Integration Readiness** | 15% | **60%** | 9.0 / 15 | Adapters are complete and tested, but live production credentials have not yet been provisioned by the project owner in Vercel. Fail-closed gates protect against data loss. |
| **5. Branch Integration & Release Status** | 15% | **73%** | 11.0 / 15 | Remediation work is currently split across two independent branches (`87d3fd6` and `88006d3`). A unified release branch must be assembled before production release. |
| **Total Weighted Score** | **100%** | | **88.0 / 100** | **High Technical Readiness — Blocked Only on Owner Credentials & Release Merge** |

---

### 10.2 Final Operational Decision

> [!IMPORTANT]
> **DECISION: PROCEED WITH RELEASE CANDIDATE ASSEMBLY (AWAITING OWNER CREDENTIALS)**
>
> 1. The codebase is structurally sound, type-safe, and secure. The critical vulnerabilities highlighted in the November 9 audit have been completely solved in code.
> 2. The platform must **NOT** be deployed to live production (`main`) until:
>    - A unified release branch is created resolving the 3 overlapping files.
>    - The project owner provisions live Supabase and Resend credentials in Vercel.
> 3. Once credentials are provided, follow the 5-step integration sequence in Section 9 to achieve a seamless, zero-downtime, fully verified production release.
