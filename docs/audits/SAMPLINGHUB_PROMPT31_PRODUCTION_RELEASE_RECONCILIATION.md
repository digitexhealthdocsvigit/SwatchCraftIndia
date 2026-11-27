# SamplingHub — Production Security, CRM Data Integrity & Release Reconciliation (Prompt 31)

**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Production:** `https://www.samplinghub.world/`
**Audit date:** 11 November 2026
**Audit type:** Read-only, independent verification
**Auditing branch (unchanged):** `fix/samplinghub-ard-endpoint-correction` @ `814ffdfed9922b2680766adb6a36accdf33c995c`

> No source file, branch, commit, Vercel setting, Supabase record or production cookie state was changed. No credentials were submitted. No login rate limit was triggered. The only writes were generated `dist/` output (gitignored, required by section 9) and temporary HTTP downloads, removed after inspection.

---

## A. Executive summary

**Verdict: A — PRODUCTION RELEASE BLOCKED — P0 DATA INTEGRITY ISSUES.**

Production is not running the hardened codebase. It is running GitHub `main` at `843dfb7`, a build from **7 November 2026** that predates every security and persistence correction in the local branches. The following are confirmed:

1. **Production has no persistent lead storage at all.** `843dfb7`'s `api/_lib/store.ts` writes RFQs only to an in-process array plus `os.tmpdir()`. There is no Supabase, Redis or database adapter in the deployed API tree. On Vercel, `/tmp` and memory are per-instance and die on cold start, so customer RFQs are silently lost. This is worse than the reported branch defect.
2. **Production has no upload or attachment endpoints.** `api/rfq/upload.ts` and `api/admin/attachments.ts` do not exist in `843dfb7`; live requests return Vercel `404`. The site's "video/photo RFQ" capability is absent in production.
3. **Production admin authentication is the pre-hardening model.** Login returns the session token in the JSON body; the SPA stores it in `localStorage` and sends `Authorization: Bearer`. Cookies are `SameSite=Lax` with a 7-day lifetime, and Bearer tokens are accepted. Combined with `Access-Control-Allow-Origin: *` on admin endpoints, any stolen token is replayable and readable from any origin.
4. **The hardened branch itself still has three P0 defects**, so deploying it as-is would replace one broken CRM with another:
   - PATCH/DELETE operate on the local in-memory store while GET reads Supabase.
   - Attachment download resolves only against the local attachment store.
   - Uploads are base64 JSON and cannot exceed ~3.3 MB behind Vercel's 4.5 MB body limit.
5. **The two hardening lineages diverged and were never reconciled.** HEAD (`814ffdf`) contains the Supabase/RFQ/SEO lineage but **not** the Upstash/Redis, scrypt, session-revocation and atomic-Lua work on `fix/samplinghub-admin-security-image-accuracy` / `fix/samplinghub-admin-image-audit` (`8caa1c6`). Conversely, that Redis lineage does not contain the Supabase adapter or the SEO/ARD corrections. Neither branch is a superset of the other.
6. **Quality gates are not reproducible.** `npx tsc --noEmit` fails with 2 errors; 2 of 4 test suites crash before running (`ERR_MODULE_NOT_FOUND`); there is no `test` script and no CI.

Production is currently **more exposed and less durable** than the repository's documentation claims. Release is blocked until the P0 items below are implemented and verified on an isolated preview with a non-production database.

### Production-vs-source at a glance

| Dimension | Production `843dfb7` | Hardened HEAD `814ffdf` |
| :--- | :--- | :--- |
| RFQ persistence | memory + `/tmp` only | Supabase PostgREST with fail-closed gate |
| Attachments | endpoints absent (`404`) | endpoints present, but download path broken |
| Uploads | endpoint absent (`404`) | base64 JSON, capped by Vercel body limit |
| Admin token | JSON body → `localStorage` + Bearer | HttpOnly cookie only |
| Cookie | `SameSite=Lax`, 7 days | `SameSite=Strict`, 8 hours |
| CORS | `*` on all routes | origin allowlist |
| Security headers | HSTS only | CSP/XFO/nosniff/Referrer/Permissions |
| Routing | single SPA shell, all canonicals `/` | 20 prerendered routes + 404 |
| `robots.txt` | `Allow: /` only | also disallows `/api/`, `/admin` |
| Password hashing | SHA-256 digest | SHA-256 digest (docs claim scrypt) |
| Session revocation | none | none in HEAD (exists only on Redis lineage) |

---

## B. Exact Git branch and commit map

### B.1 Current state (verified, not assumed)

```
HEAD              = 814ffdfed9922b2680766adb6a36accdf33c995c
branch            = fix/samplinghub-ard-endpoint-correction (no upstream)
origin/main       = 843dfb7b4a9504dab2d21e6a84032c5fc8d243e3
working tree      = clean except Prompt 30 report (untracked) and audit temp (removed)
commits ahead of origin/main = 10
branches containing HEAD     = only fix/samplinghub-ard-endpoint-correction
```

Ancestry checks (`git merge-base --is-ancestor`, 0 = true):

| Relation | Result |
| :--- | :--- |
| `843dfb7` → HEAD | true |
| `186241c` → HEAD | true |
| `e9adecb` → HEAD | true |
| `843dfb7` → `e9adecb` | true |
| `186241c` → `e9adecb` | **false** |
| HEAD → `release/samplinghub-v2.0-unified` | 0 commits (release is behind HEAD) |
| `release` → HEAD | 4 commits ahead |

### B.2 Verified graph

```
843dfb7  origin/main, main  (production, 2026-11-07)
   ├── 2f33897 → ceaa316 → c824e3e → 88006d3 → e9adecb  (release/samplinghub-v2.0-unified)
   │        e9adecb is a merge of 87d3fd6 (content/SEO)
   │        → 4cfb4c0 → f9012b0 → 186241c → 814ffdf  (HEAD)
   └── 4914883 → ce2d0b4 → 4106702 → 812454f → b15cc72 → … → 8caa1c6
            (scrypt, HttpOnly cookie, revocation, strict CORS,
             Upstash atomic Lua, migration locks, 31-test concurrency suite)
```

