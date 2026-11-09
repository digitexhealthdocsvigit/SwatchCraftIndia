# SAMPLINGHUB — LIVE ACCEPTANCE TEST PLAN & VALIDATION SUITE

**Target System:** SamplingHub B2B RFQ, Storage & Notification Backend  
**Target Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`  
**Dedicated Branch:** `fix/samplinghub-rfq-persistence`  
**Date:** November 9, 2026  
**Status:** **TEST SPECIFICATION COMPLETE — SEPARATING SIMULATED VS. LIVE PROVIDER TESTS**

---

## 1. Objective & Scope

This acceptance test plan defines the validation procedures required to verify that the SamplingHub platform achieves durable lead capture, genuine video/photo attachment persistence, and reliable notifications under real production conditions.

Tests are explicitly split into two categories:
1. **Tier A — Automated In-Memory / Simulated Tests:** Can be executed immediately without network credentials in developer environments.
2. **Tier B — Genuine Provider-Connected Acceptance Tests:** Executed after the repository owner provisions live Supabase and Resend credentials.

---

## 2. Test Execution Matrix

| Test ID | Test Scenario | Category | Verification Method | Pass Criteria |
| :--- | :--- | :--- | :--- | :--- |
| **TEST-01** | Standard RFQ Persistence | Tier A & B | `POST /api/rfq/submit` | HTTP 201; Row in `public.rfqs` with `reference_id` |
| **TEST-02** | Contact Form Lead Capture | Tier A & B | `POST /api/rfq/submit` | HTTP 201; Source tagged as `'Contact Form'` |
| **TEST-03** | Catalogue Download Capture | Tier A & B | `LeadCaptureModal.tsx` | HTTP 201; Source tagged as `'Catalog Download'` |
| **TEST-04** | Swatch Macro Photo Upload | Tier A & B | `POST /api/rfq/upload` | HTTP 200; Binary in bucket `rfq-attachments` |
| **TEST-05** | Swatch Flip Video Upload | Tier A & B | `POST /api/rfq/upload` | HTTP 200; MP4 in bucket `rfq-attachments` |
| **TEST-06** | Admin Attachment Retrieval | Tier A & B | `GET /api/admin/attachments` | HTTP 200; Streamed binary matches uploaded file |
| **TEST-07** | Resend Lead Notification | Tier B (Live) | `POST /api/rfq/submit` | Email delivered to `digitex.studio@gmail.com` |
| **TEST-08** | Missing Supabase Credentials | Tier A & B | Unset `SUPABASE_URL` in Prod | **HTTP 503 Fail-Closed**; Zero false success messages |
| **TEST-09** | Database Outage Recovery | Tier B (Live) | Pause Supabase instance | **HTTP 503 Fail-Closed**; Honest error message |
| **TEST-10** | Object Storage Outage | Tier B (Live) | Corrupt storage bucket name | **HTTP 503 Fail-Closed** on upload; Form intact |
| **TEST-11** | Email Service Outage Isolation | Tier A & B | Invalid Resend API Key | **HTTP 201 Success**; RFQ persists; Alert logged as failed |

---

## 3. Tier A: Simulated Acceptance Test Procedures (Automated)

The automated script [`scripts/test_rfq_backend_suite.js`](file:///c:/Users/Sanika/Downloads/Sample%20Swatch%20book/scripts/test_rfq_backend_suite.js) executes 50 assertions across all core backend interfaces.

### Execution Command:
```bash
npx tsx scripts/test_rfq_backend_suite.js
```

### Verified Coverage:
1. **Validation Boundaries:** Empty fields and invalid email strings rejected with HTTP 400.
2. **Binary Attachments:** JPEG, PNG, and MP4 accepted; dangerous extensions (`.exe`, `.svg`, `.sh`, `.php`) rejected with HTTP 400.
3. **Size Limit:** Payloads exceeding 25 MB rejected with HTTP 400.
4. **Access Control:** `GET /api/admin/attachments` strictly rejects unauthenticated calls with HTTP 401; allows valid HMAC admin tokens with HTTP 200.
5. **Fail-Closed Gate:** Setting `STRICT_PERSISTENCE=true` without Supabase credentials immediately fails closed with HTTP 503 (`PERSISTENCE_FAILED`), preventing any unpersisted lead from returning a false success code.
6. **Email Isolation:** Simulating email provider failure does not break or roll back RFQ creation.

---

## 4. Tier B: Genuine Provider-Connected Acceptance Procedures

Execute these steps on the Vercel Preview or staging deployment after configuring `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, and `RESEND_API_KEY`.

