# SAMPLINGHUB — COMPREHENSIVE WEBSITE AND REPOSITORY AUDIT REPORT

- **Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
- **Current Production Website:** https://www.samplinghub.world/
- **Base Branch:** `main` (`843dfb7b4a9504dab2d21e6a84032c5fc8d243e3`)
- **Dedicated Audit & Containment Branch:** `fix/samplinghub-security-containment`
- **Audit Date:** November 9, 2026
- **Status:** **P0 SECURITY CONTAINMENT COMPLETE & COMPREHENSIVE REPOSITORY AUDIT CONDUCTED**

---

## 1. Executive Summary

This report delivers a thorough, evidence-based technical audit of the SamplingHub repository across application architecture, code quality, administrator and application security, lead capture/RFQ integrity, pricing and currency handling, technical SEO, factual business claims, performance, accessibility, analytics, and deployment release readiness.

### Key Conclusions:
1. **P0 Security Containment:**
   - **Hardcoded Administrator Credentials:** Eliminated. Plaintext passwords (`mumbai2025`) and default administrator emails (`admin@swatchcraft.com`) are absent from the browser bundle and source code.
   - **localStorage Auth Bypass:** Eliminated. Client-side state flags (`swatchcraft_admin_session`, `samplinghub_admin_session`) no longer authorize administrative views. Administration views are strictly protected by serverless HMAC-SHA256 bearer tokens validated via `POST /api/admin/login` and `GET /api/admin/session`.
   - **Public Admin Entry Points:** Eliminated. The "Staff Portal" entry point was removed from `components/Footer.tsx`.
   - **Gemini API Key Exposure:** Contained. Vite `define` injections (`process.env.API_KEY`, `process.env.GEMINI_API_KEY`) have been removed from `vite.config.ts`. Browser-side Gemini API invocations in `components/BlogHub.tsx` and `components/AdminLaunchCenter.tsx` are disabled. Zero Google API keys exist in `dist/`.
2. **Current `main` Branch Status:**
   - `main` (`843dfb7`) has the serverless security architecture in place, but retains legacy unverified commercial claims, an ephemeral RFQ fallback (`/tmp`), and legacy currency multiplier logic.
3. **Dedicated Content & SEO Remediation Status (`fix/samplinghub-content-accuracy-seo`):**
   - Prompt 19 work was successfully completed and isolated on `fix/samplinghub-content-accuracy-seo` (`87d3fd6`), fully eliminating unverified commercial claims, adding 18 prerendered self-referencing canonical routes, fixing `/gallery`, and aligning business positioning without touching backend security files.

---

## 2. Findings Summary Table

| Finding ID | Priority | Category | Finding Description | Evidence Location | Status |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **SEC-01** | **P0** | Security | Hardcoded credentials and client-side password checks | `components/AdminLogin.tsx` | **Contained & Verified** |
| **SEC-02** | **P0** | Security | `localStorage` flag auth bypass (`swatchcraft_admin_session`, `samplinghub_admin_session`) | `components/AdminLogin.tsx`, `App.tsx` | **Contained & Verified** |
| **SEC-03** | **P0** | Security | Publicly accessible staff portal button in footer | `components/Footer.tsx` | **Contained & Verified** |
| **SEC-04** | **P0** | Security | Gemini API key injection into public browser bundle | `vite.config.ts`, `components/BlogHub.tsx` | **Contained & Verified** |
| **ARC-01** | **P1** | Architecture | Serverless RFQ storage uses `/tmp` file fallback in production if Upstash is unconfigured | `api/_lib/store.ts` | **Verified Defect** |
| **ARC-02** | **P2** | Architecture | Heavy below-the-fold component (`BlogHub.tsx`, 425 kB) bundles `@google/genai` dependency | `components/BlogHub.tsx`, `package.json` | **Verified Defect** |
| **BIZ-01** | **P1** | Business / RFQ | `hooks/useRFQ.ts` uses FormSubmit AJAX (`digitex.studio@gmail.com`) as unauthenticated client proxy | `hooks/useRFQ.ts` lines 99–120 | **Verified Defect** |
| **BIZ-02** | **P1** | Business / CRM | Video and photo file uploads only send file metadata, not binary attachments | `hooks/useRFQ.ts`, `components/VideoPhotoRFQ.tsx` | **Verified Defect** |
| **PRC-01** | **P1** | Pricing / Currency | Hardcoded static currency rates (`0.012` USD, `0.011` EUR, `0.044` AED) and static INR base prices | `components/GlobalSettingsContext.tsx` | **Verified Defect** |
| **SEO-01** | **P1** | Technical SEO | `main` branch lacks prerendered static HTML and self-referencing canonicals for 14 deep routes | `dist/`, `index.html`, `App.tsx` | **Remediated on Prompt 19 branch** |
| **SEO-02** | **P1** | Technical SEO | `/gallery` returns 404 on `main` when accessed directly | `App.tsx`, `vercel.json` | **Remediated on Prompt 19 branch** |
| **SEO-03** | **P1** | Technical SEO | `/privacy` and `/terms` missing from `public/sitemap.xml` on `main` | `public/sitemap.xml` | **Remediated on Prompt 19 branch** |
| **TXT-01** | **P1** | Content Accuracy | Unverified claims on `main` (static prices, MOQs, 15-20 day delivery, 100% QC, fictional client names) | `components/Hero.tsx`, `components/ExportMarketsPage.tsx`, etc. | **Remediated on Prompt 19 branch** |
| **PRF-01** | **P2** | Performance | `dist/assets/BlogHub-*.js` exceeds 400 kB due to `@google/genai` client library | `dist/assets/` | **Verified Defect** |
| **ACC-01** | **P2** | Accessibility | WhatsApp floating button may overlap mobile sticky actions on small screens (<375px) | `components/WhatsAppFloatingCTA.tsx` | **Verified Defect** |
| **ANA-01** | **P2** | Analytics | `index.html` references placeholder `G-SAMPLINGHUB` measurement ID | `index.html` | **Verified Defect** |
| **DEP-01** | **P1** | Deployment | Merging `fix/samplinghub-admin-image-audit` is blocked until Upstash credentials and `ADMIN_PASSWORD_HASH` are in Vercel | Vercel Environment Configuration | **Verified Blocker** |

