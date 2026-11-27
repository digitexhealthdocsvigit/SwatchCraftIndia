# SamplingHub — Independent Code & Release Audit (Prompt 30)

**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Audited branch:** `fix/samplinghub-ard-endpoint-correction` @ `814ffdf`
**GitHub `main`:** `843dfb7` (10 commits behind audited branch)
**Date:** 11 November 2026
**Scope:** Full source audit — API/serverless layer, admin auth, RFQ + attachment pipeline, frontend, build/SEO, repository hygiene.
**Verification performed:** `npx tsc --noEmit` (fail), `npm run build` (pass), `node scripts/test_server_security_acceptance.js` (23/23 pass), `node scripts/test_rfq_backend_suite.js` (cannot run), `npm audit --omit=dev` (0 vulnerabilities), git history secret scan.

---

## 1. Verdict

The public marketing site is coherent, the admin auth design is sound in principle, and the production fail-closed storage gate is real. However **the production CRM is not functional end to end**: admin updates and deletes never reach Supabase, cloud attachments cannot be downloaded, and the advertised 25 MB media upload cannot pass Vercel's request-body limit. The repository also carries a deleted admin password in git history and 10 unpushed commits. These are release blockers for the "production verified" claims in `docs/`.

| Severity | Count |
| :--- | :--- |
| P0 (release blocker) | 3 |
| P1 (functional/security defect) | 5 |
| P2 (hardening, quality, accuracy) | 12 |

---

## 2. P0 — Release blockers

### P0-1 Admin mutations are silently lost in production
`api/admin/rfqs.ts` reads via `retrieveAllRFQs()` (Supabase when configured) but writes via `updateRFQStatus()` / `deleteRFQ()` (local memory + `os.tmpdir()` only). There is no Supabase PATCH/DELETE adapter in `api/_lib/store.ts`.

Consequences with Supabase configured:
- Status changes, internal notes, deal value and partner assignment return HTTP 200 and are discarded on the next cold start.
- The client only reloads on `!res.ok`, so the UI shows an optimistic change that was never saved.
- `DELETE` returns 404 ("not found") for every real RFQ, because the record only exists in Supabase.

PATCH also returns `{ success: true, rfq: null }` when the local update misses; that should be a 5xx/404, never success.

**Remediation:** add `supabaseUpdateRFQ(referenceId, patch)` and `supabaseDeleteRFQ(referenceId)` using `PATCH/DELETE /rest/v1/rfqs?reference_id=eq.<id>` with `Prefer: return=representation`, route the handlers through the same environment-selection logic as `retrieveAllRFQs()`, and return an error when zero rows are affected.

### P0-2 Admin attachment download is broken for all cloud-stored media
`api/admin/attachments.ts` resolves files only through `getAttachmentById()`, which reads the in-process `attachmentStore` (empty on a fresh serverless instance). `/api/admin/rfqs` builds `downloadUrl` from Supabase row UUIDs, which that store has never seen. Every real photo/video returns 404.

**Remediation:** query `rfq_attachments` by `id` in PostgREST, take `storage_path`/`mime_type` from the row, then stream from `storage/v1/object/authenticated/...`. Keep the local store as a dev-only fallback.

### P0-3 Uploads above ~3.3 MB cannot work on Vercel
`api/rfq/upload.ts` accepts base64 JSON and advertises a 25 MB limit. The client base64-encodes the file (`hooks/useRFQ.ts`), inflating it by ~33%. Vercel Functions cap the request body at 4.5 MB, so any file over roughly 3.3 MB is rejected by the platform before the handler runs — i.e. essentially every marketing video and most phone photos. The feature the site sells ("video/photo RFQ") fails in the deployed environment.

**Remediation:** issue a short-lived Supabase signed upload URL from the server and upload the binary directly from the browser to Storage; submit only the resulting object path/metadata. Enforce MIME and size server-side when minting the URL.

---

## 3. P1 — Functional & security defects

### P1-1 Admin password committed to git history
`components/AdminLogin.tsx` contained a hardcoded admin password in commits `e14b2e0` and `6989463`, and several audit docs (`2f33897`, `ceaa316`, `88006d3`) still quote it. HEAD no longer contains it, but `git log -S` recovers it instantly. Treat it as compromised: never reuse it, and prefer history rewrite + forced rotation if the repository was ever shared or made public.

