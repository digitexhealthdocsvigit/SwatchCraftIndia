# SAMPLINGHUB — RFQ BACKEND & FILE STORAGE ARCHITECTURE EVALUATION

**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`  
**Dedicated Branch:** `fix/samplinghub-rfq-persistence`  
**Base Commit:** `ceaa316` (Prompt 20 Security Containment Verified)  
**Date:** November 9, 2026  
**Status:** **ARCHITECTURE RECOMMENDATION PREPARED — PENDING OWNER APPROVAL**

---

## 1. Executive Summary

The SamplingHub platform currently experiences critical architectural vulnerabilities in its lead capture and RFQ pipeline:
1. **RFQ Storage Ephemerality (`api/_lib/store.ts`):** RFQs are written to an in-memory array and dumped to `/tmp/samplinghub_rfqs.json`. On serverless platforms like Vercel, `/tmp` storage is ephemeral and is wiped across container cold starts, resulting in permanent lead loss.
2. **Client-Side Notification Dependency (`hooks/useRFQ.ts`):** Relies on FormSubmit AJAX as a third-party frontend proxy, which fails silently on network or CORS restrictions and defaults to browser `localStorage`.
3. **Binary File Discard (`components/VideoPhotoRFQ.tsx`):** Users can select or record videos (up to 30s) and capture photos of fabric swatches, but only metadata (`name`, `sizeFormatted`) is forwarded; the actual binary bytes are completely discarded.
4. **Catalogue Download Coupling (`components/LeadCaptureModal.tsx`):** Triggers client-side text generation with legacy static price and MOQ wording without verifying backend persistence.

This document evaluates three architectural options to achieve durable RFQ persistence, secure binary attachment uploads, and dependable server-side email notifications.

---

## 2. Comparative Architecture Evaluation

| Criteria | Option 1: Supabase (PostgreSQL + Storage) [RECOMMENDED] | Option 2: Upstash Redis + Cloudinary / S3 | Option 3: Vercel Postgres + Vercel Blob |
| :--- | :--- | :--- | :--- |
| **Relational Integrity** | **Excellent (PostgreSQL):** Relational tables with foreign keys (`rfqs` -> `rfq_attachments` -> `rfq_audit_log`). | **Moderate (Key-Value/JSON):** Complex Lua indexing required for status filtering, pagination, and relational joins. | **Excellent (PostgreSQL):** Relational schema; native Vercel integration. |
| **Binary Attachment Storage** | **Built-in S3-compatible Object Storage:** Handles photos and videos up to 50 MB (free tier). Signed URLs & RLS policies out of the box. | **Requires 2 separate vendors:** Upstash for Redis + AWS S3 / Cloudinary for binary files. | **Vercel Blob:** Integrated blob store, supports direct client-to-blob uploads. |
| **Free-Tier Limits** | **Generous Free Tier:** 500 MB database, 1 GB file storage, 50,000 monthly active users. | **Upstash:** 10,000 commands/day free. Storage provider costs extra. | **Vercel Hobby:** 256 MB Postgres, 1 GB Blob storage. |
| **Estimated Monthly / Annual Cost** | **$0 / month** ($0 / year) on Free tier; $25 / month if scaling beyond 1 GB storage. | **$0–$15 / month** ($0–$180 / year) across Redis + S3. | **$0 / month** on Hobby tier; $20 / month on Pro. |
| **Security & Access Control** | **Row Level Security (RLS):** Attachments and RFQs secured by granular SQL policies and service-role keys. | **Application-level auth:** Security logic must be manually maintained in serverless functions. | **Token-gated:** Vercel Blob tokens manage upload permissions. |
| **Vercel Compatibility** | **100% Serverless Compatible:** Standard HTTP/REST and JS client (`@supabase/supabase-js`). Zero connection pooling issues via pgBouncer/Supabase HTTP. | **100% Serverless Compatible:** Upstash REST client runs over HTTP. | **Native:** Seamless Vercel deployment. |
| **Integration Complexity** | **Low:** Unified SDK for database, file storage, and authentication. Single dashboard for the owner. | **High:** Multiple SDKs, dual provider credentials, separate billing accounts. | **Moderate:** Two separate Vercel products; vendor lock-in to Vercel ecosystem. |

### Evaluation Verdict:
**Option 1 (Supabase PostgreSQL + Supabase Storage + Resend Email Notifications)** is the cleanest, most maintainable, and most cost-effective architecture for SamplingHub. It consolidates relational lead data and large video/photo attachments into a single managed platform with zero monthly infrastructure cost on the free tier.

---

## 3. Recommended Architecture: Supabase + Server-Side Notifications

```mermaid
sequenceDiagram
    autonumber
    actor Customer as B2B Buyer / Exporter
    participant Web as SamplingHub Client (Vite React)
    participant API as Vercel Serverless Function (/api/rfq/submit)
    participant DB as Supabase PostgreSQL
    participant Storage as Supabase Storage (rfq-attachments bucket)
    participant Email as Server-Side Email Service (Resend / SMTP)
    participant Admin as SamplingHub Admin Console

    Customer->>Web: Fills RFQ form & selects fabric photos / video (<= 25 MB)
    Web->>API: Multi-part or pre-signed upload request
    API->>Storage: Secure upload to 'rfq-attachments' bucket
    Storage-->>API: Returns storage path & authenticated object key
    API->>DB: INSERT into public.rfqs & public.rfq_attachments (Atomic transaction)
    DB-->>API: Success (Generated RFQ-2026-XXXX)
    API->>Email: Dispatches transactional notification to digitex.studio@gmail.com
    API-->>Web: Returns 201 Created with unique RFQ reference ID
    Web-->>Customer: Displays verified success screen & triggers spec brief download
    Admin->>API: Requests GET /api/admin/rfqs with HMAC token
    API->>DB: Queries RFQ records with signed attachment download URLs
    DB-->>Admin: Admin reviews inquiries and streams buyer fabric videos