Both lineages descend from production `main`. Neither is merged into `main`, and neither is merged into the other.

### B.3 Unpushed local commits (10)

```
814ffdf fix(ard): correct RFQ endpoint to /api/rfq/submit and remove unverified schema
186241c fix(quality-gates): resolve contrast, SVG path errors, security headers, llms.txt, and ard.json
f9012b0 docs: archive Prompt 26 independent verification audit report
4cfb4c0 fix(seo-performance): remediate GSC 404s, merchant schema, and lighthouse performance
e9adecb feat(release-candidate): assemble unified release candidate v2.0 …
88006d3 feat(safety-gate): implement strict production fail-closed persistence …
c824e3e feat(rfq-backend): implement persistent RFQ storage adapter …
ceaa316 fix(security-containment): remove staff portal footer link …
87d3fd6 fix(content-accuracy-seo): implement approved OEM business positioning …
2f33897 docs: add Prompt 20 P0 security containment verification report
```

Remote branches present on GitHub: 9. Local branches: 16. `main` is the only production-relevant ref.

### B.4 Reconciliation finding

The phrase "latest hardened repository code" is ambiguous because two competing solutions exist:

- **Lineage A (Redis):** `8caa1c6` — scrypt hashing, HttpOnly cookie, session revocation, dual-layer rate limiting, Upstash atomic Lua RFQ writes, migration locks, 31-test concurrency suite.
- **Lineage B (Supabase):** `814ffdf` — Supabase PostgREST + private storage + Resend, fail-closed gate, SEO prerendering, security headers.

HEAD is lineage B plus 4 commits, and **lacks** scrypt, revocation and the Redis adapter. Any remediation plan must first decide the storage and auth target; otherwise work will be duplicated or regressed.

---

## C. Production-versus-source comparison

### C.1 Production identity (observed)

| Evidence | Value |
| :--- | :--- |
| HTML shell | 17,299 bytes, SHA-256 (first 16) `83a457cceea7a42c` |
| Identical shell on | `/`, `/products`, `/about`, `/admin`, `/admin/login` |
| Entry asset | `/assets/index-CPYKmBiu.js` (274,320 bytes) |
| Admin chunk | `/assets/AdminDashboard-CE51Px2x.js` (62,224 bytes) |
| Title | `Custom Fabric Swatch Book & Wallpaper Catalog Manufacturer \| SamplingHub` |
| Canonical on every route | `https://www.samplinghub.world/` |
| `robots` meta | `index, follow` |
| Last-Modified | 11 Nov 2026 14:13:26 GMT (edge revalidation of the same static build) |
| Sitemap | 16 URLs |
| `robots.txt` | `User-agent: * / Allow: /` only |

**Conclusion:** the deployed bundle is the Vite SPA build of `843dfb7`. That commit's `package.json` builds with `vite build` (no prerender), its `vercel.json` has zero header rules, its sitemap has 16 URLs, its `robots.txt` has no disallow, and its `App.tsx` gates admin on `localStorage`. All match observed production exactly.

### C.2 API surface difference

`git ls-tree 843dfb7 api` contains only:

```
api/_lib/auth.ts, api/_lib/store.ts,
api/admin/login.ts, api/admin/logout.ts, api/admin/rfqs.ts, api/admin/session.ts,
api/rfq/submit.ts
```

Live probes confirm the consequence: `/api/rfq/upload` → `404` and `/api/admin/attachments?id=x` → `404` (Vercel `NOT_FOUND`), while `/api/rfq/submit` exists (`405` on GET) and admin APIs return `401`.

`git diff --stat 843dfb7 HEAD -- api vercel.json public/robots.txt public/sitemap.xml` shows **1,299 insertions / 151 deletions across 13 files**, including the two new endpoints and all security headers.

### C.3 Production persistence (source-confirmed, not inferred)

`843dfb7:api/_lib/store.ts` (148 lines) contains:

- `const TMP_FILE = path.join(os.tmpdir(), 'samplinghub_rfqs.json')` (line 73)
- `let memoryStore: StoredRFQ[] = [...SEED_RFQS]` (line 76)
- `addRFQ()` prepends to `memoryStore` and writes `TMP_FILE` (lines 108–121)
- no `fetch`, no Redis, no Supabase, no durable database
- `843dfb7:api/rfq/submit.ts` imports `addRFQ` (line 2) and calls it (line 82)

Therefore every production RFQ exists only for the life of a serverless instance. This is **worse than the reported branch defect** and is the single highest-impact live issue.

### C.4 Live indexing and static-file behaviour

- `/llms.txt` and `/.well-known/ard.json` return `200 text/html` (SPA fallback), not `text/markdown` / `application/json`. The files are not deployed.
- Every route returns the homepage shell with `canonical: /`, so all 16 sitemap pages canonicalise to the homepage. Prerender/SEO work is not live.
- `/admin` and `/admin/login` are crawlable (`index, follow`, canonical `/`, no robots disallow).

---

## D. Live HTTP security evidence

All values below are **observed live responses** on 11 Nov 2026, except where marked "source".

### D.1 Response headers

`GET /` and `GET /admin`:

```
HTTP/1.1 200 OK
Access-Control-Allow-Origin: *
Cache-Control: public, max-age=0, must-revalidate
Content-Type: text/html; charset=utf-8
Server: Vercel
Strict-Transport-Security: max-age=63072000
X-Vercel-Cache: HIT
```