Also: the documented credential scheme is scrypt (`docs/SAMPLINGHUB_ADMIN_CREDENTIAL_FORMAT_PROMPT24.md`), but `api/_lib/auth.ts` implements an **unsalted single SHA-256 of `email:password`**. That is fast to brute-force offline if `ADMIN_PASSWORD_HASH` leaks. Implement what is documented (scrypt/argon2 with a per-install salt) or correct the documentation.

### P1-2 Typecheck fails; build does not catch it
`npx tsc --noEmit` → 2 errors:
```
components/AdminDashboard.tsx(1160,34): Property 'id' does not exist on type '{ name; type; sizeFormatted }'
components/AdminDashboard.tsx(1160,45): Property 'downloadUrl' does not exist on the same type
```
The `RFQItem.attachments` type is narrower than the data the server returns and the UI consumes. `vite build` only transpiles, so this ships. Fix the interface and add `tsc --noEmit` to the build/CI gate.

### P1-3 The RFQ backend suite cannot run
`node scripts/test_rfq_backend_suite.js` fails immediately with `ERR_MODULE_NOT_FOUND: api/_lib/auth.js` — TypeScript sources are imported with `.js` specifiers and no `tsx`/loader is installed. `package.json` has no `test` script. Docs claiming "50/50 tests pass" describe a state that is not reproducible from a clean checkout.

### P1-4 No CI, no lint, and 10 commits never pushed
- No `.github/` workflows; no ESLint/Prettier/EditorConfig. Nothing enforces typecheck, lint, tests, or the documented bundle budget.
- GitHub `main` is `843dfb7`; the audited branch is 10 commits ahead and has no upstream. All of the Supabase/Resend hardening, SEO remediation and ARD fixes exist only locally.

### P1-5 Unauthenticated, unthrottled, unvalidated upload endpoint
`POST /api/rfq/upload` has no auth, no rate limit, no CAPTCHA and no magic-byte check — only a client-supplied MIME allowlist and an extension denylist. Each call can write an arbitrary (claimed) image/video up to the body cap into a bucket using the service-role key, and each accepted file is also retained as base64 in `os.tmpdir()` for the instance lifetime. This is a direct storage/cost abuse vector and a content-type spoofing vector. Add per-IP throttling, content sniffing, and delete the local base64 copy once the object is in Storage.

---

## 4. P2 — Hardening, performance and accuracy

