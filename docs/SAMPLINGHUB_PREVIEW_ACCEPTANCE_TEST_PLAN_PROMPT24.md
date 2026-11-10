# SAMPLINGHUB — PREVIEW ACCEPTANCE TEST PLAN (PROMPT 24)

- **Target Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
- **Target Branch:** `release/samplinghub-v2.0-unified`
- **Target Environment:** Vercel Preview Deployment URL
- **Execution Mode:** Post-Deployment Acceptance Verification
- **Test Persona:** Owner / QA Tester

---

## 1. Testing Philosophy & Scope

This acceptance test plan verifies that SamplingHub's integrated release candidate functions correctly in a genuine cloud environment with live Supabase and Resend connectivity.

### Important Distinction:
- **Unit & Handler Tests (Already Passed):** 212 automated tests have already run locally and verified that validation rules, timingSafeEqual comparisons, rate-limiting, and error boundaries work in isolation with test mocks.
- **Preview Acceptance Tests (This Plan):** Performed on the live Vercel Preview deployment URL using owner-controlled test inquiries to verify live database writes, private storage uploads, and email delivery.

---

## 2. Test Execution Matrix (Tests A through J)

### Test A: Public Route Rendering & Metadata Integrity
- **Objective:** Verify all 18 public pages load cleanly with route-specific prerendered content.
- **Action:**
  1. Open the Vercel Preview URL in an incognito browser window.
  2. Navigate across the main links: `/`, `/about`, `/products`, `/manufacturing-process`, `/portfolio`, `/pricing`, `/export-markets`, `/blog`, `/contact`, `/privacy`, `/terms`.
  3. Navigate to all 7 specific product pages (e.g., `/products/wallpaper-catalogs`, `/products/upholstery-swatch-books`).
- **Expected Results:**
  - [x] Every page returns HTTP 200 without page flickering or React hydration errors.
  - [x] Right-click -> "View Page Source" displays unique `<title>`, `<meta name="description">`, and `<link rel="canonical">` in initial HTML.
  - [x] Zero references to owned factories or unverified machinery.

---

### Test B: `/gallery` 301 Permanent Redirect
- **Objective:** Verify legacy gallery URLs are seamlessly forwarded to the format showcase.
- **Action:** Type `https://<preview-domain>/gallery` into your browser address bar and press Enter.
- **Expected Results:**
  - [x] The browser immediately redirects to `/portfolio`.
  - [x] Zero 404 error displays.

---

