# SAMPLINGHUB — PROMPT 60: LEGACY PRODUCT SLUG 301 REDIRECTS, CRAWLABILITY AUDIT & PRE-RELEASE SEO GATE

- **Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
- **Production Website:** https://www.samplinghub.world/
- **Google Search Console Property:** `sc-domain:samplinghub.world`
- **Active Working Branch:** `recovery/samplinghub-deals-planning`
- **Audit Date:** November 28, 2026
- **Gate Verdict:** **PASS — READY FOR PRE-RELEASE SUPABASE MIGRATION & VERCEL PRODUCTION CUTOVER**

---

## 1. Git Baseline & Commit Ancestry Verification

- **Current Branch:** `recovery/samplinghub-deals-planning`
- **Preserved Prior Commits:**
  - `3df4d08` — Prompt 59 (`feat(seo-crawlability): convert internal nav to crawlable anchor links, inject per-route prerendered H1s and link directory, and add 301 redirects for legacy product slugs and .vercel.app`)
  - `e7ac03f` — Prompt 58 (`fix(lighthouse-remediation): reserve main min-h-screen for CLS, restore charcoal/softgray tokens, enforce WCAG AA contrast across public views, and add HSTS preload`)
  - `d972610` — Prompt 57 (`feat(rfq-uploads): implement P0-3 signed direct-to-storage uploads, path traversal guards, rate limiting, and below-fold image lazy loading`)
  - `72fd2f1` & `ffd09a1` — Prompt 56 (Deals vertical slice, Option A GDPR/DPDP erasure, Storage 404 classification, per-attachment lease renewal, and bounded cleanup)
- **Live Production (`main`):** `843dfb7b4a9504dab2d21e6a84032c5fc8d243e3` (Untouched, 0 behind / 17 ahead after Prompt 60).

---

## 2. Legacy GSC Product Slug 301 Redirects (`vercel.json`, `App.tsx`, `utils/seoMetadata.ts`)

All 4 legacy product slugs discovered in Google Search Console (`Last crawled: N/A`, 21 Oct – 25 Nov 2026) plus `/gallery` and the duplicate `.vercel.app` host alias are permanently redirected with HTTP 301 in `vercel.json` and normalized client-side via `window.history.replaceState` in `App.tsx`:

| Legacy GSC URL / Host | HTTP Status | Canonical Destination URL | Edge Config (`vercel.json`) | Client Fallback (`App.tsx` & `utils/seoMetadata.ts`) |
| :--- | :---: | :--- | :---: | :---: |
| `/products/wallpaper-catalog-manufacturing` | **301** | `https://www.samplinghub.world/products/wallpaper-catalogs` | Verified (`statusCode: 301`) | `LEGACY_PATH_REDIRECTS` + `LEGACY_SEO_REDIRECT_MAP` |
| `/products/curtain-fabric-albums` | **301** | `https://www.samplinghub.world/products/curtain-fabric-books` | Verified (`statusCode: 301`) | `LEGACY_PATH_REDIRECTS` + `LEGACY_SEO_REDIRECT_MAP` |
| `/products/waterfall-swatch-cards` | **301** | `https://www.samplinghub.world/products/waterfall-cards` | Verified (`statusCode: 301`) | `LEGACY_PATH_REDIRECTS` + `LEGACY_SEO_REDIRECT_MAP` |
| `/products/fabric-hanger-swatches` | **301** | `https://www.samplinghub.world/products/fabric-hangers` | Verified (`statusCode: 301`) | `LEGACY_PATH_REDIRECTS` + `LEGACY_SEO_REDIRECT_MAP` |
| `/gallery` | **301** | `https://www.samplinghub.world/portfolio` | Verified (`statusCode: 301`) | `LEGACY_PATH_REDIRECTS` + `LEGACY_SEO_REDIRECT_MAP` |
| `http(s)://samplinghub.world/:path*` | **301** | `https://www.samplinghub.world/:path*` | Verified (`statusCode: 301`) | Canonical origin enforcement |
| `https://swatch-craft-india.vercel.app/:path*` | **301** | `https://www.samplinghub.world/:path*` | Verified (`statusCode: 301`) | Consolidates duplicate `.vercel.app` search equity |

---

## 3. `<a href>` Internal Link Graph & Per-Route Metadata Verification (`dist/`)

