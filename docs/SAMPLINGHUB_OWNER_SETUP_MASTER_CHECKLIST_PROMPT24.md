# SAMPLINGHUB — OWNER SETUP MASTER CHECKLIST (PROMPT 24)

- **Target Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
- **Target Branch:** `release/samplinghub-v2.0-unified`
- **Expected Commit:** `e9adecb`
- **Status:** **ALL INTEGRATION CODE READY — PENDING OWNER CREDENTIAL PROVISIONING**
- **Estimated Total Owner Setup Time:** 45–60 minutes

---

## 1. Executive Roadmap & Sequence

To transition the SamplingHub release candidate from code completion to a verified live deployment, complete the following 4 phases in order:

```mermaid
flowchart TD
    P1[Phase 1: Accounts & Credentials Setup<br>Estimated: 25-30 min] --> P2[Phase 2: Vercel Preview Configuration<br>Estimated: 10 min]
    P2 --> P3[Phase 3: Preview Acceptance Testing<br>Estimated: 15-20 min]
    P3 --> P4[Phase 4: Fast-Forward Production Release<br>Zero Downtime]
```

---

## 2. Phase 1: Accounts & Credentials Setup (Estimated: 25–30 min)

### Step 1.1: Supabase Setup (15 min)
*Detailed Guide: [`docs/SAMPLINGHUB_OWNER_SETUP_SUPABASE_PROMPT24.md`](file:///c:/Users/Sanika/Downloads/Sample%20Swatch%20book/docs/SAMPLINGHUB_OWNER_SETUP_SUPABASE_PROMPT24.md)*
- [ ] Create account at [supabase.com](https://supabase.com/).
- [ ] Create new project: `samplinghub-prod` (Region: `ap-south-1 Mumbai`, Plan: Free).
- [ ] Open **SQL Editor**, paste the SQL schema from the guide, and click **Run**.
- [ ] Confirm `public.rfqs`, `public.rfq_attachments`, and `public.notification_logs` appear in **Table Editor**.
- [ ] Open **Storage**, create private bucket: `rfq-attachments` (Public switch: **OFF**, 25 MB limit).
- [ ] In **Project Settings -> API**, copy:
  - `SUPABASE_URL`
  - `SUPABASE_SERVICE_ROLE_KEY` *(the secret key, NOT the anon key)*.

### Step 1.2: Resend Setup (10 min)
*Detailed Guide: [`docs/SAMPLINGHUB_OWNER_SETUP_RESEND_PROMPT24.md`](file:///c:/Users/Sanika/Downloads/Sample%20Swatch%20book/docs/SAMPLINGHUB_OWNER_SETUP_RESEND_PROMPT24.md)*
- [ ] Create account at [resend.com](https://resend.com/).
- [ ] Add sending domain: `samplinghub.world` (or subdomain `notifications.samplinghub.world`).
- [ ] Add the 3 DNS records (DKIM, SPF, DMARC) at your domain registrar.  
  *(CRITICAL: Do NOT delete your existing MX or email records!)*
- [ ] Click **Verify DNS Records** in Resend until status shows green **Verified**.
- [ ] Go to **API Keys**, click **Create API Key**, and copy:
  - `RESEND_API_KEY` (`re_...`).

### Step 1.3: Safe Local Admin Credential Generation (5 min)
*Detailed Guide: [`docs/SAMPLINGHUB_ADMIN_CREDENTIAL_FORMAT_PROMPT24.md`](file:///c:/Users/Sanika/Downloads/Sample%20Swatch%20book/docs/SAMPLINGHUB_ADMIN_CREDENTIAL_FORMAT_PROMPT24.md)*
- [ ] Open your local terminal (PowerShell or Bash) on your computer.
- [ ] Run the offline script from the guide to generate:
  - `ADMIN_SESSION_SECRET` (64-character random string).
  - `ADMIN_PASSWORD_HASH` (64-character SHA-256 hash of `admin_email:admin_password`).
  *(CRITICAL: Never paste your password into ChatGPT, Antigravity prompts, or online tools!)*

---

## 3. Phase 2: Vercel Preview Configuration (Estimated: 10 min)

*Detailed Guide: [`docs/SAMPLINGHUB_OWNER_SETUP_VERCEL_PROMPT24.md`](file:///c:/Users/Sanika/Downloads/Sample%20Swatch%20book/docs/SAMPLINGHUB_OWNER_SETUP_VERCEL_PROMPT24.md)*

1. Log into [vercel.com](https://vercel.com/) -> Select project -> **Settings** -> **Environment Variables**.
2. Add the 6 variables for the **"Preview"** environment:
   - [ ] `SUPABASE_URL` = `https://<project-ref>.supabase.co`
   - [ ] `SUPABASE_SERVICE_ROLE_KEY` = `<secret-service-role-key>`
   - [ ] `RESEND_API_KEY` = `re_<your-key>`
   - [ ] `ADMIN_NOTIFICATION_EMAIL` = `digitex.studio@gmail.com`
   - [ ] `ADMIN_SESSION_SECRET` = `<your-generated-session-secret>`
   - [ ] `ADMIN_PASSWORD_HASH` = `<your-generated-password-hash>`
3. Trigger a Preview build by deploying the branch `release/samplinghub-v2.0-unified` (or clicking **Redeploy** on the latest preview deployment).

---

## 4. Phase 3: Preview Acceptance Testing (Estimated: 15–20 min)

*Detailed Guide: [`docs/SAMPLINGHUB_PREVIEW_ACCEPTANCE_TEST_PLAN_PROMPT24.md`](file:///c:/Users/Sanika/Downloads/Sample%20Swatch%20book/docs/SAMPLINGHUB_PREVIEW_ACCEPTANCE_TEST_PLAN_PROMPT24.md)*

Open the unique Vercel Preview URL provided in your deployment:
- [ ] **Test 1 (Public Routes):** Confirm homepage, product pages, and legal pages load with unique titles and no console errors.
- [ ] **Test 2 (Redirect):** Type `/gallery` in the browser address bar and verify it redirects to `/portfolio`.
- [ ] **Test 3 (Live RFQ Submission):** Submit a test inquiry on `/contact`. Verify green confirmation screen with tracking reference ID (e.g., `RFQ-2026-XXXX`).
- [ ] **Test 4 (Database Record):** Open Supabase -> `rfqs` table. Verify your test submission appears in the table.
- [ ] **Test 5 (Email Notification):** Check `digitex.studio@gmail.com`. Verify email notification arrived with inquiry specs.
- [ ] **Test 6 (Attachment Test):** Submit an RFQ with a test sample photo. Verify file appears in private Supabase bucket `rfq-attachments`.
- [ ] **Test 7 (Admin Sign In):** Visit `/admin`. Enter your admin email and password. Verify Admin Dashboard opens and displays the new RFQ.
- [ ] **Test 8 (Admin Logout):** Click Logout. Verify cookie is destroyed and screen returns to homepage.

---

## 5. Phase 4: Production Release

Once Phase 3 is 100% verified:
1. In Vercel Project Settings -> **Environment Variables**, check the **"Production"** box for the same 6 variables.
2. Fast-forward merge `release/samplinghub-v2.0-unified` into `main`:
   ```bash
   git checkout main
   git merge release/samplinghub-v2.0-unified --ff-only
   git push origin main
   ```
3. Vercel automatically deploys to live production: **`https://www.samplinghub.world/`**.
4. Production release is complete, hardened, and verified with zero downtime.