---

## 3. Detailed Audit by Area

### 3.1 Application Architecture & Code Quality (C1)
- **Framework & Tooling:** Vite v6.2.0, React 19, TypeScript ~5.8.2, TailwindCSS 3.4.17.
- **Routing:** Handcrafted path resolution inside `App.tsx` based on `window.location.pathname` and `popstate` listeners.
- **Code Splitting:** Secondary routes and administrative views are lazy-loaded via `React.lazy()` and `Suspense`, keeping initial entry bundle to ~274 kB gzip.
- **Dead/Disabled Code:** `components/AdminLaunchCenter.tsx` contains 304 lines of unused AI prompts and dead client-side photography playbooks. `components/BlogHub.tsx` imports `@google/genai` but throws immediately at runtime, leaving dead SDK weight in the bundle chunk.

### 3.2 Administrator & Application Security (C2)
- **Serverless Authentication:** Implemented across `api/admin/login.ts`, `api/admin/session.ts`, `api/admin/logout.ts`, and `api/_lib/auth.ts`.
- **Timing-Safe Comparison:** `crypto.timingSafeEqual` is correctly applied to prevent timing attacks on password digests and session tokens.
- **Rate Limiting:** IP-based sliding window blocks brute-force attempts after 5 failures within 15 minutes (verified via automated tests returning HTTP 429).
- **Session Tokens:** HMAC-SHA256 signed tokens with 7-day expiration. Token verification handles forged signatures and expired tokens safely.
- **Client Storage:** Removed `samplinghub_admin_session: 'true'`. The client only retains `samplinghub_admin_token` for bearer authentication, validated on each navigation to `admin-dashboard`.

### 3.3 RFQ, Lead Capture & Business Functionality (C3)
- **RFQ Submission:** `hooks/useRFQ.ts` executes a two-tier strategy:
  1. Calls `POST /api/rfq/submit` to log the RFQ in server storage.
  2. Submits to FormSubmit (`https://formsubmit.co/ajax/digitex.studio@gmail.com`) for direct email notification.
  3. Caches locally in `localStorage` under `samplinghub_rfq_submissions` as an offline buffer.
- **Backend Storage:** In `api/_lib/store.ts`, RFQs are written to an in-memory array with disk backup to `os.tmpdir()`. In a serverless cloud environment (Vercel), `/tmp` is ephemeral and does not persist across cold starts. **A persistent database (e.g. Upstash Redis, Supabase, or PostgreSQL) is required for persistent lead retention.**
- **File Uploads:** `components/VideoPhotoRFQ.tsx` allows users to select photos or record video, but `hooks/useRFQ.ts` only extracts `{ name, type, sizeFormatted }` and discards the binary payload. Binary media is not sent to the server.
- **Catalogue Downloads:** `LeadCaptureModal.tsx` generates a dynamic text blob specification sheet in-browser and triggers an automatic browser download. It is fully functional without backend dependencies.

### 3.4 Product & Pricing Audit (C4)
- **Currency Storage & Multipliers:** `components/GlobalSettingsContext.tsx` maintains hardcoded exchange rates: `INR: 1, USD: 0.012, EUR: 0.011, AED: 0.044`.
- **Selector:** `components/Header.tsx` includes an accessible currency selector updating the global context.
- **Pricing Status:** Static base prices (`₹18`, `₹70`, `₹100`, etc.) exist on `main`, but on `fix/samplinghub-content-accuracy-seo`, all unverified static prices have been replaced with quotation-based guidance, aligning with the owner's approved business model.