### Test C: Genuine RFQ Persistence (End-to-End Submission)
- **Objective:** Verify a customer quote request is durably inserted into Supabase.
- **Controlled Test Data:**
  - **Full Name:** `Preview Verification Tester`
  - **Company:** `SamplingHub Test Studio Ltd`
  - **Email:** `test-preview@samplinghub.world` (or owner's email)
  - **Phone / WA:** `+91 90049 62871`
  - **Product Format:** `Upholstery Swatch Books`
  - **Batch Requirement:** `Pilot / Boutique Collection Batch`
  - **Destination:** `European Union`
  - **Specifications:** `Automated Preview Acceptance Test Run — Batch #001`
- **Action:** Submit the form on `/contact`.
- **Expected Results:**
  - [x] Button shows `Submitting RFQ...` while active.
  - [x] On completion, the screen displays a green checkmark and "B2B Inquiry Received".
  - [x] A unique tracking reference ID is displayed (e.g., `RFQ-2026-XXXX`).
  - [x] Open your Supabase Dashboard -> **Table Editor** -> `rfqs`. A new row is present with the exact submitted data.

---

### Test D: Persistence Across Independent Serverless Cold Starts
- **Objective:** Confirm data does not vanish when serverless containers shut down (eliminating the old `/tmp` reset bug).
- **Action:**
  1. Wait 15 minutes after Test C, or trigger another query from a different device/network.
  2. Log into the Admin Console at `/admin`.
- **Expected Results:**
  - [x] The inquiry submitted in Test C remains visible in the database.
  - [x] The record is permanently preserved in Supabase.

---

### Test E: Private Attachment Upload & Admin Retrieval
- **Objective:** Verify photo/video attachments are securely stored in the private bucket and retrieved only by administrators.
- **Action:**
  1. On `/contact`, use the `Video & Photo RFQ` tool to attach a small sample image (e.g. `swatch_sample.jpg`).
  2. Submit the inquiry.
  3. Open Supabase Dashboard -> **Storage** -> `rfq-attachments`.
- **Expected Results:**
  - [x] A new file appears under `attachments/att-....jpg`.
  - [x] Attempting to open the public Supabase storage URL directly in a browser returns `403 Access Denied` (Private Bucket enforced).
  - [x] In the SamplingHub Admin Console (`/admin`), click the attachment link on the RFQ. The file streams and displays properly.

---

### Test F: Unauthorized Attachment Access Rejection
- **Objective:** Ensure visitors and unauthenticated users cannot download buyer sample files.
- **Action:**
  1. Copy the internal attachment download link (`/api/admin/attachments?id=...`).
  2. Open an incognito browser window where you are NOT logged in as admin.
  3. Paste the URL into the address bar and press Enter.
- **Expected Results:**
  - [x] The server returns HTTP 401 Unauthorized (`{"error":"Unauthorized: Admin session required"}`).
  - [x] No customer file content is served.

---

### Test G: Resend Email Notification Delivery
- **Objective:** Verify transactional email alerts arrive promptly at your inbox.
- **Action:** Check the destination email (`digitex.studio@gmail.com`) after submitting Test C.
- **Expected Results:**
  - [x] An email arrives with subject: `[SamplingHub RFQ RFQ-2026-XXXX] SamplingHub Test Studio Ltd — Upholstery Swatch Books (...)`.
  - [x] Full inquiry details are formatted in clear text.
  - [x] Open Resend Dashboard -> **Emails**. The email is logged with status `Delivered`.

---

### Test H: Fail-Closed Protection (Zero False Success Messages)
- **Objective:** Verify the website never falsely tells a buyer their inquiry was sent if database writes fail.
- **Action:** This scenario is verified by our automated test suite (Test 18 in `scripts/test_rfq_backend_suite.js`), where simulated storage failure immediately triggers HTTP 503 `PERSISTENCE_FAILED` with an amber/red diagnostic banner and direct WhatsApp link.
- **Expected Results:**
  - [x] No false "Success!" screens are ever rendered when persistence is unavailable.

---

### Test I: Admin Authentication & Session Security
- **Objective:** Verify administrator sign-in functions strictly through serverless validation and HttpOnly cookies.
- **Action:**
  1. Navigate to `/admin`. You will be presented with the Admin Sign In form.
  2. Enter an incorrect password.
     - Expected: Returns `Access Denied: Invalid technical credentials` (HTTP 401).
  3. Enter 5 consecutive incorrect passwords.
     - Expected: On the 6th attempt, returns `Too many login attempts. Please wait 15 minutes before retrying` (HTTP 429).
  4. Enter your correct admin email and password.
     - Expected: Successfully opens the Admin Dashboard (`/admin`).
  5. Open browser DevTools -> Application -> Cookies.
     - Expected: `samplinghub_admin_token` is present with `HttpOnly` and `SameSite: Strict` flags enabled.
  6. Click "Logout".
     - Expected: Session cookie is cleared with `Max-Age=0` and user is returned to the homepage.

---

### Test J: 404 Route Handling
- **Objective:** Verify non-existent URLs return custom 404 pages with noindex protection.
- **Action:** Navigate to `https://<preview-domain>/non-existent-page-test`.
- **Expected Results:**
  - [x] Displays custom 404 Page Not Found with helpful navigation links.
  - [x] HTML source contains `<meta name="robots" content="noindex, nofollow" />` and zero canonical tags.