**Absent:** `Content-Security-Policy`, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-*`.

### D.2 Authentication endpoints (unauthenticated)

| Request | Observed |
| :--- | :--- |
| `GET /api/admin/session` | `401 {"authenticated":false,"error":"Unauthorized or expired session"}` |
| `GET /api/admin/rfqs` | `401 {"error":"Unauthorized: Admin session required"}` |
| `GET /api/admin/attachments?id=x` | `404` Vercel `NOT_FOUND` (route absent) |
| `GET /api/rfq/upload` | `404` Vercel `NOT_FOUND` (route absent) |
| `GET /api/rfq/submit` | `405 {"error":"Method not allowed"}` |

Auth gating on the two admin data endpoints is correct at the edge of the API.

### D.3 CORS

```
OPTIONS /api/admin/login
Origin: https://evil.example
→ 204
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: POST, OPTIONS
Access-Control-Allow-Headers: Content-Type, Authorization
```

The same wildcard is returned on `GET /api/admin/session`, `/api/admin/rfqs` and `/api/rfq/submit`. Production reflects no origin allowlist.

### D.4 Cross-origin request handling

```
POST /api/admin/login
Origin: https://evil.example
Content-Type: application/json
{}
→ 400 {"error":"Missing email or password"}
```

A pre-hardening handler accepts the cross-origin request instead of rejecting it with `403`. No credential was supplied.

### D.5 Cookie flags (observed, from logout response)

```
Set-Cookie: samplinghub_admin_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0
```

This matches `843dfb7:api/admin/login.ts` (source): `SameSite=Lax`, `Max-Age=604800` (7 days), `Secure` only when `NODE_ENV=production`. Note: `VERCEL_ENV` is not consulted, so a preview deployment can issue a non-Secure cookie.

### D.6 Client-side admin auth (observed in deployed bundle)

Decompiled strings from `assets/index-CPYKmBiu.js`:

- `localStorage.getItem("samplinghub_admin_token")` gates the dashboard route.
- `Authorization: Bearer ${token}` is sent by the admin dashboard chunk.
- `localStorage.removeItem("samplinghub_admin_token")` on logout.
- `samplinghub_rfq_submissions` is also written to `localStorage` (client-side RFQ buffer).

Source confirmation: `843dfb7:api/admin/login.ts` returns `token` in the JSON body (line 109) and sets the cookie separately.

### D.7 TLS and redirects (observed)

- Certificate: Let's Encrypt `CN=www.samplinghub.world`, issuer `C=US, O=Let's Encrypt, CN=YR1`, valid 26 Sep 2026 – 25 Dec 2026.
- Apex `https://samplinghub.world/admin` → `308` → `https://www.samplinghub.world/admin`.
- HSTS present (`max-age=63072000`) but no `includeSubDomains`, no `preload`.

### D.8 Deployed bundle secret scan (observed)

Downloaded entry and admin chunks were scanned for `mumbai2025`, `AIza…`, `service_role`, `SUPABASE_SERVICE`, `GEMINI_API_KEY`, `eyJhbGciOi…`: **0 hits**. No live credential is exposed in the deployed JavaScript.

---

## E. CRM persistence execution traces (P0-1)

Target: `api/admin/rfqs.ts`, `api/_lib/store.ts` at HEAD `814ffdf`.

### E.1 GET `/api/admin/rfqs`

```
1. applyCors()                                    rfqs.ts:14
2. auth = getSessionFromRequest(req)              rfqs.ts:28
3. auth invalid → 401                             rfqs.ts:30-34
4. rawRfqs = await retrieveAllRFQs()              rfqs.ts:56
      └─ isProductionEnvironment() && !isSupabaseConfigured()
             → throw STORAGE_UNCONFIGURED          store.ts:341-348
      └─ configured → supabaseFetchAllRFQs()       store.ts:350-352
             └─ GET {SUPABASE_URL}/rest/v1/rfqs?select=*,rfq_attachments(*)
                                                   store.ts:262-300
      └─ otherwise → getAllRFQs() (memory + /tmp)  store.ts:356-359
5. map downloadUrl for attachments                rfqs.ts:57-66
6. 200 { success, count, rfqs }                   rfqs.ts:69-77
```

**Result:** in a Supabase-configured production, the list comes **only** from Supabase.

### E.2 PATCH status

```
1. origin check (non-GET)                         rfqs.ts:22-27
2. cookie session verified                        rfqs.ts:28-35
3. retrieveAllRFQs() → Supabase rows              rfqs.ts:101
4. existing = rfqs.find(r => r.id === id)         rfqs.ts:102
      → 404 when absent                           rfqs.ts:103-107
5. merge internalNote into existing.internalNotes rfqs.ts:109-111
6. updated = updateRFQStatus(id, {...})           rfqs.ts:113-119
      └─ loadFromFile()                           store.ts:399
      └─ memoryStore.findIndex                    store.ts:400
      └─ memoryStore[index] = {...}               store.ts:404-407
      └─ saveToFile() → os.tmpdir()               store.ts:408, 153
      └─ returns local record or null             store.ts:409
7. 200 { success: true, rfq: updated }            rfqs.ts:121-122
```

**No Supabase mutation occurs.** `store.ts` exposes `supabaseInsertRFQ()` and `supabaseFetchAllRFQs()` only; there is no update or delete function. `updateRFQStatus()` is synchronous and has no `fetch`.

### E.3 PATCH internal note / deal value / partner

Identical path: all three fields are merged locally and written to `/tmp`. Note that `estimatedValueUsd` is coerced with `Number()` (rfqs.ts:117) — no validation for `NaN`, negatives or overflow before it is stored.

### E.4 DELETE

```
1. cookie session verified                        rfqs.ts:28-35
2. id from body                                   rfqs.ts:126-133
3. deleteRFQ(id)                                  rfqs.ts:136
      └─ memoryStore.filter (local)               store.ts:416-425
4. false → 404                                   rfqs.ts:137-141
5. true  → 200 { success: true }                  rfqs.ts:143-144
```

With Supabase configured, `deleteRFQ()` always sees an empty local array (fresh instance), returns `false`, and the endpoint returns `404` for every real RFQ. If the same instance previously served GET, the local array is still empty because GET never hydrates it. Delete is 100% broken in production-shaped deployments.

### E.5 False-success analysis

- PATCH returns `200 success: true` while `updated` may be `null` (when the local lookup misses). No affected-row count is checked.
- DELETE can only succeed against local state that is never populated from Supabase.
- The client (`AdminDashboard.tsx:189`, `:230`, `:259`) reloads only when `!patchRes.ok`. A 200 therefore leaves the optimistic UI in place, hiding the loss.