Inspection of the built `dist/` artifacts confirms:
1. **18 / 18 Canonical Public Routes Linked via `<a href>`:** Every canonical URL in `public/sitemap.xml` is reachable via real `<a href="/...">` anchor links from both the static prerendered site directory (`<noscript><nav>`) and the hydrated React components (`Header.tsx`, `Footer.tsx`, `FeaturedProducts.tsx`, `ProductsOverview.tsx`, `Product*.tsx`, `ValueProps.tsx`, `ProcessTimeline.tsx`, `ExportMarkets.tsx`, `Gallery.tsx`, `LegalPage.tsx`, `NotFound.tsx`). Zero orphaned indexable pages exist.
2. **100% Uniqueness Across All 18 Public Routes:**
   - **18 unique `<title>` tags** (Priority 1: OEM Fabric Sample Books, Swatch Cards, Upholstery Swatch Books, Waterfall Hangers; Priority 2: Wallpaper Sample Books & Wallcovering Catalogs).
   - **18 unique `<meta name="description">` tags** reflecting the verified 2011 Thane-Bhiwandi managed OEM partner coordination model.
   - **18 unique `<h1>` headings** present in both initial server-delivered HTML and hydrated DOM.
   - **18 self-referencing `<link rel="canonical" href="https://www.samplinghub.world/...">` tags** (exact 1:1 match with `public/sitemap.xml`).
3. **True HTTP 404 & Admin Route Isolation:**
   - `dist/404.html`, `dist/admin/index.html`, and `dist/admin/login/index.html` have `<meta name="robots" content="noindex, nofollow" />` and **zero canonical tags**.
   - `vercel.json` contains **zero catch-all rewrites** (`/(.*) -> /index.html` is absent), guaranteeing that any unknown URL returns genuine HTTP 404 via `dist/404.html`.

---

## 4. Verification Suite Results

| Test Suite | Command | Passed | Failed |
| :--- | :--- | :---: | :---: |
| **TypeScript Compiler** | `npm run typecheck` | **0 errors** | 0 |
| **Production Build & Prerender** | `npm run build` | **20 routes + 404.html** | 0 |
| **Content, SEO, Redirects & Crawlability** | `node scripts/test_content_accuracy_and_seo.js` | **217** | 0 |
| **Server Security Acceptance** | `node scripts/test_server_security_acceptance.js` | **23** | 0 |
| **Deals Vertical Slice** | `node scripts/test_deals_slice.js` | **24** | 0 |
| **Deals API Handlers** | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_handlers.js` | **28** | 0 |
| **Deals Remediation** | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_remediation.js` | **28** | 0 |
| **Deals & Storage Security (Prompts 42–57)** | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_security.js` | **504** | 0 |
| **TOTAL AUTOMATED ASSERTIONS** | **All suites combined** | **824** | **0** |

---

## 5. Owner Pre-Deployment & Post-Cutover Checklist

### Step A — Pre-Release Supabase Migration & Storage Gate
1. Open the **Supabase SQL Editor** for the production project and execute in order:
   - `supabase/migrations/202611110001_deal_events.sql` (Append-only `deal_events` table, catalog constraint check, duplicate `deal.erasure_logged` precondition, and RLS).
   - `supabase/migrations/202611120002_rfqs_erasure_and_closure.sql` (Erasure state columns `is_erased`, `erased_at`, `erasure_status`, `erasure_reason`, distributed lease columns `cleanup_claimed_at`, `cleanup_owner`, `closed_at`, `legal_hold`).
2. Verify in **Supabase Storage** that private bucket `rfq-attachments` exists (`public = false`).

### Step B — Vercel Production Environment Variables Gate
Confirm in **Vercel Project Settings → Environment Variables** (Production & Preview) that all required variables are populated:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD_HASH`
- `ADMIN_SESSION_SECRET` (minimum 32 characters)
- `ERASURE_AUDIT_HMAC_SECRET` (minimum 32 characters)
- `ERASURE_AUDIT_KEY_VERSION` (`1`)
- `RESEND_API_KEY`
- `RFQ_NOTIFICATION_EMAIL`
- `RFQ_FROM_EMAIL`

### Step C — Production Cutover & De-Indexing `swatch-craft-india.vercel.app`
1. Push `recovery/samplinghub-deals-planning` to `origin`, verify the Vercel Preview deployment, and merge into `main`.
2. Verify that `https://swatch-craft-india.vercel.app/` now returns `HTTP 301` redirecting to `https://www.samplinghub.world/` (configured in `vercel.json`).
3. In **Google Search Console (`sc-domain:samplinghub.world`)**:
   - Submit `https://www.samplinghub.world/sitemap.xml` under **Indexing → Sitemaps**.
   - Click **Validate Fix** on **Not found (404)** (`/contact`, `/about`, `/products`) and **Duplicate without user-selected canonical**.
   - Request indexing for `/`, `/products`, `/products/upholstery-swatch-books`, `/products/waterfall-cards`, `/products/curtain-fabric-books`, `/products/fabric-hangers`, `/products/ring-swatch-sets`, `/products/sample-cards`, `/products/wallpaper-catalogs`, `/manufacturing-process`, `/portfolio`, `/pricing`, `/about`, `/export-markets`, and `/contact`.
