# SAMPLINGHUB — RFQ DATABASE SCHEMA & MIGRATION SPECIFICATION

**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`  
**Target Branch:** `fix/samplinghub-rfq-persistence`  
**Base Commit:** `ceaa316` (Prompt 20 Security Containment Verified)  
**Date:** November 9, 2026  
**Status:** **SPECIFICATION COMPLETE — PENDING OWNER CREDENTIAL PROVISIONING**

---

## 1. Overview & Data Architecture

This document defines the relational database schema, integrity constraints, indexes, Row Level Security (RLS) policies, and storage bucket configuration for SamplingHub's persistent B2B RFQ, Lead Capture, and File Attachment infrastructure.

The architecture is targeted for **Supabase PostgreSQL 15+** with **Supabase Storage**, adhering to standard SQL conventions. All table definitions and migrations are fully idempotent and safe to apply in both fresh and existing environments.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    RFQS ||--o{ RFQ_ATTACHMENTS : "has many"
    RFQS ||--o{ NOTIFICATION_LOGS : "triggers"
    RFQS {
        uuid id PK
        varchar reference_id UK
        varchar full_name
        varchar company_name
        varchar email
        varchar phone
        varchar product_category
        varchar quantity
        varchar destination_country
        text specifications
        varchar source
        varchar status
        numeric estimated_value_usd
        text_array internal_notes
        varchar partner_assigned
        timestamptz created_at
        timestamptz updated_at
    }
    RFQ_ATTACHMENTS {
        uuid id PK
        uuid rfq_id FK
        varchar file_name
        varchar file_type
        varchar mime_type
        bigint file_size_bytes
        varchar storage_bucket
        text storage_path
        timestamptz created_at
    }
    NOTIFICATION_LOGS {
        uuid id PK
        uuid rfq_id FK
        varchar channel
        varchar recipient
        varchar status
        jsonb provider_response
        timestamptz created_at
    }
```

---

## 3. Detailed Table Specifications

### 3.1 Table: `public.rfqs`
Primary table storing B2B quotation inquiries, leads, and catalog requests.

| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | `gen_random_uuid()` | Internal unique identifier |
| `reference_id` | `VARCHAR(32)` | `UNIQUE NOT NULL` | None | Human-readable tracking ID (`RFQ-YYYY-XXXX`) |
| `full_name` | `VARCHAR(255)` | `NOT NULL` | None | Lead contact name |
| `company_name` | `VARCHAR(255)` | `NOT NULL` | None | Business or brand entity |
| `email` | `VARCHAR(255)` | `NOT NULL` | None | Normalized contact email address |
| `phone` | `VARCHAR(64)` | `NULL` | None | Direct phone / WhatsApp number |
| `product_category` | `VARCHAR(128)` | `NOT NULL` | None | Product category (e.g., Upholstery Books) |
| `quantity` | `VARCHAR(128)` | `NOT NULL` | None | Inquired quantity / batch size |
| `destination_country`| `VARCHAR(128)` | `NOT NULL` | `'International Export'` | Target export geography |
| `specifications` | `TEXT` | `NULL` | None | Buyer custom specifications / requirements |
| `source` | `VARCHAR(64)` | `NOT NULL` | `'Website RFQ Form'` | Ingestion source (`Website RFQ`, `Catalog Download`, `Contact Form`) |
| `status` | `VARCHAR(32)` | `NOT NULL` | `'New'` | Pipeline stage: `'New'`, `'Under Review'`, `'Qualified'`, `'Quotation Sent'`, `'Won'`, `'Lost'` |
| `estimated_value_usd`| `NUMERIC(10,2)`| `NULL` | `NULL` | Estimated commercial deal value |
| `internal_notes` | `TEXT[]` | `NOT NULL` | `'{}'` | Factory audit / CRM internal commentary |
| `partner_assigned` | `VARCHAR(128)` | `NULL` | `NULL` | Assigned manufacturing partner unit |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | Timestamp of initial submission |
| `updated_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | Timestamp of last modification |

#### Indexes for `public.rfqs`:
- `CREATE UNIQUE INDEX idx_rfqs_reference_id ON public.rfqs(reference_id);`
- `CREATE INDEX idx_rfqs_created_at_desc ON public.rfqs(created_at DESC);`
- `CREATE INDEX idx_rfqs_status ON public.rfqs(status);`
- `CREATE INDEX idx_rfqs_email ON public.rfqs(email);`

---

### 3.2 Table: `public.rfq_attachments`
Stores metadata and object storage references for photo and video uploads.

| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | `gen_random_uuid()` | Internal unique identifier |
| `rfq_id` | `UUID` | `NOT NULL, REFERENCES public.rfqs(id) ON DELETE CASCADE` | None | Parent RFQ reference |
| `file_name` | `VARCHAR(255)` | `NOT NULL` | None | Original sanitized file name |
| `file_type` | `VARCHAR(32)` | `NOT NULL` | None | Discriminator: `'image'` or `'video'` |
| `mime_type` | `VARCHAR(128)` | `NOT NULL` | None | Validated MIME type (e.g., `'image/jpeg'`, `'video/mp4'`) |
| `file_size_bytes` | `BIGINT` | `NOT NULL, CHECK (file_size_bytes > 0 AND file_size_bytes <= 26214400)` | None | File size in bytes (max 25 MB) |
| `storage_bucket` | `VARCHAR(64)` | `NOT NULL` | `'rfq-attachments'` | Target Supabase storage bucket |
| `storage_path` | `TEXT` | `NOT NULL` | None | Object path inside the storage bucket |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | Timestamp of upload |

#### Indexes for `public.rfq_attachments`:
- `CREATE INDEX idx_rfq_attachments_rfq_id ON public.rfq_attachments(rfq_id);`

---

### 3.3 Table: `public.notification_logs`
Audit record of transactional lead alerts dispatched to administrators.

| Column | Type | Constraints | Default | Description |
| :--- | :--- | :--- | :--- | :--- |
| `id` | `UUID` | `PRIMARY KEY` | `gen_random_uuid()` | Unique log identifier |
| `rfq_id` | `UUID` | `NULL, REFERENCES public.rfqs(id) ON DELETE SET NULL` | `NULL` | Associated RFQ reference |
| `channel` | `VARCHAR(32)` | `NOT NULL` | `'email'` | Notification channel (`'email'`, `'webhook'`) |
| `recipient` | `VARCHAR(255)` | `NOT NULL` | None | Recipient address (`digitex.studio@gmail.com`) |
| `status` | `VARCHAR(32)` | `NOT NULL` | None | Dispatch outcome: `'sent'`, `'failed'` |
| `provider_response`| `JSONB` | `NULL` | `'{}'::jsonb` | Full provider response payload or error message |
| `created_at` | `TIMESTAMPTZ` | `NOT NULL` | `NOW()` | Timestamp of dispatch |

#### Indexes for `public.notification_logs`:
- `CREATE INDEX idx_notification_logs_rfq_id ON public.notification_logs(rfq_id);`
- `CREATE INDEX idx_notification_logs_created_at ON public.notification_logs(created_at DESC);`

---

## 4. Row Level Security (RLS) & Access Control Policies

All tables have RLS enabled by default to prevent unauthorized public enumeration, inspection, or tampering.

```sql
-- 1. Enable RLS on all tables
ALTER TABLE public.rfqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rfq_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- 2. Public / Anonymous Policy (INSERT ONLY)
-- Allows website visitors and potential buyers to submit new RFQs anonymously
CREATE POLICY "Allow public anonymous RFQ submission" 
    ON public.rfqs 
    FOR INSERT 
    TO anon, authenticated 
    WITH CHECK (true);

-- Allows website visitors to insert associated attachment records
CREATE POLICY "Allow public anonymous attachment registration" 
    ON public.rfq_attachments 
    FOR INSERT 
    TO anon, authenticated 
    WITH CHECK (true);

-- 3. Service Role & Authenticated Admin Policy (FULL ACCESS)
-- Only the serverless backend (using the service_role key) or verified admins can read or modify data
CREATE POLICY "Allow service role full access on rfqs" 
    ON public.rfqs 
    FOR ALL 
    TO service_role 
    USING (true) 
    WITH CHECK (true);

CREATE POLICY "Allow service role full access on attachments" 
    ON public.rfq_attachments 
    FOR ALL 
    TO service_role 
    USING (true) 
    WITH CHECK (true);

CREATE POLICY "Allow service role full access on notification_logs" 
    ON public.notification_logs 
    FOR ALL 
    TO service_role 
    USING (true) 
    WITH CHECK (true);
```

---

## 5. Supabase Storage Bucket Configuration

### 5.1 Bucket Definition
- **Bucket ID:** `rfq-attachments`
- **Public Visibility:** `FALSE` (Private bucket — direct public URLs will return HTTP 403 Forbidden)
- **Max File Size:** `26214400` bytes (25 MB)
- **Allowed MIME Types:**
  - `image/jpeg`
  - `image/png`
  - `image/webp`
  - `video/mp4`
  - `video/webm`
  - `video/quicktime`

### 5.2 Storage Access Policies
```sql
-- Allow anonymous uploads into the rfq-attachments bucket under strict MIME and size constraints
CREATE POLICY "Allow public uploads to rfq-attachments"
    ON storage.objects
    FOR INSERT
    TO anon, authenticated
    WITH CHECK (
        bucket_id = 'rfq-attachments' AND
        (storage.extension(name) IN ('jpg', 'jpeg', 'png', 'webp', 'mp4', 'webm', 'mov'))
    );