**Business impact:** status pipeline, internal notes, deal valuation and partner assignment are silently lost; deletes fail; the CRM cannot be trusted for revenue reporting.

**Minimal correction:** add `supabaseUpdateRFQ(referenceId, patch)` and `supabaseDeleteRFQ(referenceId)` using PostgREST `PATCH/DELETE /rest/v1/rfqs?reference_id=eq.<id>` with `Prefer: return=representation`, select them through the same `isSupabaseConfigured()` gate as `retrieveAllRFQs()`, reject zero-row updates, and return 503 on storage failure.

### E.6 Production (`843dfb7`) variant

GET/PATCH/DELETE all use the local `/tmp` array. There is no Supabase. PATCH/DELETE succeed only within a warm instance and are lost on cold start; RFQs themselves are lost the same way. Verified by source, not by creating a live RFQ (prohibited).

---

## F. Attachment download execution traces (P0-2)

Target: `api/admin/attachments.ts` at HEAD.

```
1. applyCors                                        attachments.ts:6
2. method must be GET                               attachments.ts:13-19
3. auth = getSessionFromRequest(req)                attachments.ts:22
      → 401 if invalid                              attachments.ts:24-28
4. attachmentId = ?id                               attachments.ts:31-40
5. attachment = getAttachmentById(attachmentId)     attachments.ts:43
      └─ loadFromFile()                             store.ts:447-449
      └─ attachmentStore.find(a => a.id === id)     store.ts:450
      └─ attachmentStore is populated ONLY by
         addAttachment() in the same process        store.ts:428-445
6. if !attachment → 404                             attachments.ts:44-48
7. if Supabase configured && storagePath:
      GET {SUPABASE_URL}/storage/v1/object/authenticated/rfq-attachments/{path}
      with service-role key                         attachments.ts:55-70
8. else if dataBase64 → serve local buffer          attachments.ts:79-97
9. else → 200 metadata JSON                         attachments.ts:99-111
```

### F.1 Root cause

`/api/admin/rfqs` (GET) maps Supabase attachment rows to objects with the **database UUID** as `id` and a `downloadUrl` of `/api/admin/attachments?id=<uuid>` (`rfqs.ts:57-66`). The download handler then looks that UUID up in the **local** `attachmentStore`, which is never seeded from Supabase. Result: `404` for every attachment uploaded through `/api/rfq/upload`, because that route (`upload.ts:208`) registers attachments in the local store of the *upload* instance, not the *download* instance.

This is confirmed by live production returning Vercel `404` for the route, and by the HEAD trace above for the hardened branch. The defect is architectural, independent of deployment.

### F.2 Additional weaknesses

- No ownership/RFQ-association check: any valid admin session can fetch any attachment ID, which is acceptable for a single-admin model but not for future multi-user roles.
- `Content-Disposition` interpolates `attachment.name` unescaped (`attachments.ts:75-77`). Upload sanitises names to `[\w.-]`, but rows created by other paths are not guaranteed to be safe.
- Supabase objects are fetched with the **service-role key** and streamed; `Cache-Control: private, max-age=3600` (`:74`) is reasonable, but the bucket must remain private and the service key must never reach the client.
- Fallback `200 metadata JSON` instead of `404` can make a missing binary look like a successful download.

### F.3 Required secure architecture

1. Authenticate the admin session (cookie only).
2. Query `rfq_attachments` and its parent `rfqs` by attachment UUID, filtering to rows the admin may see.
3. Return a **short-lived signed URL** (`storage/v1/object/sign/...`, 60–120 s) with `Content-Disposition: attachment`, or stream server-side with `Content-Type` from the DB row.
4. Never expose a public bucket URL; never return the service-role key.
5. Return `404` for unknown IDs and `403` for a valid ID outside the caller's scope.
6. Escape any filename used in headers; prefer RFC 5987 `filename*`.

---

## G. Large-upload architecture findings (P0-3)

### G.1 Current flow

```
Browser  → FileReader.readAsDataURL(file)                 useRFQ.ts:34-44
         → base64 string (≈1.37× binary)
         → POST /api/rfq/upload {fileName, mimeType, dataBase64}   useRFQ.ts:72-80
Server   → parseJsonBody accumulates entire body as string upload.ts:40-56
         → validate extension denylist                    upload.ts:90-98
         → validate client-declared MIME allowlist        upload.ts:104-111
         → bufferLength = ceil(base64len * 3 / 4)         upload.ts:116-117
         → reject > 25 MB                                 upload.ts:119-128
         → POST Supabase storage object (service key)     upload.ts:162-176
         → addAttachment({... dataBase64})                upload.ts:208-217
After    → POST /api/rfq/submit with attachment metadata  useRFQ.ts:134-141
```

### G.2 The blocking constraint

Vercel Functions accept a maximum request body of **4.5 MB** (platform limit, documented; not measured here because uploading is prohibited). Base64 expands by 4/3, so the largest binary that can reach the handler is ~3.3 MB — versus the 25 MB check and the 25 MB DB constraint (`file_size_bytes <= 26214400`).

Consequences:
- Most phone photos (4–12 MB) and every marketing video fail at the platform edge.
- The failure is a platform `413`, not the handler's clean 25 MB error, so the client shows its generic network/attachment failure path.
- The 25 MB validation is unreachable in production and gives false assurance.

### G.3 Additional upload risks (source-confirmed)

- **No authentication or rate limiting** on `/api/rfq/upload`: anyone can write to the private bucket using the service-role key, up to the platform limit per request, indefinitely. Direct storage-cost abuse.
- **No content sniffing:** `mimeType` is supplied by the client; only a string allowlist is checked. A file with `image/jpeg` declared and arbitrary bytes is accepted and later served as `image/jpeg`.
- **No ownership binding:** `/api/rfq/submit` accepts arbitrary `attachments[].id` and `storagePath` from the public payload (`submit.ts:60-71`). An attacker can reference another submission's object path.
- **Duplicate retention:** the base64 payload is stored in `dataBase64` (`upload.ts:216`) even after successful Supabase upload, keeping up to 25 MB per file in `/tmp` for the instance lifetime.
- **Orphaned objects:** a successful storage upload followed by a failed RFQ submit leaves an unreferenced object with no cleanup job.
- **File-name handling:** `replace(/[^\w.-]/g, '_')` is reasonable, but extension is taken from the client name and can disagree with the MIME type.

