# SAMPLINGHUB — SUPABASE OWNER SETUP & PROVISIONING GUIDE

**Target Service:** Supabase (PostgreSQL 15+ & Supabase Storage)  
**Target Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`  
**Dedicated Branch:** `fix/samplinghub-rfq-persistence`  
**Date:** November 9, 2026  
**Audience:** Repository Owner / Lead Administrator  

---

## 1. Overview & Cost Model

SamplingHub uses **Supabase** to provide:
1. Relational database persistence for B2B RFQs, catalog downloads, and contact submissions (`public.rfqs`).
2. Relational attachment tracking (`public.rfq_attachments`).
3. Private, authenticated object storage for buyer fabric swatches and video references (`rfq-attachments` bucket).
4. Transactional notification logs (`public.notification_logs`).

### Expected Monthly Cost: **$0.00 / month (Free Tier)**
- **PostgreSQL Database:** 500 MB included (SamplingHub needs ~2 MB for ~500 leads/mo).
- **Object Storage:** 1.0 GB included (SamplingHub needs ~250 MB/mo for ~50 active attachments).
- **Bandwidth:** 2 GB/month egress included.

---

## 2. Step 1: Create a Supabase Project

1. Navigate to [https://supabase.com](https://supabase.com) and sign in (or sign up using GitHub / email).
2. Click **"New Project"**.
3. Select your organization.
4. Configure project settings:
   - **Name:** `samplinghub-prod` (or `samplinghub-preview`)
   - **Database Password:** Generate a strong, secure password and store it safely in your password manager.
   - **Pricing Plan:** **Free ($0/month)**

---

## 3. Step 2: Select Project Region

Select the hosting region closest to SamplingHub's export logistics center and primary buyer base:
- **Recommended Primary Region:** **South Asia (Mumbai) - `ap-south-1`**  
  *Optimal for lowest latency to Thane-Bhiwandi operations and Asian trade routes.*
- **Alternative Region:** **Europe (Frankfurt) - `eu-central-1`** or **US East (N. Virginia) - `us-east-1`** if your primary traffic is European/US buyers.

Click **"Create new project"** and wait ~2 minutes for the database cluster to initialize.

---

## 4. Step 3 & 4: Apply Database Schema & Migrations

1. In your Supabase Project dashboard, open the **SQL Editor** from the left navigation bar (icon `>_`).
2. Click **"New query"**.
3. Copy and paste the complete SQL script below:

```sql
-- =============================================================================
-- SAMPLINGHUB PRODUCTION DATABASE SCHEMA MIGRATION 001
-- Idempotent, transaction-safe schema for B2B RFQ persistence & media attachments
-- =============================================================================

BEGIN;

-- 1. Create RFQs Table
CREATE TABLE IF NOT EXISTS public.rfqs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_id VARCHAR(32) UNIQUE NOT NULL,
    full_name VARCHAR(255) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(64),
    product_category VARCHAR(128) NOT NULL,
    quantity VARCHAR(128) NOT NULL,
    destination_country VARCHAR(128) NOT NULL DEFAULT 'International Export',
    specifications TEXT,
    source VARCHAR(64) NOT NULL DEFAULT 'Website RFQ Form',
    status VARCHAR(32) NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Under Review', 'Qualified', 'Quotation Sent', 'Won', 'Lost')),
    estimated_value_usd NUMERIC(10, 2),
    internal_notes TEXT[] NOT NULL DEFAULT '{}',
    partner_assigned VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Create RFQ Attachments Table
