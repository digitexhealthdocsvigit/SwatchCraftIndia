# SAMPLINGHUB — RESEND TRANSACTIONAL EMAIL SETUP GUIDE

**Target Service:** Resend Transactional Email API  
**Target Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`  
**Dedicated Branch:** `fix/samplinghub-rfq-persistence`  
**Date:** November 9, 2026  
**Audience:** Repository Owner / Technical Administrator  

---

## 1. Overview & Email Routing Architecture

SamplingHub uses **Resend** for server-side transactional email alerts when visitors submit new quotation requests, catalog downloads, or contact inquiries.

### Key Operational Characteristics:
- **Zero Client Exposure:** Outbound emails are dispatched from Vercel Serverless Functions (`api/_lib/notifications.ts`), not the browser.
- **Recipient Address:** Outbound lead alerts are delivered to `digitex.studio@gmail.com` (or the configured `ADMIN_NOTIFICATION_EMAIL`).
- **Failure Isolation:** If Resend is unreachable or the sender domain is pending verification, the RFQ submission **still succeeds** in database storage. Inquiries are never lost due to email timeouts.
- **Free Tier Capacity:** **3,000 emails/month** (100 emails/day), completely free ($0.00/month).

---

## 2. Step 1: Resend Account Creation

1. Navigate to [https://resend.com](https://resend.com) and click **"Get Started"** (or sign in using GitHub / Google).
2. Complete the initial registration and organization profile.
3. Select the **Free Plan** ($0.00/month).

---

## 3. Step 2: Domain Verification (Critical Prerequisites)

> [!IMPORTANT]
> **Do not assume the domain is verified.** Resend strictly prohibits sending emails from custom domains until DNS records (DKIM, SPF) are verified. Until verification completes, Resend only allows sending to the registered account owner's email.

1. In the Resend dashboard, click **"Domains"** in the left menu.
2. Click **"Add Domain"**.
3. Enter your primary domain: `samplinghub.world`.
4. Select the region (e.g., `us-east-1` or `eu-west-1`).
5. Click **"Add"**.
6. Resend will display three DNS records to configure in your domain registrar / DNS provider (e.g. Cloudflare, GoDaddy, Namecheap):

| Record Type | Host / Name | Value / Target | Priority | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **TXT** | `resend._domainkey.samplinghub.world` | `p=MIGfMA0GCSqGSIb3DQE...` (Generated DKIM key) | - | DKIM Authentication |
| **MX** | `feedback.samplinghub.world` | `feedback-smtp.resend.com` | `10` | Bounce & Feedback Handling |
| **TXT** | `feedback.samplinghub.world` | `"v=spf1 include:amazonses.com ~all"` | - | SPF Sender Validation |

7. After adding these records to your DNS provider, return to Resend and click **"Verify Records"**.
8. Wait for all records to show green checkmarks (status: **Verified**).

*Note: If your DNS verification is in progress, you can test sending using Resend's onboarding test sender `onboarding@resend.dev` directed only to your registered account email.*

---

## 4. Step 3: Sender Configuration

In `api/_lib/notifications.ts`, the default sender is:
`SamplingHub RFQs <notifications@samplinghub.world>`

Once your domain `samplinghub.world` is verified:
- Outbound emails will be delivered without spam flagging.
- You can customize the sender display name in code if desired.

---

## 5. Step 4: Create a Server-Side API Key

1. In the Resend left menu, click **"API Keys"**.
2. Click **"Create API Key"**.
3. Configure the key:
   - **Name:** `samplinghub-vercel-serverless`
   - **Permission:** **Sending access** (or Full access)
   - **Domain:** Select `samplinghub.world` (or All domains)
4. Click **"Add"**.
5. Copy the generated key (starts with `re_...`). Store it securely in your password manager.

---

## 6. Step 5: Configure Vercel Environment Variables

1. Go to your Vercel project dashboard at [https://vercel.com](https://vercel.com).
2. Navigate to **Settings** $\to$ **Environment Variables**.
3. Add the following variables (for **Preview** and **Production** environments):

| Environment Variable Name | Target Value Description |
| :--- | :--- |
| `RESEND_API_KEY` | Your Resend secret API key (`re_...`) |
| `ADMIN_NOTIFICATION_EMAIL` | `digitex.studio@gmail.com` (Destination for RFQ leads) |

> [!CAUTION]
> Never commit `RESEND_API_KEY` to the repository. It must only reside in Vercel environment variables.

---

## 7. Step 6: Test Email Procedure

1. Open your deployed Preview URL or local server with `RESEND_API_KEY` set.
2. Submit a test RFQ on `/contact` with:
   - **Name:** Lead Notification Test
   - **Company:** Export Test Buyer Ltd
   - **Email:** your-email@example.com
   - **Product:** Upholstery Swatch Books
   - **Quantity:** 200 Units
3. Submit the form.

---

## 8. Step 7: Delivery & Failure Verification

1. In the Resend dashboard, click **"Emails"** (or **"Logs"**).
2. Confirm that a record appears with:
   - **Subject:** `[SamplingHub RFQ RFQ-2026-XXXX] Export Test Buyer Ltd — Upholstery Swatch Books (200 Units)`
   - **To:** `digitex.studio@gmail.com`
   - **Status:** **Delivered** (or **Sent**)
3. Check your Gmail inbox (`digitex.studio@gmail.com`) for the lead notification.
4. If an email fails:
   - Resend logs will show the exact SMTP error code (e.g. `domain_not_verified` or `rate_limited`).
   - The SamplingHub backend records the failure event in Supabase table `public.notification_logs` with `status = 'failed'` and the provider response payload.
   - The RFQ inquiry itself remains completely safe in `public.rfqs`.