### G.4 Recommended architecture

1. Server endpoint `POST /api/rfq/upload-authorize` (rate-limited, same-origin) validates declared type/size and issues a **short-lived signed upload URL** for a server-chosen object key (`rfqs/<draft-id>/<uuid>.<ext>`). No service key in the browser.
2. Browser uploads binary directly to Supabase Storage with the signed URL (supports large files; no base64, no Vercel body limit).
3. `POST /api/rfq/submit` accepts only the **server-issued object key + token**, verifies the object exists in the expected prefix, and binds it to the new RFQ in `rfq_attachments` server-side.
4. Enforce size/type again server-side on submit; sniff magic bytes in a post-upload verification step (or an Edge Function) and quarantine/reject mismatches.
5. Add per-IP/per-session rate limits and a daily upload quota; delete orphans on a schedule.
6. Alternatively, if uploads must stay same-origin, switch to `multipart/form-data` streaming and cap at ~4 MB with honest UI copy — but this does not meet the advertised 25 MB.

---

## H. Authentication and historical secret findings (P1)

### H.1 Password hashing (source `api/_lib/auth.ts`)

```
line 26: ADMIN_PASSWORD_HASH must match /^[a-fA-F0-9]{64}$/
line 74: crypto.createHash('sha256').update(`${email}:${password}`).digest('hex')
line 80: timingSafeEqual(hash, expected)
```

This is a **single unsalted SHA-256** with no work factor. Documentation (`docs/SAMPLINGHUB_ADMIN_CREDENTIAL_FORMAT_PROMPT24.md`) describes scrypt with N=16384, r=8, p=1 and a 16-byte salt, and the Redis lineage (`812454f`, `53a4cce`) implements scrypt. HEAD does not. Impact: if `ADMIN_PASSWORD_HASH` leaks (env dump, log, dashboard), the password is crackable at billions of guesses/second on commodity GPUs. A 32+ character secret mitigates this; a human-chosen password does not.

**Correction:** implement scrypt or Argon2id with a per-install random salt and a versioned hash format (`scrypt$N$r$p$salt$hash`), support verifying a legacy SHA-256 hash once, then re-hash on next successful login.

### H.2 Session handling (HEAD)

- Signed HMAC-SHA256 payload `{email, expiry}`, 8-hour TTL (`auth.ts:15`, `:84-90`).
- `HttpOnly`, `SameSite=Strict`, `Secure` when production (`:153-155`). Path `/`. No `__Host-` prefix, no `Domain` attribute.
- Cookie is the sole credential (`:144-147`); Authorization headers are intentionally ignored.
- **No revocation:** stateless token remains valid until expiry. Password change or secret rotation is the only kill switch, and rotation invalidates all sessions.
- Logout is `POST` in HEAD (`logout.ts:6`) but accepts `GET` as well (`applyCors(..., 'POST, GET, OPTIONS')`).
- Rate limit is per-instance memory: 5 attempts / 15 min / IP (`auth.ts:38-70`), reset on success. Scales with warm instances on Vercel.
- `isTrustedOrigin()` returns `true` when no `Origin` header is present (`auth.ts:215-227`), relying on `SameSite=Strict` for non-browser clients. Reasonable, but it means non-browser requests bypass the check.
- No account lockout, no MFA, no audit log of login attempts.

**Correction:** add a `sessions` table (or signed token + revocation list) keyed by a random session ID with `revoked_at`; enforce POST-only logout; move rate limiting to a shared store; log successful and failed logins with IP/UA truncation; consider TOTP for the single admin.

### H.3 Historical credential exposure

`git log -S` confirms an admin password literal existed in:

- `components/AdminLogin.tsx` at commits `e14b2e0` and `6989463`
- `docs/SAMPLINGHUB_SECURITY_CONTAINMENT_REPORT.md`, `docs/SAMPLINGHUB_COMPREHENSIVE_AUDIT_REPORT.md`, `docs/SAMPLINGHUB_PROMPT_21A_INTEGRATION_READINESS.md` at later commits

HEAD still quotes it in four docs (occurrence counts only): `SAMPLINGHUB_COMPREHENSIVE_AUDIT_REPORT.md` (1), `SAMPLINGHUB_MASTER_AUTOMATION_ARCHITECTURE_PROMPT22.md` (1), `SAMPLINGHUB_PROMPT_21A_INTEGRATION_READINESS.md` (1), `SAMPLINGHUB_SECURITY_CONTAINMENT_REPORT.md` (2), plus the Prompt 30 audit (1). The value is **not reproduced here**.

**Correction:** treat the literal as compromised and never reuse it; rotate `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET`; scrub the literal from current docs (replace with `[REDACTED_LEGACY_PASSWORD]`); plan a coordinated `git filter-repo` history rewrite **only** if the repository was ever public or shared beyond the owner, followed by force-push and re-clone of all working copies. History rewrite is a destructive, coordinated operation and is explicitly out of scope for this audit.

### H.4 Secret-shaped material

No `AIza…`, `re_…` or JWT-shaped strings exist in any commit (`git grep` across `git rev-list --all` → 0). No `.env`, `.pem` or `.key` file has ever been tracked. `.gitignore` covers `*.local` but **not** `.env`, and there is no `.env.example` documenting the eight required variables.

---

## I. Build and test results (actual output)

Run on 11 Nov 2026, Node `v26.13.0`, npm workspace unchanged.

