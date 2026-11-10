# SAMPLINGHUB — OWNER SETUP GUIDE: SUPABASE (PROMPT 24)

- **Target Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
- **Target Branch:** `release/samplinghub-v2.0-unified`
- **Target Audience:** Business Owner / Non-Technical Administrator
- **Estimated Completion Time:** 15–20 minutes
- **Cost:** Free Tier ($0/month on Supabase Free Plan)

---

## 1. What is Supabase and Why Does SamplingHub Need It?

Supabase provides the cloud database and private file vault for SamplingHub:
1. **Durable Database:** When international buyers submit a Request for Quotation (RFQ), their contact details, order specifications, and tracking reference (`RFQ-YYYY-XXXX`) are securely stored in a PostgreSQL database.
2. **Private File Storage:** When buyers attach photographs or 30-second videos of sample books, the files are stored in a private, encrypted storage bucket (`rfq-attachments`) that only authorized administrators can open.

> [!IMPORTANT]
> **Production Fail-Closed Safety Gate:**  
> The website is programmed to **fail closed**. If Supabase is not connected, the website will **refuse to show a fake success confirmation** and will instead show an honest message directing the customer to your direct WhatsApp desk (+91 90049 62871). Connecting Supabase is what allows the website to accept and confirm RFQs automatically.

---

## 2. Step-by-Step Account & Project Setup