### 3.5 Technical SEO Audit (C5)
- **Main Branch Deficiencies:**
  - `main` only serves a single `dist/index.html` bundle. Direct requests to `/products/wallpaper-catalog-manufacturing` rely on client hydration; crawlers receive a generic title and description.
  - `/gallery` returns 404 on `main` when requested directly.
  - `public/sitemap.xml` on `main` contains 16 URLs, omitting `/privacy` and `/terms`.
- **Remediation on `fix/samplinghub-content-accuracy-seo`:**
  - Added `scripts/prerender_routes.js` generating static HTML for all 18 public indexable routes with unique titles, meta descriptions, and self-referencing canonical URLs.
  - Added 301 redirect in `vercel.json` from `/gallery` to `/portfolio`.
  - Added `/privacy` and `/terms` to `sitemap.xml` (total 18 indexable URLs).
  - Admin and 404 pages configured with `noindex, nofollow` and zero canonicals.

### 3.6 Business Content & Factual Accuracy (C6)
- **Main Branch Findings:** Contains legacy unverified claims:
  - "Thane-Bhiwandi Export Headquarters" and owned machinery statements.
  - Unverified statistics (`15+ countries`, `1000+ export orders`, `3,000+ units/month`).
  - Fictional customer reviews (`Premium Sofa Group`, `Urban Textiles LLC`).
  - Bracketed UI placeholders (`[European furniture showroom display]`, etc.).
- **Remediation on `fix/samplinghub-content-accuracy-seo`:**
  - Completely purged all unverified claims and bracketed placeholders (121 automated tests passing).
  - Replaced with the verbatim owner-approved OEM positioning.

### 3.7 Performance & Core Web Vitals (C7)
- **Bundle Inspection:**
  - Initial `index` JavaScript bundle: 274.19 kB (82.70 kB gzip) — within acceptable limits (<300 kB).
  - CSS bundle: 54.51 kB (9.00 kB gzip).
  - Secondary chunks code-split cleanly (`AdminDashboard`: 62 kB, `Contact`: 31 kB).
  - Heavy chunk: `BlogHub-*.js` is 425.35 kB (76.55 kB gzip) due to `@google/genai` dependency.

### 3.8 Accessibility & Responsive Design (C8)
- Mobile hamburger menu functions properly and traps navigation state.
- Form inputs have associated labels and ARIA attributes (`aria-label="Select Currency"`).
- Color contrast meets WCAG AA standards with navy (`#1a2849`) text on white backgrounds and gold accents.
- Minor issue: WhatsApp floating widget (`bottom-8 right-8`) can overlap sticky action bars on small mobile viewports (<375px).

### 3.9 Analytics & Tracking (C9)
- Google Analytics 4 tracking script is initialized in `index.html` with measurement ID `G-SAMPLINGHUB`.
- In `hooks/useRFQ.ts`, conversion events are logged via `window.gtag('event', 'generate_lead')`.
- Recommendation: Confirm whether `G-SAMPLINGHUB` is an active GA4 property or needs replacement with the owner's production measurement ID.

### 3.10 Deployment & Release Readiness (C10)
- Current production deployment on `main` is stable, but lacks SEO prerendering and persistent RFQ storage.
- Two distinct remediation branches are available:
  1. `fix/samplinghub-content-accuracy-seo` (Prompt 19, commit `87d3fd6`): Clean frontend content accuracy, sitemap, canonical, and 404 fixes. **Zero backend dependencies; safe to merge immediately.**
  2. `fix/samplinghub-admin-image-audit` (Prompt 11, commit `8caa1c6`): Upstash Redis Lua RFQ persistence and serverless admin. **Requires owner configuration of Upstash credentials and `ADMIN_PASSWORD_HASH` before merging.**

---

## 4. Verification Testing Log

| Test Suite / Command | Execution Command | Result |
| :--- | :--- | :--- |
| **TypeScript Validation** | `npx tsc --noEmit` | **PASS** (0 errors) |
| **Production Build** | `npm run build` | **PASS** (Transformed 1634 modules in 25.58s) |
| **Admin Security Tests** | `npx tsx scripts/test_server_security_acceptance.js` | **PASS** (17/17 passed) |
| **Serverless Handler Tests** | `npx tsx scripts/test_handlers_direct.js` | **PASS** (18/18 passed) |
| **Dist Secret & Bypass Scan** | Regex scan of all 56 files in `dist/` | **PASS** (0 secrets, 0 bypass flags) |
| **Staff Portal Link Check** | Grep of `components/Footer.tsx` | **PASS** (0 references) |

---

## 5. Outstanding Owner Decisions

1. **Persistent RFQ Storage:** Approve migrating RFQ storage from ephemeral `/tmp` to Upstash Redis or Supabase.
2. **FormSubmit Email Notifications:** Confirm whether `digitex.studio@gmail.com` is actively receiving inquiries through FormSubmit.
3. **GA4 Measurement ID:** Confirm whether `G-SAMPLINGHUB` should be replaced with an active GA4 ID.
4. **Merge Strategy:** Approve merging `fix/samplinghub-content-accuracy-seo` into `main` for immediate content and SEO remediation.