| Check | Command | Result |
| :--- | :--- | :--- |
| TypeScript | `npx tsc --noEmit` | **FAIL (exit 2)** — `AdminDashboard.tsx(1160,34)` and `(1160,45)`: `Property 'id'/'downloadUrl' does not exist on type '{ name; type; sizeFormatted }'` |
| Production build | `npm run build` | **PASS (exit 0)** — 1,625 modules; `index-C4a8Y4Ot.js` 449.76 kB (113.81 kB gzip); 20 routes + `404.html` prerendered |
| Server security | `node scripts/test_server_security_acceptance.js` | **PASS** — 23 passed, 0 failed |
| Direct handlers | `node scripts/test_handlers_direct.js` | **CANNOT RUN (exit 1)** — `ERR_MODULE_NOT_FOUND: api/_lib/auth.js` |
| RFQ backend | `node scripts/test_rfq_backend_suite.js` | **CANNOT RUN (exit 1)** — same resolution error |
| Content/SEO | `node scripts/test_content_accuracy_and_seo.js` | **PASS** — 121 passed, 0 failed |

### I.1 Why the suites fail

`scripts/test_rfq_backend_suite.js` imports `../api/rfq/submit.ts` (line 3), which internally imports `../_lib/auth.js`; `test_handlers_direct.js` imports `login.ts` (line 3) with the same effect. Node's built-in type stripping resolves `.ts` entries but not `.js` specifiers that point at `.ts` files, and neither `tsx` nor `ts-node` is installed. `package.json` has no `test` script and no test runner dependency.

### I.2 What the passing tests actually prove

- **Security suite (23/23):** exercises the in-process auth helpers — HMAC signing/verification, expiry, timing-safe comparison, fail-closed behaviour, IP rate limits, and local store CRUD. It never calls Supabase, never restarts a process, and never covers attachments or uploads. It is a unit test of helpers, not of the deployed contract.
- **SEO suite (121/121):** static analysis of `vercel.json`, sitemap, metadata, prerender output and a `dist/` secret scan. It does not verify live responses, HTTP headers, or canonical behaviour. Production still serves one shell with `canonical: /`, proving these checks do not protect runtime SEO.

### I.3 Coverage gaps relative to this audit

No test covers: Supabase insert/update/delete, persistence across cold starts, attachment retrieval, signed-URL authorization, oversized upload rejection, MIME spoofing, attachment ownership, CSRF/origin rejection, cookie flags, admin update failure semantics, or a 200-with-no-write path. The suite's "database persistence" assertion (`test_rfq_backend_suite.js:152-158`) reads back from the same in-memory store, so it passes without any database.

---

## J. Prioritized repair plan

Estimates assume one senior full-stack engineer familiar with the codebase. Ranges include implementation, tests and review; they exclude owner-side credential/Supabase work.

### P0-1 — Persistent Supabase CRM updates and deletes

| Field | Detail |
| :--- | :--- |
| Files | `api/_lib/store.ts`, `api/admin/rfqs.ts`, `components/AdminDashboard.tsx` |
| Root cause | Write path uses local memory/`/tmp` helpers while read path uses Supabase; no update/delete adapter exists |
| Solution | `supabaseUpdateRFQ(referenceId, patch)` and `supabaseDeleteRFQ(referenceId)` via PostgREST with `Prefer: return=representation`; route PATCH/DELETE through `isSupabaseConfigured()`; 404 on zero rows; 503 on storage failure; return the persisted row |
| Database | None new; `rfqs.reference_id` is already unique; add `updated_at` trigger if absent |
| Security | Keep admin session check; validate `status` against the enum; coerce/limit `estimatedValueUsd`; cap note length; never trust client `id` beyond `reference_id` lookup |
| Acceptance | PATCH status/note/value/partner → GET reflects it in a new process; DELETE → GET excludes it; simulated PostgREST 500 → non-2xx; zero-row PATCH → 404 |
| Est. | 6–8 h |
| Depends on | Chosen storage target (Supabase, per HEAD) |
| Rollback | Revert handler + adapter; no schema change |

### P0-2 — Secure private attachment download

| Field | Detail |
| :--- | :--- |
| Files | `api/admin/attachments.ts`, `api/_lib/store.ts`, `api/admin/rfqs.ts` |
| Root cause | Download resolves IDs in the local store; Supabase rows are never hydrated there |
| Solution | Fetch `rfq_attachments` + parent `rfqs` by UUID via PostgREST; verify admin scope; stream with DB `mime_type`/`file_name` or return a 60–120 s signed URL; local store only in non-production |
| Database | None; ensure `rfq_attachments` select policy/service-role access |
| Security | Private bucket; service key server-only; escaped/RFC 5987 filename; `Cache-Control: private, no-store`; 403 outside scope; no public URLs |
| Acceptance | Valid ID → 200 with correct bytes/type; missing → 404; unauthenticated → 401; foreign/unknown ID → 403/404; expired signed URL rejected |
| Est. | 6–8 h |
| Depends on | P0-1 adapter patterns |
| Rollback | Restore previous handler; no data change |

### P0-3 — Production-safe large-file upload

| Field | Detail |
| :--- | :--- |
| Files | `api/rfq/upload.ts` (replace or retire), `api/rfq/submit.ts`, `hooks/useRFQ.ts`, `components/VideoPhotoRFQ.tsx`, new `api/rfq/upload-authorize.ts`, `docs/SAMPLINGHUB_RFQ_DATABASE_SCHEMA.md` |
| Root cause | Base64-in-JSON through a 4.5 MB-limited function; unauthenticated, unthrottled, MIME-spoofable |
| Solution | Server-issued signed upload URLs; direct browser→Storage binary upload; submit binds server-chosen object keys; server re-validates size/type; magic-byte verification/quarantine; quotas and rate limits; orphan cleanup |
| Database | Optional `upload_sessions` (id, object_key, mime, size, expires_at, consumed_at, ip_hash); `rfq_attachments` gains `upload_session_id` |
| Security | No service key client-side; per-IP/session limits; allowed MIME/extension; max 25 MB server-enforced; private bucket; object prefix scoped to a draft; reject re-use of a consumed upload token |
| Acceptance | 20 MB image/video uploads succeed; 26 MB rejected server-side; `.svg`/`.js` rejected; spoofed MIME rejected; unauthenticated authorize → 401/403; second RFQ cannot claim another's object; abandoned upload expires |
| Est. | 16–24 h |
| Depends on | Supabase Storage bucket + CORS config (owner) |
| Rollback | Feature-flag uploads off; keep metadata-only RFQ path |