1. **Attachment ownership / IDOR:** `/api/rfq/submit` trusts arbitrary `attachments[].id` and `storagePath` from the public payload with no proof the upload belongs to this submission. Bind uploads to a server-issued upload token, or derive paths solely server-side.
2. **Unbounded request parsing:** every handler concatenates the raw body into a string with no cap. Fine behind Vercel's platform limit, unsafe if ever self-hosted. Add an explicit byte limit and abort early.
3. **Missing `Cache-Control: no-store`** on `GET /api/admin/rfqs` and `/api/admin/session`. Both return customer PII / admin identity and can be cached by the browser or an intermediary.
4. **Rate limiting is per-instance memory** (`loginRateLimitMap`) — on Vercel it multiplies by warm instances, so distributed guessing is only slowed. Documented, but should move to a shared store if the admin surface matters.
5. **Sessions are stateless and non-revocable** for 8 hours; the only mitigation is rotating `ADMIN_SESSION_SECRET` (logs out everyone).
6. **`/api/admin/logout` accepts GET**, so a cross-site image/link can log the admin out. Restrict to POST.
7. **CSP blocks the font loader:** `index.html` uses `onload="this.media='all'"`, an inline handler that `script-src 'self'` blocks. The Google Fonts stylesheet stays `media="print"`, so Inter silently never applies. Move this to a hashed/nonce'd script or drop the pattern.
8. **Image payload:** 16 MB across 32 files; JPEGs ~0.7–1.0 MB and WebPs up to 751 KB. `factory-bhiwandi-production.*` and `hero-main-showcase.*` are byte-identical duplicates. The LCP preload points at `wallpaper-catalog-book.webp` (267 KB) while the hero carousel's first frame is `hero-main-showcase.webp` (751 KB), so the preload warms the wrong asset. Re-encode to responsive AVIF/WebP at display sizes and preload the actual LCP image.
9. **Bundle budget breach:** main chunk is 449.76 kB (113.81 kB gzip), against the repository's own "<300 kB main chunk" gate in `docs/`. `@google/genai` is still a production dependency with zero imports anywhere in the app — remove it.
10. **`notification_logs` rows omit `rfq_id`**, so sent/failed email logs cannot be correlated to an RFQ (column is nullable, so it fails silently). Also, `sentNotifications` dedup is per-instance — retries across cold starts can double-send alerts.
11. **Repo/docs hygiene:** `README.md` is still the AI Studio boilerplate telling users to set `GEMINI_API_KEY` in `.env.local`; `package.json` name and `metadata.json` still reference `swatchcraft-india`/SamplingHub inconsistently. `.gitignore` ignores `*.local` but **not `.env`**, and there is no `.env.example` for the eight required variables (`ADMIN_SESSION_SECRET`, `ADMIN_PASSWORD_HASH`, `ADMIN_NOTIFICATION_EMAIL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `ALLOWED_ORIGINS`, `STRICT_PERSISTENCE`). `vercel.json` contains a no-op rewrite `/api/(.*) → /api/$1`; `ard.json` claims 18 routes while the build emits 20 + 404. `docs/` now contains several obsolete reports (localStorage token, bearer auth, scrypt, "50/50 passing") that contradict the code and weaken the audit trail — archive them explicitly.
12. **Content claims:** `QualityCertifications` is now correctly worded (GST/export documentation/inspection, no ISO badge), and `TrustBar` avoids certification claims — good. Keep the "Established 2011" and exporter language backed by owner-confirmed documents; `SAMPLINGHUB_OWNER_CONFIRMATION_REGISTER.md` should be completed before further marketing expansion.

---

## 5. What is working well

- Admin auth fails closed without secrets; 32-char minimum session secret; timing-safe digest comparison; HttpOnly + `SameSite=Strict` + `Secure`-in-production cookie; no token in JSON or browser storage.
- Origin allowlist with credentials, plus a same-host CSRF check on mutations.
- RFQ submission is genuinely fail-closed in production (`STORAGE_UNCONFIGURED` → HTTP 503) and never fabricates a reference ID client-side; analytics fire only after server persistence.
- Admin UI is code-split and contains no demo records or credentials; `robots.txt` disallows `/admin` and `/api/`.
- Security headers (CSP, HSTS, `X-Frame-Options`, `nosniff`, `frame-ancestors 'none'`) are broad and sensible.
- `npm audit --omit=dev`: 0 vulnerabilities.

---

## 6. Recommended order of work

1. Add Supabase update/delete + attachment-by-id (P0-1, P0-2).
2. Replace the base64 upload with signed direct-to-storage uploads (P0-3).
3. Rotate any credential ever committed; move admin hashing to the documented scrypt scheme (P1-1).
4. Fix the `RFQItem` attachment type; add `tsc --noEmit`, a runnable test suite (tsx), and GitHub Actions (P1-2, P1-3, P1-4).
5. Throttle/sniff uploads and bind them to submissions (P1-5, P2-1).
6. Land the P2 headers, fonts, image, bundle and docs hygiene items.
7. Push the branch and merge to `main` only after 1–4 are verified against a live Supabase/Resend preview.

---

## 7. Live production audit — `https://www.samplinghub.world/admin`

**Method:** unauthenticated HTTP inspection only. No credentials were submitted and the login rate limiter was deliberately not exercised.

### 7.1 Production is running the old `main`, not the hardened branch

Deployed build fingerprint:

| Signal | Production | Repo HEAD (`814ffdf`) |
| :--- | :--- | :--- |
| Entry asset | `assets/index-CPYKmBiu.js` (274,320 B) | `assets/index-C4a8Y4Ot.js` (449.76 kB) |
| Admin chunk | `assets/AdminDashboard-CE51Px2x.js` | `assets/AdminDashboard-DsnHdFY6.js` |
| Build script | `vite build` (no prerender) | `vite build && node scripts/prerender_routes.js` |
| Session transport | `localStorage` + `Authorization: Bearer` | HttpOnly cookie only |
| Cookie flags | `SameSite=Lax` | `SameSite=Strict` |
| CORS | `Access-Control-Allow-Origin: *` | Origin allowlist, no wildcard |
| Security headers | HSTS only | CSP, XFO, nosniff, Referrer-Policy, Permissions-Policy |
| Sitemap | 16 URLs | 20 routes + 404 |
| `robots.txt` | `Allow: /` only | also disallows `/api/`, `/admin` |

This is a byte-for-byte match for `843dfb7` (GitHub `main`): that commit's `App.tsx` gates the dashboard on `localStorage.getItem('samplinghub_admin_token')`, its `vercel.json` has zero header rules, and its sitemap has 16 URLs. **None of the hardening in section 5 is deployed.**

### 7.2 Live P0

- **Admin session token is readable by page JavaScript.** The deployed bundle contains `!!localStorage.getItem("samplinghub_admin_token")` for the dashboard gate and sends `Authorization: Bearer ${token}`. Any XSS, malicious dependency or browser extension can exfiltrate an 8-hour admin credential; combined with `Access-Control-Allow-Origin: *`, that token is replayable from any origin. This is precisely the model the repo claims to have eliminated.
- **No security headers are served at all.** Responses carry only `Strict-Transport-Security: max-age=63072000`. There is no CSP, `X-Frame-Options`, `frame-ancestors`, `X-Content-Type-Options`, `Referrer-Policy` or `Permissions-Policy`, so the admin login is clickjakeable and has no XSS mitigation layer.

### 7.3 Live P1

- **Wildcard CORS on credentialed surfaces:** `Access-Control-Allow-Origin: *` is returned on `/`, `/admin`, `/api/admin/session`, `/api/admin/rfqs` and `/api/rfq/submit`, including the `OPTIONS` preflight for login.
- **No origin/CSRF enforcement:** `POST /api/admin/login` with `Origin: https://evil.example` returned `400 Missing email or password` instead of the repo's `403 untrusted origin`. `GET /api/admin/logout` returns `200` and clears the cookie (now `SameSite=Lax`).
- **Attachments route missing:** `/api/admin/attachments?id=x` returns a plain-text Vercel 404, so client media is not retrievable even before the P0-2 storage bug.
- **Every route serves the same SPA shell.** `/`, `/products`, `/about`, `/pricing`, `/blog`, `/contact`, `/products/waterfall-swatch-cards` and `/admin/login` all return the identical 17,298-byte HTML, title `Custom Fabric Swatch Book & Wallpaper Catalog Manufacturer`, and `<link rel="canonical" href="https://www.samplinghub.world/">`. Nothing is prerendered, so every page canonicalises to the homepage — the prerender/SEO remediation is not live.
- **AI-discovery files are not deployed:** `/llms.txt` and `/.well-known/ard.json` both return `Content-Type: text/html` with the SPA shell instead of markdown/JSON.
- **Admin is crawlable:** live `robots.txt` has no `Disallow`, and `/admin` returns `robots: index, follow` with canonical `/`. The login screen can be indexed as a duplicate homepage.
- **Cache headers on PII:** admin 401/JSON responses are served `Cache-Control: public, max-age=0, must-revalidate` rather than `no-store`.

### 7.4 Live checks that passed

- `/api/admin/session` → `401 {"authenticated":false,...}`; `/api/admin/rfqs` → `401`; admin APIs do not leak data without a session.
- Login returns a generic `400` for empty input and does not disclose whether an account exists; auth appears configured (not a `503`).
- TLS: Let's Encrypt certificate for `www.samplinghub.world`, valid 26 Sep 2026 – 25 Dec 2026; apex `samplinghub.world` 308-redirects to `www`.
- All 16 sitemap URLs return `200`.
- Secret scan of the deployed main and admin bundles: 0 hits for `mumbai2025`, `AIza…`, `service_role`, `SUPABASE_SERVICE`, `GEMINI_API_KEY`, `eyJhbGciOi…`.

### 7.5 Not tested

Authenticated admin flows, login lockout behaviour (intentionally not triggered in production), Supabase/Resend integration, and storage persistence were not exercised — no credentials were available, and brute-force-style probing of a live login was out of scope.