### Step 1: Create a Free Supabase Account
1. Open your web browser and navigate to: **[https://supabase.com/](https://supabase.com/)**
2. Click the green **"Start your project"** or **"Sign Up"** button in the top right.
3. Sign up using your business email (`digitex.studio@gmail.com`) or your GitHub account.
4. Verify your email if prompted.

### Step 2: Create a New Organization & Project
1. Once logged into the Supabase Dashboard, click **"New Project"**.
2. If asked to create an organization, enter:
   - **Organization Name:** `SamplingHub` or `Digitex Studio`
   - **Plan:** Select **Free** ($0 / month).
3. In the "Create a new project" window, enter the following exact settings:
   - **Project Name:** `samplinghub-prod` (or `samplinghub-preview`)
   - **Database Password:** Click **"Generate a password"** and immediately **copy and save it** in a password manager or secure note. (You will not need this password often, but keep it safe).
   - **Region:** Select **`ap-south-1 (Mumbai)`** or **`ap-south-2 (Hyderabad)`**  
     *(Selecting the Mumbai region ensures minimal network latency for your team in Thane-Bhiwandi).*
   - **Pricing Plan:** Select **Free Tier**.
4. Click **"Create new project"**.
5. Wait 1–2 minutes while Supabase sets up your dedicated database.

---

## 3. Step 3: Run the SamplingHub Database Tables

Once the project is created, you will install the 3 tables required by the SamplingHub backend:
- `public.rfqs` (stores quote requests)
- `public.rfq_attachments` (stores file metadata)
- `public.notification_logs` (stores email dispatch logs)

### How to Run the SQL Script:
1. In the left-hand navigation sidebar of Supabase, click on the **SQL Editor** icon (it looks like `>_` or a terminal icon).
2. Click **"+ New query"** at the top.
3. Copy the **exact SQL script below** and paste it into the editor box:

```sql
-- ====================================================================
-- SAMPLINGHUB RELATIONAL RFQ DATABASE SCHEMA (SUPABASE POSTGRESQL)
-- ====================================================================

-- 1. Create RFQ Table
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
    status VARCHAR(32) NOT NULL DEFAULT 'New',
    estimated_value_usd NUMERIC(10,2),
    internal_notes TEXT[] NOT NULL DEFAULT '{}',
    partner_assigned VARCHAR(128),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for lightning-fast queries
CREATE UNIQUE INDEX IF NOT EXISTS idx_rfqs_reference_id ON public.rfqs(reference_id);
CREATE INDEX IF NOT EXISTS idx_rfqs_created_at_desc ON public.rfqs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rfqs_status ON public.rfqs(status);
CREATE INDEX IF NOT EXISTS idx_rfqs_email ON public.rfqs(email);

-- 2. Create RFQ Attachments Table
CREATE TABLE IF NOT EXISTS public.rfq_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rfq_id UUID REFERENCES public.rfqs(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(32) NOT NULL,
    mime_type VARCHAR(128) NOT NULL,
    file_size_bytes BIGINT NOT NULL,
    storage_bucket VARCHAR(64) NOT NULL DEFAULT 'rfq-attachments',
    storage_path TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_attachments_rfq_id ON public.rfq_attachments(rfq_id);

-- 3. Create Notification Logs Table
CREATE TABLE IF NOT EXISTS public.notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rfq_id UUID REFERENCES public.rfqs(id) ON DELETE SET NULL,
    channel VARCHAR(32) NOT NULL,
    recipient VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL,
    provider_response JSONB DEFAULT '{}'::jsonb,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON public.notification_logs(created_at DESC);

-- 4. Enable Row Level Security (RLS)
ALTER TABLE public.rfqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rfq_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- Note: The serverless backend uses the service_role key to insert and read records,
-- bypassing RLS. Direct anonymous public browser queries are blocked by default.
```

4. Click the green **"Run"** button in the bottom right corner (or press `Ctrl + Enter`).
5. You should see a message saying **"Success. No rows returned"**.

### Verify Table Creation:
1. In the left-hand navigation sidebar, click on **Table Editor** (it looks like a small table grid).
2. Confirm you see the three tables listed:
   - `rfqs`
   - `rfq_attachments`
   - `notification_logs`

---

## 4. Step 4: Create the Private Storage Bucket (`rfq-attachments`)

When buyers submit reference photos or video recordings of existing fabric books, the files are uploaded directly to a secure storage bucket.

1. In the left-hand navigation sidebar, click on **Storage** (it looks like a bucket / folder icon).
2. Click the **"New bucket"** button.
3. Configure the bucket settings **exactly as follows**:
   - **Bucket Name:** `rfq-attachments`  
     *(Must be all lowercase and hyphenated exactly like this. Do not name it anything else, as the serverless code looks for this exact bucket name).*
   - **Public bucket:** **TOGGLE OFF (Disabled / Private)**  
     *(CRITICAL: Keep this switch OFF. Customer fabric designs, prototype drawings, and specifications must remain private and accessible only by you in the Admin Console).*
   - **Upload file size limit:** Enter `25` and select **MB** (or `26214400` bytes).
   - **Allowed MIME types:** Leave blank to allow standard photos/videos, or enter:  
     `image/jpeg, image/png, image/webp, video/mp4, video/webm, video/quicktime`
4. Click **"Save bucket"**.
5. You will see `rfq-attachments` appear with a **Lock icon** confirming it is private.

---

## 5. Step 5: Copy Your Two API Keys for Vercel

To connect the website to your new Supabase project, you need two pieces of connection information:
1. **`SUPABASE_URL`**
2. **`SUPABASE_SERVICE_ROLE_KEY`**

### Where to Find Them in Supabase:
1. In the left-hand navigation sidebar, click on the **Gear icon (Project Settings)** at the very bottom.
2. In the Settings sub-menu, click on **"API"**.
3. Under the **"Project URL"** section:
   - Look for **URL**. It looks like: `https://abcdefghijklmnopqrst.supabase.co`
   - Click the **"Copy"** button next to it.
   - Save this value as your **`SUPABASE_URL`**.
4. Under the **"Project API keys"** section:
   - You will see two keys:
     1. `anon` `public` — *Do NOT use this one for the backend.*
     2. `service_role` `secret` — **THIS IS THE ONE YOU NEED.**
   - Click the **"Reveal"** button next to `service_role` `secret`.
   - Click **"Copy"**.
   - Save this value as your **`SUPABASE_SERVICE_ROLE_KEY`**.

> [!CAUTION]
> **API KEY SECURITY RULE:**  
> The `service_role` key grants administrative access to read and write records in your database.
> - **DO NOT** post this key in public chats, GitHub, or emails.
> - **DO NOT** put this key in any frontend code or website files.
> - **ONLY** paste this key into your secure **Vercel Project Settings -> Environment Variables** (detailed in the Vercel Setup Guide).