### P1-1 — Password hashing and credential exposure

| Field | Detail |
| :--- | :--- |
| Files | `api/_lib/auth.ts`, `scripts/setup_admin_credentials.js` (restore from history), `docs/*` credential references |
| Root cause | Unsalted SHA-256; docs claim scrypt; password literal remains in history and docs |
| Solution | scrypt/Argon2id with random salt and versioned format; verify-and-upgrade legacy hash on next login; scrub docs; owner rotates hash and session secret |
| Database | None |
| Security | Constant-time compare; minimum password length; never log secrets; coordinated history rewrite only if repo was shared/public |
| Acceptance | Legacy hash verifies once then upgrades; 10k-iteration timing acceptable; wrong password constant-time; new hash format rejected if malformed |
| Est. | 6–10 h + owner rotation |
| Depends on | Owner action for secrets |
| Rollback | Keep legacy verifier path; revert format |

### P1-2 — Session, CSRF and auth hardening

| Field | Detail |
| :--- | :--- |
| Files | `api/_lib/auth.ts`, `api/admin/login.ts`, `api/admin/logout.ts`, `api/admin/session.ts`, `api/admin/rfqs.ts`, `api/admin/attachments.ts` |
| Solution | POST-only logout; shared-store rate limiting; login/session audit log; explicit `no-store` on all admin responses; `__Host-` cookie prefix; session revocation table; stricter `isTrustedOrigin` (reject missing Origin on mutations if clients permit); MFA option |
| Database | `admin_sessions` (id, email, created_at, expires_at, revoked_at, ip_hash, ua_hash); `admin_auth_log` |
| Security | Revoke all sessions on password change; cap TTL; rotate secret procedure documented |
| Acceptance | Logout GET → 405; revoked token → 401; 6th bad login → 429 across instances; cross-origin PATCH → 403; responses `no-store` |
| Est. | 6–8 h |
| Depends on | P1-1 |
| Rollback | Revert handlers; tokens remain valid until TTL |

### P1-3 — TypeScript and reproducible tests

| Field | Detail |
| :--- | :--- |
| Files | `components/AdminDashboard.tsx`, `package.json`, `scripts/*.js`, `tsconfig.json` |
| Root cause | Narrow attachment type; `.js` specifiers for `.ts` modules; no runner; no `test` script |
| Solution | Widen `RFQItem.attachments` to `{id?, downloadUrl?, mimeType?, sizeBytes?}`; add `tsx` (or compile tests) and `"test"`/`"typecheck"` scripts; make each suite exit non-zero on import failure; add tests for P0 paths |
| Acceptance | `npm run typecheck` and `npm test` pass from a clean install; RFQ suite runs 48 assertions; new persistence/attachment/upload tests fail before fixes and pass after |
| Est. | 6–8 h |
| Depends on | P0 fixes for new assertions |
| Rollback | None needed |

### P1-4 — CI and regression protection

| Field | Detail |
| :--- | :--- |
| Files | new `.github/workflows/ci.yml`, `package.json`, optional `.eslintrc` |
| Solution | On PR: install, typecheck, unit/handler tests, build, bundle-budget check, `git grep` secret scan, `npm audit`. Block merge on failure. Add a preview smoke test job. |
| Acceptance | A PR with the known TS error fails CI; a PR with a committed secret fails; bundle >300 kB fails |
| Est. | 6–8 h |
| Depends on | P1-3 |
| Rollback | Remove workflow |

### P2 — Remaining quality items

| Item | Files | Est. |
| :--- | :--- | :--- |
| Deploy security headers + CSP compatible with the font loader (`onload` inline handler is blocked by `script-src 'self'`) | `vercel.json`, `index.html` | 3–4 h |
| Live SEO: per-route prerender + self-referencing canonicals + noindex `/admin` + deploy `llms.txt`/`ard.json` with correct content types | `scripts/prerender_routes.js`, `vercel.json`, `public/*` | 6–8 h |
| Image diet: 16 MB → responsive AVIF/WebP, dedupe identical JPEG/WebP, correct LCP preload | `public/images/*`, `index.html`, `config/mediaAssets.ts` | 6–8 h |
| Bundle: remove unused `@google/genai`, split main chunk under 300 kB | `package.json`, `App.tsx` | 4–6 h |
| Repo hygiene: README, `.env.example` (8 vars), ignore `.env`, remove no-op `/api/(.*)` rewrite, reconcile stale docs | root, `vercel.json`, `docs/` | 3–5 h |
| Accessibility pass on admin + public flows | components | 8–12 h |

### J.1 Total estimate

| Bucket | Hours |
| :--- | :--- |
| P0 (1–3) | 28–40 |
| P1 (1–4) | 24–34 |
| P2 | 30–43 |
| **Subtotal** | **82–117** |
| Contingency (20%) | 16–23 |
| **Total** | **≈98–140 engineering hours** |

Owner-side work (not included): Supabase project + bucket + RLS + migrations, Resend domain verification, Vercel env/secrets, credential rotation, optional history rewrite.

---

## K. Estimated engineering hours by release

- **Minimum safe production release (P0 + P1-3 + P1-4):** 40–56 h.
- **Security-complete release (add P1-1, P1-2):** 52–74 h.
- **Full quality release (add P2):** 82–117 h (≈98–140 with contingency).

---

## L. Recommended release sequence

### L.1 Starting point

Use **`release/samplinghub-v2.0-unified` (`e9adecb`)** as the base, not production `main`. It is a verified ancestor of HEAD and contains the Supabase/RFQ lineage without the last four unreviewed commits. Create a working branch:

```
fix/prompt31-p0-remediation   (from e9adecb)
```

Do **not** start from `8caa1c6` (Redis) unless the owner explicitly chooses Redis over Supabase; mixing the two storage models is the main architectural risk in this repository.