### 4.1 Procedure 1: End-to-End RFQ Submission with Photo & Video
1. Open `https://<preview-deployment>.vercel.app/contact`.
2. Fill in the form:
   - **Full Name:** Elena Rostova
   - **Company:** Milano Textile Export SpA
   - **Email:** elena@milanotextile.it
   - **Product:** Upholstery Swatch Books
   - **Quantity:** 300 Units
   - **Market:** European Union (Italy)
3. Attach one fabric photo (`.jpg`) and record or attach a short 10-second fabric video (`.mp4`).
4. Submit the form.
5. **Verification Checklist:**
   - [ ] Customer sees `RFQ Received Successfully!` with a live `Tracking Ref: RFQ-2026-XXXX`.
   - [ ] In Supabase Table Editor $\to$ `rfqs`, row exists with `company_name = 'Milano Textile Export SpA'`.
   - [ ] In Supabase Table Editor $\to$ `rfq_attachments`, two records exist with `file_type IN ('image', 'video')`.
   - [ ] In Supabase Storage $\to$ `rfq-attachments`, two binary files exist under `attachments/`.
   - [ ] In Gmail (`digitex.studio@gmail.com`), notification email arrives with subject matching `[SamplingHub RFQ RFQ-2026-XXXX]`.

### 4.2 Procedure 2: Catalogue Download Lead Capture
1. Open the homepage or products page on the Preview URL.
2. Click **"Download Technical Specs"** on any swatch product card.
3. In `LeadCaptureModal`, enter:
   - **Company:** Nordic Drapery Design AB
   - **Work Email:** procurement@nordicdrapery.se
4. Click **"Download Brief & Specs"**.
5. **Verification Checklist:**
   - [ ] Text file `samplinghub-*-spec-sheet.txt` downloads immediately.
   - [ ] Inside the text file, the reference ID matches the generated RFQ ID.
   - [ ] In Supabase Table Editor $\to$ `rfqs`, row is recorded with `source = 'Catalog Download'`.

### 4.3 Procedure 3: Admin Console Attachment Streaming
1. Open `https://<preview-deployment>.vercel.app/admin`.
2. Log in using your admin session credentials.
3. Under **Inquiries**, select Elena Rostova's RFQ.
4. Under **Attached Client References**, click **"View Photo"**.
   - [ ] High-resolution fabric swatch photo opens in browser tab with correct `Content-Type: image/jpeg`.
5. Click **"Stream Video"**.
   - [ ] Video playback begins seamlessly in browser with correct `Content-Type: video/mp4`.
6. Log out. Attempt to open the attachment URL directly in an incognito window.
   - [ ] Request is rejected with **HTTP 401 Unauthorized**.

### 4.4 Procedure 4: Production Fail-Closed Boundary Test
1. Temporarily unset `SUPABASE_URL` in Vercel Preview environment settings.
2. Submit an RFQ on `/contact`.
3. **Verification Checklist:**
   - [ ] Form submission halts immediately.
   - [ ] Error banner displays: `Inquiry Transmission Unsuccessful: Database service temporarily unavailable. Your inquiry could not be permanently recorded.`
   - [ ] Direct WhatsApp button appears with prefilled details.
   - [ ] Browser `localStorage` does **not** generate a fake success record.
   - [ ] Zero unpersisted inquiry confirmations are delivered to the user.

---

## 5. Sign-Off & Release Approval Gate

| Role | Sign-Off Item | Verification Date | Signature |
| :--- | :--- | :--- | :--- |
| **Technical Auditor** | 50 Automated Unit & Integration Tests Passed | November 9, 2026 | Antigravity AI |
| **Lead Developer** | Fail-Closed Architecture & Code Hardening | November 9, 2026 | Verified in `c824e3e` |
| **Repository Owner** | Supabase Project & RLS Policies Applied | *Pending Owner* | ____________________ |
| **Repository Owner** | Resend Domain DNS Verified | *Pending Owner* | ____________________ |
| **Repository Owner** | Live Preview Test Submission Passed | *Pending Owner* | ____________________ |
