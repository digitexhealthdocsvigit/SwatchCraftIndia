# SAMPLINGHUB — OWNER SETUP GUIDE: RESEND (PROMPT 24)

- **Target Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
- **Target Branch:** `release/samplinghub-v2.0-unified`
- **Target Audience:** Business Owner / Non-Technical Administrator
- **Estimated Completion Time:** 15–20 minutes
- **Cost:** Free Tier ($0/month for up to 3,000 emails/month, 100 emails/day)

---

## 1. What is Resend and Why Does SamplingHub Need It?

Resend is an enterprise-grade transactional email service. When a B2B fabric buyer or interior editor submits an RFQ on `https://www.samplinghub.world/`:
1. The server stores the lead in your Supabase database.
2. In the background, the server calls Resend to immediately send a notification email directly to your inbox (`digitex.studio@gmail.com`).
3. The email alert includes:
   - Buyer's full name, company, email, and phone/WhatsApp number.
   - Selected product format (e.g., Upholstery Swatch Books, Wallpaper Catalogs).
   - Quantity and export market (e.g., USA, UAE, UK, EU).
   - Custom specifications.
   - Summary of any attached reference photos or videos.

> [!NOTE]
> **Decoupled Architecture:**  
> If an email provider experiences temporary downtime, the website **still securely saves the buyer's RFQ in your database**. An email failure will never cancel or lose a customer inquiry.

---

## 2. Step-by-Step Resend Setup

### Step 1: Create a Free Resend Account
1. Open your browser and go to: **[https://resend.com/](https://resend.com/)**
2. Click **"Get Started"** or **"Sign Up"**.
3. Sign up using your business email (`digitex.studio@gmail.com`) or GitHub.
4. Complete the email verification step.

---

### Step 2: Add Your Sending Domain (`samplinghub.world`)

1. In the Resend Dashboard, click on **"Domains"** in the left sidebar.
2. Click the black **"Add Domain"** button.
3. In the domain name field:
   - **Recommended Choice A (Root Domain):** Enter `samplinghub.world`
   - **Alternative Choice B (Subdomain - Safer if you already have email on this domain):** If you already receive business emails at `@samplinghub.world` through Google Workspace, Zoho Mail, or your hosting provider, enter a subdomain such as `notifications.samplinghub.world` or `mail.samplinghub.world`.
4. Click **"Add"**.

---

### Step 3: Add DNS Records at Your Domain Provider

Resend will display a table of DNS records (typically 3 records: DKIM, SPF, and DMARC / MX). You must add these records where your domain's DNS is managed (e.g., **Namecheap**, **GoDaddy**, **Cloudflare**, **Hostinger**, or **Google Domains**).

> [!CAUTION]
> **CRITICAL RULE: DO NOT DELETE EXISTING EMAIL RECORDS!**
> - If you already have existing `MX` records for receiving business email, **DO NOT delete or change them**.
> - If you already have an existing `TXT` record starting with `v=spf1 ...`:
>   - **DO NOT** replace it.
>   - Simply add `include:resend.com` inside your existing SPF record before `~all`.  
>     *(Example: `v=spf1 include:_spf.google.com include:resend.com ~all`)*.
> - If you are unsure, ask your domain registrar's live support chat: *"Please help me add these Resend TXT/DKIM records without touching my existing email routing."*

#### Typical Resend DNS Records Required:

| Record Type | Host / Name | Value / Target | Purpose |
| :--- | :--- | :--- | :--- |
| **TXT** | `resend._domainkey` | `k=rsa; p=MIGfMA0GCSqGSIb3...` (Unique key provided in your Resend screen) | DKIM Authentication (proves email is legitimate) |
| **TXT** | `samplinghub.world` (or `@`) | `v=spf1 include:resend.com ~all` | SPF Authentication (authorizes Resend to send) |
| **MX** (or TXT) | `bounces.samplinghub.world` | `feedback-smtp.resend.com` | Bounce handling |

1. Log into your domain registrar (where you purchased `samplinghub.world`).
2. Go to **DNS Management** / **Manage DNS Records**.
3. Add each record exactly as displayed on your Resend dashboard screen.
4. Save your changes.

---

### Step 4: Verify Your Domain in Resend

1. Go back to your Resend **"Domains"** page.
2. Click the **"Verify DNS Records"** button next to your domain.
3. DNS propagation typically takes between **2 minutes and 2 hours**.
4. Once verified, the status badge will turn green: **"Verified"**.

---

### Step 5: Create Your Resend API Key

1. In the left-hand sidebar of Resend, click on **"API Keys"**.
2. Click the black **"Create API Key"** button.
3. Configure the key:
   - **Name:** `samplinghub-production`
   - **Permission:** Select **"Full access"** (or **"Sending access"**).
   - **Domain:** Select your verified domain (`samplinghub.world`).
4. Click **"Add"**.
5. Resend will display your secret API key on screen. It begins with:
   `re_1234567890abcdef...`
6. Click the copy icon and save this value securely.

> [!CAUTION]
> **API KEY SECURITY RULE:**  
> - Resend will only show this API key **once**.
> - Never paste this key into any public website code or GitHub.
> - Save it as your **`RESEND_API_KEY`** for the Vercel setup step.

---

## 3. Sender & Notification Recipient Configuration

The SamplingHub backend is configured with the following production defaults:

- **From Address:**  
  `SamplingHub RFQs <notifications@samplinghub.world>`  
  *(Note: If you verified a subdomain like `notifications.samplinghub.world`, the sender address will be `notifications@notifications.samplinghub.world`).*

- **Recipient Address (`ADMIN_NOTIFICATION_EMAIL`):**  
  - Default: `digitex.studio@gmail.com`
  - If you wish to receive inquiries at a different or additional email address (e.g., `info@samplinghub.world`), simply set the `ADMIN_NOTIFICATION_EMAIL` variable in Vercel.

---

## 4. How to Test Resend Safely

Once you have added the `RESEND_API_KEY` to Vercel (detailed in Document 3):
1. Visit your Vercel Preview URL.
2. Fill out the quote form on `/contact` with your own test email (e.g. `test@samplinghub.world`).
3. Submit the form.
4. Check your inbox at `digitex.studio@gmail.com`.
5. You will see an email notification formatted with all submitted details within seconds.
6. Open your Resend Dashboard -> **"Emails"** tab to see the live delivery log and confirmation status.