### L.2 Keep production untouched

`main` (`843dfb7`) must remain the production ref until every gate below passes. Do not merge, force-push or retag `main` during remediation.

### L.3 Isolated validation

1. **Separate Supabase project** (`samplinghub-staging`), never the production project. Apply the schema migrations from `docs/SAMPLINGHUB_RFQ_DATABASE_SCHEMA.md`. Seed synthetic RFQs only.
2. **Vercel Preview** environment with staging `SUPABASE_URL`/`SUPABASE_SERVICE_ROLE_KEY`, test `RESEND_API_KEY` (or disabled), and a staging `ADMIN_PASSWORD_HASH`/`ADMIN_SESSION_SECRET`.
3. **Guardrails:** preview must not receive real customer data; no production service-role key in preview; Resend restricted to an owner test address; storage bucket private.
4. **Two-instance persistence test:** invoke PATCH/DELETE, then force a new function instance (new deployment or separate request path) and confirm the change survives — this is the test the current suites lack.
5. **Upload matrix:** 1 MB, 3 MB (boundary), 5 MB, 20 MB, 26 MB; JPEG/PNG/WebP/MP4/WebM/MOV; spoofed `.jpg` containing HTML; `.svg`, `.js`, `.exe`; unauthenticated authorize; replayed upload token.
6. **Authorization matrix:** no cookie, expired cookie, revoked cookie, valid cookie; foreign attachment ID; cross-origin PATCH/POST; GET logout.
7. **Cold-start test:** submit an RFQ, then verify it in a fresh instance via the authenticated list.

### L.4 Evidence required before merging into the release branch

- `npm run typecheck` and `npm test` green from a clean install, with the new P0 tests present.
- Preview end-to-end evidence for every P0 acceptance test, captured in the PR.
- Schema/migration diff reviewed; no destructive migration on production data.
- Secret scan of `dist/` and repo diff clean; no credential in code or docs.
- Rollback note per P0 item; feature flags for uploads if used.
- Independent review of the diff by a second engineer.

### L.5 Evidence required before production deployment

- Staging Supabase proves insert/update/delete/attachment persistence across instances.
- 20 MB upload succeeds and 26 MB is rejected by the server (not the platform).
- Signed URL expires; private bucket unreachable publicly.
- Admin cookie is `HttpOnly; Secure; SameSite=Strict`; no token in JSON or `localStorage`; logout POST-only; cross-origin mutation 403.
- Live headers include CSP, XFO, nosniff, Referrer-Policy; `/admin` is `noindex`; `llms.txt`/`ard.json` return correct types.
- Production env vars set and verified by the owner; old secrets rotated.
- Written go/no-go sign-off with the evidence links.

### L.6 Deployment mechanics

Merge into the release branch, deploy to Vercel **Preview**, run the acceptance script against the preview URL, then promote the same build to production. Do not rebuild between preview verification and production promotion. Keep `main` history intact; tag the verified commit.

---

## M. Outstanding risks and unverified claims

1. **Authenticated behaviour was not exercised.** No admin credentials were used, so login/logout/CSRF enforcement, PATCH/DELETE, and attachment streaming are established from source and unauthenticated HTTP evidence, not from a live authenticated session.
2. **Production lead loss is source-confirmed, not reproduced.** No RFQ was submitted (prohibited). The `/tmp`-only store at `843dfb7` is unambiguous in code, but the exact retention window depends on Vercel instance lifetime.
3. **Vercel 4.5 MB body limit is a documented platform limit, not measured here.** No upload was attempted.
4. **Supabase project state is unknown.** Whether the production project, `rfqs`, `rfq_attachments`, `notification_logs`, RLS policies and the `rfq-attachments` bucket exist cannot be verified without credentials; HEAD's code assumes them.
5. **Resend domain verification is unknown.** `notifications@samplinghub.world` must be verified or every send fails; the code treats failures as non-fatal, so RFQs persist while alerts silently fail.
6. **Repository visibility is unknown to this host.** If it has ever been public, the historical password must be treated as fully compromised and history rewrite considered.
7. **Two divergent hardening lineages remain unreconciled.** Choosing Supabase vs Redis, and scrypt vs SHA-256, is a prerequisite decision not made by this audit.
8. **"50/50 tests pass" and "production verified" claims in `docs/` are not reproducible** in this environment; treat earlier audit documents as historical, not authoritative.
9. **No live authenticated screenshots or browser checks** were taken; the Prompt 30 live findings stand as HTTP-level evidence only.

---

## N. Final release recommendation

**A. PRODUCTION RELEASE BLOCKED — P0 DATA INTEGRITY ISSUES.**

Do not deploy `814ffdf`, `e9adecb` or any branch as-is. Production currently loses customer RFQs on cold start and has no upload/attachment capability; the hardened branch still loses admin edits, cannot download cloud attachments, and cannot accept large uploads. Both states fail the minimum bar for a CRM that handles revenue-bearing customer data.

Release becomes eligible for isolated preview testing only after P0-1, P0-2 and P0-3 are implemented with the acceptance tests above. Production promotion additionally requires P1-3/P1-4 (reproducible checks) and the security evidence in L.5. The recommended path is: branch from `e9adecb` → fix P0s on a staging Supabase → add tests/CI → preview acceptance → rotate credentials → promote one verified build.

---

## Appendix — audit execution record

| Item | Value |
| :--- | :--- |
| Branch at audit | `fix/samplinghub-ard-endpoint-correction` |
| HEAD | `814ffdfed9922b2680766adb6a36accdf33c995c` |
| Working tree before report | clean except `docs/audits/SAMPLINGHUB_PROMPT30_INDEPENDENT_CODE_AUDIT.md` (untracked) |
| Files modified by this audit | **None** (report file only) |
| Branches created/switched | **None** |
| Commits/merges/pushes/deploys | **None** |
| Vercel/Supabase changes | **None** |
| Credentials submitted | **None** |
| Login rate limit triggered | **No** |
| Generated output | `dist/` (gitignored, from `npm run build`) |
| Temporary downloads | removed after fingerprinting |