CREATE TABLE IF NOT EXISTS public.rfq_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rfq_id UUID NOT NULL REFERENCES public.rfqs(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(32) NOT NULL CHECK (file_type IN ('image', 'video')),
    mime_type VARCHAR(128) NOT NULL,
    file_size_bytes BIGINT NOT NULL CHECK (file_size_bytes > 0 AND file_size_bytes <= 26214400),
    storage_bucket VARCHAR(64) NOT NULL DEFAULT 'rfq-attachments',
    storage_path TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Create Notification Logs Table
CREATE TABLE IF NOT EXISTS public.notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rfq_id UUID REFERENCES public.rfqs(id) ON DELETE SET NULL,
    channel VARCHAR(32) NOT NULL DEFAULT 'email',
    recipient VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL CHECK (status IN ('sent', 'failed')),
    provider_response JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Create Performance Indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_rfqs_reference_id ON public.rfqs(reference_id);
CREATE INDEX IF NOT EXISTS idx_rfqs_created_at_desc ON public.rfqs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rfqs_status ON public.rfqs(status);
CREATE INDEX IF NOT EXISTS idx_rfqs_email ON public.rfqs(email);
CREATE INDEX IF NOT EXISTS idx_rfq_attachments_rfq_id ON public.rfq_attachments(rfq_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_rfq_id ON public.notification_logs(rfq_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_created_at ON public.notification_logs(created_at DESC);

-- 5. Trigger for updated_at
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS set_rfqs_updated_at ON public.rfqs;
CREATE TRIGGER set_rfqs_updated_at
BEFORE UPDATE ON public.rfqs
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- 6. Enable Row Level Security (RLS)
ALTER TABLE public.rfqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rfq_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- 7. Define RLS Policies
DROP POLICY IF EXISTS "Allow public anonymous RFQ submission" ON public.rfqs;
CREATE POLICY "Allow public anonymous RFQ submission" 
    ON public.rfqs FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow public anonymous attachment registration" ON public.rfq_attachments;
CREATE POLICY "Allow public anonymous attachment registration" 
    ON public.rfq_attachments FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Allow service role full access on rfqs" ON public.rfqs;
CREATE POLICY "Allow service role full access on rfqs" 
    ON public.rfqs FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow service role full access on attachments" ON public.rfq_attachments;
CREATE POLICY "Allow service role full access on attachments" 
    ON public.rfq_attachments FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "Allow service role full access on notification_logs" ON public.notification_logs;
CREATE POLICY "Allow service role full access on notification_logs" 
    ON public.notification_logs FOR ALL TO service_role USING (true) WITH CHECK (true);

COMMIT;
```

4. Click **"Run"** (or press Ctrl+Enter). Confirm that the output displays `Success. No rows returned`.

---

## 5. Step 5: Create the Private Storage Bucket

1. In the Supabase left navigation bar, click on **Storage** (folder icon).
2. Click **"New bucket"**.
3. Configure the bucket settings:
   - **Bucket Name:** `rfq-attachments` *(must match exactly)*
   - **Public bucket:** **OFF (Toggle to DISABLED / PRIVATE)**
   - **File size limit:** `25 MB` (or leave empty and let backend enforce 26,214,400 bytes)
   - **Allowed MIME types:** `image/jpeg, image/png, image/webp, video/mp4, video/webm, video/quicktime`
4. Click **"Save bucket"**.

---

## 6. Step 6: Apply Storage Access Policies

1. Inside Storage, select **"Policies"** from the secondary menu.
2. Under the `rfq-attachments` bucket, verify that **Public Access** is disabled.
3. Because the SamplingHub backend accesses Supabase using the server-side `service_role` key, the service role bypasses RLS and has full administrative read/write access to the bucket.
4. Direct client-side reads are blocked, ensuring buyer fabric samples, proprietary swatches, and private videos are never accessible without administrator authentication.

---

## 7. Step 7: Locate Server-Side Credentials

In your Supabase project dashboard:
1. Navigate to **Project Settings** (gear icon) $\to$ **API**.
2. Locate the following two configuration values:
   - **Project URL:** Formatted like `https://abcdefghijklm.supabase.co`.
   - **`service_role` secret key:** Under **Project API keys**, click "Reveal" next to `service_role` (Secret).  
     *(Do NOT use the public `anon` key. The serverless functions require the `service_role` key to bypass RLS for administrative operations).*

---

## 8. Step 8: Configure Vercel Environment Variables

1. Log in to [https://vercel.com](https://vercel.com) and open the **SamplingHub / SwatchCraftIndia** project.
2. Navigate to **Settings** $\to$ **Environment Variables**.
3. Add the following variables (apply to **Preview** and **Production** environments):

| Environment Variable Name | Target Value Description |
| :--- | :--- |
| `SUPABASE_URL` | Your Project URL (`https://xyz.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Your `service_role` secret key |

> [!CAUTION]
> **Security Protocol:** Never commit these values to Git, and never paste them into chat or issues.

---

## 9. Step 9: Running a Test Submission on Vercel Preview

1. Deploy the branch `fix/samplinghub-rfq-persistence` to a Vercel Preview environment (or run locally with the environment variables exported).
2. Open the `/contact` page on the Preview deployment.
3. Fill in a test submission:
   - **Name:** Verification Test
   - **Company:** Digitex Testing Studio
   - **Email:** your-email@example.com
   - **Attach:** A small sample JPEG photo (< 2 MB) or 10-second test video.
4. Click **"Submit Technical RFQ"**.
5. Confirm that the confirmation card displays:
   - `RFQ Received Successfully!`
   - A genuine reference ID formatted like `RFQ-2026-XXXX`.

---

## 10. Step 10: Verifying Database Records & Admin Media Retrieval

1. In Supabase, open **Table Editor** $\to$ `rfqs`.
   - Verify that your test row is present with `reference_id`, `company_name`, and `status = 'New'`.
2. Open **Table Editor** $\to$ `rfq_attachments`.
   - Verify that the attachment record exists and is linked via `rfq_id`.
3. Open **Storage** $\to$ `rfq-attachments`.
   - Verify that the uploaded file exists under `attachments/att-...`.
4. Open the SamplingHub Admin Console at `/admin`.
   - Log in using your administrator credentials.
   - Click on the new test RFQ under the inquiries list.
   - Click **"View Photo"** or **"Stream Video"**.
   - Verify that the authenticated stream opens correctly in your browser.