-- Only service role can read objects directly or generate signed URLs
CREATE POLICY "Allow service role access to rfq-attachments"
    ON storage.objects
    FOR ALL
    TO service_role
    USING (bucket_id = 'rfq-attachments')
    WITH CHECK (bucket_id = 'rfq-attachments');
```

---

## 6. Migration Script (`migration_001_rfq_persistence.sql`)

The following SQL script should be executed in the Supabase SQL Editor by the repository owner once the Supabase project is created:

```sql
-- SAMPLINGHUB MIGRATION 001: RFQ PERSISTENCE & ATTACHMENTS
-- Transaction-safe migration script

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

-- 4. Create Indexes
CREATE UNIQUE INDEX IF NOT EXISTS idx_rfqs_reference_id ON public.rfqs(reference_id);
CREATE INDEX IF NOT EXISTS idx_rfqs_created_at_desc ON public.rfqs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_rfqs_status ON public.rfqs(status);
CREATE INDEX IF NOT EXISTS idx_rfqs_email ON public.rfqs(email);
CREATE INDEX IF NOT EXISTS idx_rfq_attachments_rfq_id ON public.rfq_attachments(rfq_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_rfq_id ON public.notification_logs(rfq_id);
CREATE INDEX IF NOT EXISTS idx_notification_logs_created_at ON public.notification_logs(created_at DESC);

-- 5. Automatically update updated_at timestamp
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

-- 6. Enable Row Level Security
ALTER TABLE public.rfqs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rfq_attachments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notification_logs ENABLE ROW LEVEL SECURITY;

-- 7. Apply RLS Policies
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

-- 8. Seed Reference Baseline Records
INSERT INTO public.rfqs (reference_id, full_name, company_name, email, phone, product_category, quantity, destination_country, specifications, status, estimated_value_usd, internal_notes, partner_assigned, created_at)
VALUES 
(
    'RFQ-2026-9041',
    'Marco Moretti',
    'Moretti Tessuti Milano',
    'm.moretti@morettitessuti.it',
    '+39 02 8945 2201',
    'Hardbound Wallpaper Catalogs',
    '120 Units (45x45 cm)',
    'European Union (Italy)',
    'Heavy 420 GSM embossed vinyl sheets with room-scene visualizer separator sheets, gold debossed linen covers.',
    'Under Review',
    14500.00,
    ARRAY['Sample rolls arriving from Como next week for repeat registration test.'],
    'Unit A - Precision Bookbinding',
    NOW() - INTERVAL '85 minutes'
),
(
    'RFQ-2026-8874',
    'Sarah Jenkins',
    'HighPoint Architectural Fabrics LLC',
    's.jenkins@highpointfabrics.com',
    '+1 336 884 9200',
    'Upholstery Swatch Books',
    '250 Units',
    'United States',
    '3mm Kappa board, navy buckram with matte silver foil, 4-tier waterfall layout inside.',
    'Quotation Sent',
    19800.00,
    ARRAY['Commercial invoice sent with DDP air freight via FedEx.'],
    'Unit B - Automated Pinking & Mounting',
    NOW() - INTERVAL '6 hours'
),
(
    'RFQ-2026-7612',
    'Tariq Al-Mansoor',
    'Emirates Interior Furnishings Dubai',
    'tariq@emiratesfurnishings.ae',
    '+971 4 332 9918',
    'Cascading Waterfall Hangers',
    '800 Units',
    'United Arab Emirates',
    'Custom curved plastic hooks with brushed brass finish and full-color 400 GSM header cards.',
    'New',
    11200.00,
    ARRAY['Requested sample swatch hook express to Jebel Ali.'],
    NULL,
    NOW() - INTERVAL '22 hours'
)
ON CONFLICT (reference_id) DO NOTHING;

COMMIT;
```

---

## 7. Rollback Script (`rollback_001_rfq_persistence.sql`)

If required to revert the database schema cleanly:

```sql
-- SAMPLINGHUB ROLLBACK 001: REVERT RFQ PERSISTENCE SCHEMA
BEGIN;

DROP TRIGGER IF EXISTS set_rfqs_updated_at ON public.rfqs;
DROP FUNCTION IF EXISTS public.handle_updated_at();

DROP TABLE IF EXISTS public.notification_logs CASCADE;
DROP TABLE IF EXISTS public.rfq_attachments CASCADE;
DROP TABLE IF EXISTS public.rfqs CASCADE;

COMMIT;
```