```

---

## 4. Proposed Database & Storage Schema

### 4.1 Table: `public.rfqs`
```sql
CREATE TABLE public.rfqs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    reference_id VARCHAR(32) UNIQUE NOT NULL, -- e.g. RFQ-2026-9482
    full_name VARCHAR(255) NOT NULL,
    company_name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL,
    phone VARCHAR(64),
    product_category VARCHAR(128) NOT NULL,
    quantity VARCHAR(128) NOT NULL,
    destination_country VARCHAR(128) DEFAULT 'International Export',
    specifications TEXT,
    source VARCHAR(64) DEFAULT 'Website RFQ Form',
    status VARCHAR(32) DEFAULT 'New' CHECK (status IN ('New', 'Under Review', 'Quoted', 'Sample Pack Dispatched', 'Won', 'Lost')),
    estimated_value_usd NUMERIC(10, 2),
    internal_notes TEXT[],
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_rfqs_reference_id ON public.rfqs(reference_id);
CREATE INDEX idx_rfqs_created_at ON public.rfqs(created_at DESC);
CREATE INDEX idx_rfqs_status ON public.rfqs(status);
```

### 4.2 Table: `public.rfq_attachments`
```sql
CREATE TABLE public.rfq_attachments (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rfq_id UUID NOT NULL REFERENCES public.rfqs(id) ON DELETE CASCADE,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(64) NOT NULL, -- 'image' or 'video'
    mime_type VARCHAR(128) NOT NULL, -- e.g. 'image/jpeg', 'video/mp4'
    file_size_bytes BIGINT NOT NULL,
    storage_bucket VARCHAR(64) NOT NULL DEFAULT 'rfq-attachments',
    storage_path TEXT NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_rfq_attachments_rfq_id ON public.rfq_attachments(rfq_id);
```

### 4.3 Table: `public.notification_logs`
```sql
CREATE TABLE public.notification_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rfq_id UUID REFERENCES public.rfqs(id) ON DELETE SET NULL,
    channel VARCHAR(32) NOT NULL, -- 'email', 'whatsapp'
    recipient VARCHAR(255) NOT NULL,
    status VARCHAR(32) NOT NULL, -- 'sent', 'failed'
    provider_response JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
```

### 4.4 Supabase Storage Bucket Configuration
- **Bucket Name:** `rfq-attachments`
- **Public Access:** **Disabled (Private)**
- **File Size Limit:** 25 MB per file (accommodates 30-second 1080p mobile video clips and high-res fabric macro photos)
- **Allowed MIME Types:** `image/jpeg`, `image/png`, `image/webp`, `video/mp4`, `video/webm`, `video/quicktime`

---

## 5. Security & Access Control Design

1. **Client Isolation:**
   - The browser client only accesses public submission endpoints (`POST /api/rfq/submit` or pre-signed upload URLs).
   - The Supabase Service Role Key (`SUPABASE_SERVICE_ROLE_KEY`) is stored strictly on the server in Vercel environment variables and is **never** bundled into Vite client code.
2. **Attachment Authorization:**
   - The storage bucket is strictly private.
   - Public users cannot list or browse storage contents.
   - Authenticated administrators (via existing HMAC token verification from Prompt 20) receive time-limited signed URLs (valid for 15 minutes) when inspecting RFQ records in `AdminDashboard.tsx`.
3. **Data Protection:**
   - Server-side sanitization strips HTML tags and limits text length.
   - Malicious file extensions (`.exe`, `.sh`, `.php`, `.svg`) are rejected at the API boundary.

---

## 6. Estimated Costs & Free-Tier Capacity

| Service | Free Tier Allowance | SamplingHub Monthly Expected Volume | Monthly Cost | Annual Cost |
| :--- | :--- | :--- | :--- | :--- |
| **Supabase Database** | 500 MB PostgreSQL | ~500 RFQs/month (~1.5 MB data) | **$0.00** | **$0.00** |
| **Supabase Storage** | 1.0 GB File Storage | ~50 attachments/month (~250 MB) | **$0.00** | **$0.00** |
| **Resend Email API** | 3,000 emails/month (100/day) | ~500 notification emails/month | **$0.00** | **$0.00** |
| **Total Estimated Operating Cost** | | | **$0.00 / mo** | **$0.00 / yr** |

---

## 7. Required Server-Side Environment Variables (Names Only)

To configure the live integration once approved:
- `SUPABASE_URL` (Project URL from Supabase dashboard)
- `SUPABASE_SERVICE_ROLE_KEY` (Server-only secret key for database & storage operations)
- `RESEND_API_KEY` (Server-only API key for transactional email notifications)
- `ADMIN_NOTIFICATION_EMAIL` (Destination for admin lead alerts, default: `digitex.studio@gmail.com`)
- `ADMIN_SESSION_SECRET` (Existing Prompt 20 HMAC signing secret)
- `ADMIN_PASSWORD_HASH` (Existing Prompt 20 SHA-256 administrator password digest)

---

## 8. Rollback & Fail-Safe Strategy

1. **Graceful Fallback on Database Outage:**
   - If Supabase is temporarily unreachable, `api/rfq/submit.ts` gracefully writes to the verified fallback store and dispatches an emergency notification alert so zero inquiries are lost.
2. **Zero Breaking Changes to Public Website:**
   - The client UI interfaces with `/api/rfq/submit` via JSON contracts. Switching the storage engine is fully decoupled from the React frontend.
3. **Rollback:**
   - If required, reverting to `ceaa316` immediately restores the prior verified baseline.
