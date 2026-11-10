# SAMPLINGHUB — OWNER SETUP GUIDE: VERCEL PREVIEW ENVIRONMENT (PROMPT 24)

- **Target Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
- **Target Branch:** `release/samplinghub-v2.0-unified`
- **Target Audience:** Business Owner / Non-Technical Administrator
- **Estimated Completion Time:** 10 minutes

---

## 1. Overview & Purpose

Vercel is the cloud hosting platform that runs the SamplingHub website and its serverless backend functions.

To ensure that the website remains completely secure, sensitive keys—such as your database password key, email sending key, and admin password hash—are **never stored in the website source code**. Instead, they are stored securely in Vercel's **Environment Variables** vault.

This guide walks you through entering the 6 required variables into your Vercel Dashboard for your **Preview** environment, allowing you to test everything on a private preview link before publishing to the live website.

---

## 2. Complete Environment Variable Inventory

Here is the exact list of environment variables required by the SamplingHub release candidate:

| Variable Name | Required / Optional | Sensitivity | Where You Obtain It | Purpose |
| :--- | :--- | :--- | :--- | :--- |
| **`SUPABASE_URL`** | **MANDATORY** | Public Config | Supabase Project Settings -> API -> Project URL | Connects serverless API routes to your Supabase PostgreSQL database. |
| **`SUPABASE_SERVICE_ROLE_KEY`** | **MANDATORY** | **SECRET** | Supabase Project Settings -> API -> `service_role` `secret` key | Grants serverless functions authorization to write RFQs and upload private media attachments. |
| **`RESEND_API_KEY`** | **MANDATORY** | **SECRET** | Resend Dashboard -> API Keys (`re_...`) | Grants serverless backend authorization to send immediate email alerts to your inbox. |
| **`ADMIN_NOTIFICATION_EMAIL`** | **RECOMMENDED** | Standard Config | Your preferred notification email (e.g. `digitex.studio@gmail.com`) | Destination inbox where buyer RFQ notifications are delivered. |
| **`ADMIN_SESSION_SECRET`** | **MANDATORY** | **SECRET** | Generated locally on your computer (see Document 4) | High-entropy 64-character secret key used to cryptographically sign administrator session cookies. |
| **`ADMIN_PASSWORD_HASH`** | **MANDATORY** | **SECRET** | Generated locally on your computer (see Document 4) | 64-character SHA-256 hash of your admin credentials. Never stores your raw password. |

---

## 3. Step-by-Step Vercel Configuration Instructions

### Step 1: Open Your Vercel Project
1. Go to: **[https://vercel.com/login](https://vercel.com/login)**
2. Sign in with your GitHub or Vercel account.
3. Click on the project for SamplingHub (e.g., `SwatchCraftIndia` or `samplinghub`).

---

### Step 2: Open Environment Variables Settings
1. In the top navigation bar of your project, click on **"Settings"**.
2. In the left-hand sub-menu, click on **"Environment Variables"**.

---

### Step 3: Add Each Environment Variable

For each of the 6 variables in the table above:
1. In the **"Key"** field, paste the exact variable name (e.g. `SUPABASE_URL`).
2. In the **"Value"** field, paste the corresponding secret or URL.
3. Under **"Environments"**, check the boxes:
   - For initial testing: Check **"Preview"** (and **"Development"**).
   - Once testing is confirmed and you are ready for final launch: Check **"Production"**.
4. Click the blue **"Save"** button.

Repeat this process for all 6 variables:
- `SUPABASE_URL`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RESEND_API_KEY`
- `ADMIN_NOTIFICATION_EMAIL`
- `ADMIN_SESSION_SECRET`
- `ADMIN_PASSWORD_HASH`

---

## 4. Triggering a New Preview Deployment

> [!IMPORTANT]
> **Environment Variables Only Take Effect on New Deployments!**  
> Changing environment variables in Vercel does not automatically update an already-running website instance. A new deployment must be built for the new settings to become active.

### How to Deploy the Release Branch to Preview:
1. When your developer or agent pushes the verified release branch (`release/samplinghub-v2.0-unified`) to GitHub, Vercel will automatically detect the branch and build a **Preview Deployment**.
2. Alternatively, in the Vercel Dashboard:
   - Click on the **"Deployments"** tab at the top.
   - If an existing preview deployment exists, click the three dots (`...`) on the right side of the deployment and select **"Redeploy"**.
   - Make sure **"Include existing build cache"** is unchecked, then click **"Redeploy"**.
3. Vercel will take approximately 1–2 minutes to compile and prerender the 20 pages.
4. When finished, Vercel provides a unique preview link (such as `https://swatch-craft-india-git-release-samplinghub-v2-0-unified-....vercel.app`).
5. Open this link to conduct your safe acceptance tests (detailed in Document 5).
