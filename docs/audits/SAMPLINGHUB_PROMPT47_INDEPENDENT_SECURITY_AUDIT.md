# SAMPLINGHUB — PROMPT 47: INDEPENDENT SECURITY AUDIT OF PROMPT 46

**Auditor:** Freebuff (independent)
**Date:** 12 November 2026
**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Local path:** `C:\Users\Sanika\Downloads\Sample Swatch book`
**Branch:** `recovery/samplinghub-deals-planning`
**HEAD:** `935ab45d7055126be5a4777a55abcb85f6dc69c4` (unchanged; work uncommitted)
**Mode:** read-only audit (this report is the only file created)
**Verdict:** **B — PARTIALLY VERIFIED**

---

## 1. Executive summary

Prompt 46 closes the two critical holes Prompt 45 raised. In Supabase mode the buyer's phone
is now explicitly nulled, `internal_notes` is cleared in both adapters, historical note events
are redacted, and erasure refuses to proceed without the `is_erased` schema. Attachments are
removed from the local store, `rfq_attachments` rows are deleted, Storage objects are requested
for deletion, and the download endpoint returns 404 when the parent RFQ is erased. The workflow
now reports real step results instead of claiming an abort, retries preserve `erasedAt` and
`redactedAt`, and audit rows are deduplicated sequentially. Migration 1 now upgrades an existing
table and installs an immutability trigger; migration 2 fails fast instead of silently skipping
a missing `rfqs` table.

Six important defects remain, none of which grant unauthorised access:

1. **Storage cleanup can fail silently and be reported as complete.** `eraseRFQAttachments`
   deletes the `rfq_attachments` rows even when the Storage DELETE fails, records the failure only
   in a return value that `persistRFQErasure` **ignores**, and the endpoint then calls the
   function a second time. With the rows already gone, the second call finds no paths and returns
   no failures — so the erasure can report `status: 'complete'` while the object remains in the
   bucket with no retry path.
2. **HMAC attribution falls back to a public constant.** The pepper chain is
   `ERASURE_AUDIT_SECRET || SESSION_SECRET || 'samplinghub-audit-internal-salt-v1'`. The auth
   module uses `ADMIN_SESSION_SECRET`, not `SESSION_SECRET`, so a deployment with only the
   documented secret silently uses the committed literal — the same dictionary-invertible
   attribution Prompt 45 flagged.
3. **Audit dedupe is check-then-insert, not atomic.** Two concurrent Supabase erasures can both
   find no audit row and both insert; there is no unique constraint on
   `(rfq_reference, type='deal.erasure_logged')` and no advisory lock.
4. **The immutability trigger can be bypassed with `TRUNCATE`.** Row-level triggers do not fire
   on TRUNCATE, and `service_role` receives `ALL` on new tables through Supabase default
   privileges (the migration never revokes `truncate`/`delete` from it).
5. **Orphaned attachments are still served.** `retrieveAttachmentById` treats a missing
   `rfqs` embed as “not erased”, and `getAttachmentById` serves a local record with no `rfqId`;
   either case bypasses the parent-erasure guard.
6. **The constraint-replacement heuristic in migration 1 is fragile** (`pg_get_constraintdef LIKE
   '%type%in%'`) and the follow-up `ADD CONSTRAINT` is not guarded, so a re-run against an
   unexpected definition can fail with a duplicate constraint.

All eight gates pass (358 assertions, 255 in the security suite). The tests still do not exercise
concurrency, a real Storage failure followed by retry, orphan parents, or missing-secret
attribution.

---

## 2. Baseline and working tree

| Check | Observed | Result |
| :-- | :-- | :-- |
| Repository root | `C:/Users/Sanika/Downloads/Sample Swatch book` | ✔ |
| Branch | `recovery/samplinghub-deals-planning` | ✔ |
| HEAD | `935ab45d7055126be5a4777a55abcb85f6dc69c4` | ✔ |
| Worktree | Prompt 46 changes uncommitted; `api/admin/attachments.ts` newly modified | ✔ expected |
| Stash | `e9b2e494bb9c8ef391f28fa8cc2bdc863769ac86` | ✔ intact |
| Backup branch | `backup/samplinghub-pre-recovery-stash` = `e9b2e49…` | ✔ |
| PostHog | `50cadf093d44503f0972fb2d23260b8eb94da9b4`, not an ancestor | ✔ isolated |
| Bundle | 34,886,853 B, complete history | ✔ |
| Prompt 45/46 reports | present | ✔ |
| Database access | none; no migration executed | ✔ |

No branch switch, reset, clean, stash operation, install, commit, push, merge or deploy occurred.

---

## 3. Prompt 46 change inventory

| File | Verified change |
| :-- | :-- |
| `api/_lib/store.ts` (848 L) | `phone?: string \| null`; `eraseRFQAttachments`; `retrieveAttachmentById` + `isParentErased`; `persistRFQErasure` clears notes, nulls phone, preserves `erasedAt`, calls attachment cleanup; PGRST204 tolerance |
| `api/admin/attachments.ts` (114 L) | Uses `retrieveAttachmentById`; 404 when `isParentErased` |
| `api/admin/rfqs.ts` (422 L) | 409 `RFQ_ERASED` on note addition to an erased RFQ |
| `api/_lib/events.ts` (641 L) | Peppered HMAC operator ID; audit dedupe; stored `redactedAt` returned; erasure rows excluded |
| `api/admin/events/redact.ts` (231 L) | Four-step state machine, `stepResults`, `pending_cleanup` 503 |
| `supabase/migrations/202611110001_deal_events.sql` (97 L) | varchar(64) upgrade, dynamic type-constraint replacement, immutability trigger |
| `supabase/migrations/202611120002_rfqs_erasure_and_closure.sql` (15 L) | `alter table public.rfqs` fail-fast |
| `scripts/test_deals_security.js` (1,060 L) | 255 assertions |

---

## 4. Attachment erasure findings

**Works:**

- Local: `eraseRFQAttachments` filters `attachmentStore` by `rfqId` and persists the file.
- Supabase: resolves the DB RFQ UUID, lists `rfq_attachments`, calls the bucket delete endpoint
  with `{ prefixes }`, then deletes the rows.
- Endpoint: authenticates first, then 404s when `attachment.isParentErased` is true.
- Repeated cleanup is safe: the local filter is idempotent, and an empty row set produces no work.

**Defects:**

1. **Storage failure is reported as success (high).** The storage result is pushed to
   `result.failures`, but row deletion still runs and the function returns; `persistRFQErasure`
   calls `eraseRFQAttachments(id)` and **discards the result**. The endpoint then calls it again;
   rows are gone, so the second call returns `failures: []` and `attachmentsCleaned: true`. Final
   response can be `status: 'complete'` with the object still in the bucket, and there is no
   remaining path (rows deleted) to discover or retry it.
2. **No reconciliation record (high).** Nothing persists “storage delete failed for path X”, so
   an operator has no queue to drain; the failure exists only in a transient 503 response that the
   second call suppresses.
3. **Orphan attachments bypass the guard (high).** `retrieveAttachmentById` sets
   `parentErased = Boolean(row.rfqs?.is_erased)`; a missing/embedded-null parent is treated as not
   erased and the file is served. Local `getAttachmentById` serves any record whose `rfqId` is
   absent. Uploads created before RFQ submission have no `rfqId` until linked, so this is
   reachable.
4. **Row deletion is not conditional on storage success**, so a partial Storage failure destroys
   the metadata needed to retry (see 1).
5. **Metrics are inaccurate:** on a retry the endpoint reports `attachmentsRemoved: 0` even
   though the first pass removed them, and `storageObjectsRemoved` counts requested paths on any
   2xx rather than confirmed deletions.
6. **Cache header:** downloaded bytes are sent with `Cache-Control: private, max-age=3600`, so a
   previously fetched attachment can be served from the browser cache after erasure; the server
   guard cannot revoke an already-cached copy.

---

## 5. Phone and internal notes findings

**Phone — fixed.** `persistRFQErasure` sets `phone: null`, `RFQUpdateFields` allows
`string | null`, and `supabasePatchRFQ` maps it when `!== undefined`, so PostgREST receives an
explicit JSON `null`. Local mode sets `undefined` and deletes the property. ✔

**Notes — fixed.**

- Supabase erasure sends `internal_notes: []`.
- Local erasure sets `internalNotes: []` (the old `@`/`+` filter is gone).
- `PATCH /api/admin/rfqs` returns **409 `RFQ_ERASED`** when `internalNote` is supplied on an
  erased record; status/partner/value updates remain allowed and use `[Redacted Company]`.
- Historical `deal.note_added` events carry only `noteLength`, and all event summaries/metadata
  are replaced, so note text cannot resurface through the feed.

**Residual:** the erased record still accepts `partnerAssigned` and `estimatedValueUsd`; neither
is personal data. `legalHold` can be toggled on an erased record (harmless, but produces an
event with `[Redacted Company]`).

---

## 6. Retry safety and partial failure

**Improved:**

- Each step is wrapped individually; `stepResults` truthfully records success/failure.
- Failure returns **503** with `status: 'pending_cleanup'` and `code: ERASURE_PARTIAL_FAILURE`,
  replacing the false “aborted” message.
- Retry preserves `erasedAt` in both adapters (Supabase reads the current record first).
- `redactDealEvents` returns the stored `metadata.redactedAt` on repeat calls in both adapters.
- Audit dedupe returns the existing row for sequential retries; the local path is effectively
  atomic because there is no `await` between check and append.
- Forced-failure tests cover attachment, event and audit stages and confirm a later retry reaches
  `complete`.

**Remaining:**

1. **Concurrent Supabase erasure can duplicate audit rows (high).** The dedupe is
   `SELECT … LIMIT 1` followed by `INSERT`, with an `await` between; two requests can both see
   none. There is no unique partial index on `(rfq_reference)` where `type = 'deal.erasure_logged'`
   and no `pg_advisory_xact_lock`. The test suite is sequential and does not exercise this.
2. **A “complete” retry after storage failure is false (high)** — see §4.1; `stepResults` reflects
   only the second, empty pass.
3. **No compensation/rollback:** if event redaction fails after RFQ anonymisation, the record is
   erased with events still containing summaries (they no longer contain the name only if the
   summary was masked by erasure; historical `deal.created` summaries still hold the name). The
   response is honest (`pending_cleanup`), but the PII remains until retry.
4. **Audit integrity depends on order:** if the audit append fails, data is erased but no record
   exists; retry creates it. Acceptable, but there is no “erasure pending” marker on the RFQ.
5. **Idempotency of attachments:** `persistRFQErasure` and the endpoint both call
   `eraseRFQAttachments`, doubling network work and masking the first call's failures.

---

## 7. Migration review

### 7.1 `202611110001_deal_events.sql`

**Correct:**

- `varchar(64)` on create and `alter column … type varchar(64)` for existing tables.
- Dynamic drop of type check constraints, then re-add with all eight types including
  `deal.erasure_logged`; preserves existing valid rows (all old values remain legal).
- `revoke all … from anon, authenticated`; `grant select, insert, update … to service_role`.
- `force row level security`.
- `protect_erasure_audit_events()` trigger blocks UPDATE/DELETE on `deal.erasure_logged` rows
  and is re-created idempotently with `drop trigger if exists`.
- No destructive statements.

**Defects / unverified:**

1. **Constraint discovery is heuristic.** `pg_get_constraintdef(oid) LIKE '%type%in%'` may match
   nothing (leaving the old constraint in place, then `ADD CONSTRAINT` fails on a duplicate name)
   or match unrelated checks. A named lookup (`conname = 'deal_events_type_check'` plus the
   original generated name) would be deterministic. The `ADD CONSTRAINT` itself is unguarded.
2. **`TRUNCATE` bypasses the trigger.** Row-level BEFORE triggers do not fire on TRUNCATE, and
   `service_role` inherits `ALL` (including TRUNCATE) from Supabase default privileges; the
   migration does not revoke `truncate` or `delete` from it. “Cannot be deleted” is not enforced
   against `TRUNCATE`. A statement-level trigger does not solve TRUNCATE either; use a
   `BEFORE TRUNCATE` trigger, revoke TRUNCATE, or move audit rows to a separate table with
   restricted grants.
3. **Trigger function is SECURITY INVOKER** (default) — acceptable because it only raises, but
   the function is executable by PUBLIC and lives in `public`; a future `SECURITY DEFINER` change
   would need a pinned `search_path`.
4. `FORCE RLS` interacts with owner/`BYPASSRLS` as before — still staging-only knowledge.

### 7.2 `202611120002_rfqs_erasure_and_closure.sql`

- Now `alter table public.rfqs` (fails fast if absent). ✔
- Adds the four columns with safe defaults/nullability and three partial indexes. ✔
- Idempotent via `if not exists`. ✔
- No grants/RLS review; new columns inherit table privileges, which are not described anywhere in
  the repository. The real `public.rfqs` DDL is still absent, so column types, constraints,
  ownership and grants remain **unverified**.
- Application tolerance is real: `supabasePatchRFQ` detects PGRST204/“Could not find … column”
  and either fails fast for erasure (`SCHEMA_PREREQUISITE_MISSING`) or strips
  `closed_at`/`legal_hold` and retries for normal updates. ✔

**Ordering:** migration 1 is independent; migration 2 must precede any erasure or closure write.
Not documented in the SQL files themselves.

---

## 8. Operator attribution findings

`computeAttributableOperatorId` implements HMAC-SHA256 over the lower-cased, trimmed email and
returns `admin:` + 16 hex chars, so raw emails never reach the audit event. ✔

**Defects:**

1. **Public fallback pepper (high).** `ERASURE_AUDIT_SECRET || SESSION_SECRET ||
   'samplinghub-audit-internal-salt-v1'`. The documented auth secret is `ADMIN_SESSION_SECRET`,
   not `SESSION_SECRET`, so a correctly configured deployment that has not added the new variable
   uses the committed literal — dictionary inversion of an email is then trivial. Attribution
   fails open rather than refusing to record.
2. **No key versioning.** Rotating the pepper changes every operator ID, breaking longitudinal
   audit linkage with no `key_version` field.
3. **No minimum length/entropy check** on the configured secret, unlike `auth.ts` which rejects
   short session secrets.
4. **Pepper is not isolated by purpose** — reusing a generic `SESSION_SECRET` for HMAC couples two
   security domains.

---

## 9. Application behavior review

| Path | Erased-record behavior | Verdict |
| :-- | :-- | :-- |
| `GET /api/admin/rfqs` | anonymised fields; attachments empty after cleanup | ✔ (unless cleanup silently failed) |
| `PATCH` status/partner/value | allowed; summaries use `[Redacted Company]` | ✔ |
| `PATCH` note | 409 `RFQ_ERASED` | ✔ |
| `POST /api/admin/qualify` | 409 `RFQ_ERASED` | ✔ |
| `GET /api/admin/events` | no PII; erasure audit visible | ✔ |
| `GET /api/admin/attachments?id=` | 404 when parent known-erased | ⚠ orphan/parent-lookup gap |
| `POST /api/admin/events/redact` | authenticated, origin-checked, reason-code bounded | ✔ |
| `DELETE /api/admin/rfqs` | still allowed on erased records | ✔ (no PII reintroduction) |
| `PATCH legalHold` | allowed on erased records; masked summary | ✔ |
| RFQ submit | unaffected | ✔ |

Migration-dependent operations return truthful errors: erasure fails fast with
`SCHEMA_PREREQUISITE_MISSING`; normal status updates strip unmigrated `closed_at`/`legal_hold`
and retry. No path reintroduces names, emails, phones or note text on an erased record.

---

## 10. Regression-test quality

**Strengths:** 255 assertions; Supabase-mode block with a fetch interceptor; phone `null`
payload assertion; Storage DELETE request assertion; attachment 404 before/after; note erasure and
409 re-population block; peppered ID shape; dedupe after forced audit failure; calendar-month and
leap-year retention; migration string checks.

**Gaps:**

1. **No concurrency test** — the audit dedupe race and double-erasure interleaving are untested.
2. **Storage-failure path is simulated at the hook, which returns before any deletion.** The
   realistic sequence (storage DELETE fails, rows still deleted, retry reports complete) is never
   exercised, which is exactly how the false-success defect survives.
3. **No orphan-parent test** (missing `rfqs` embed, attachment without `rfqId`).
4. **No secret-fallback test** — attribution with `ERASURE_AUDIT_SECRET` unset is not checked,
   so the public-literal fallback passes unnoticed.
5. **No TRUNCATE/immutability test** (cannot be done locally; should be a staging checklist item).
6. **Migration assertions are `String.includes`** — they verify text, not constraint replacement,
   trigger behaviour or upgrade on an existing table.
7. Test creates the attachment with an explicit `rfqId`, so the unlinked-upload case is missed.

---

## 11. Independent test execution

| # | Command | Result | Exit |
| :-- | :-- | :-- | --: |
| 1 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_security.js` | **255 passed, 0 failed** | 0 |
| 2 | `node scripts/test_server_security_acceptance.js` | 23 passed, 0 failed | 0 |
| 3 | `node scripts/test_deals_slice.js` | 24 passed, 0 failed | 0 |
| 4 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_handlers.js` | 28 passed, 0 failed | 0 |
| 5 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_remediation.js` | 28 passed, 0 failed | 0 |
| 6 | `npm test` | **358 passed, 0 failed** (23+24+28+28+255) | 0 |
| 7 | `npx tsc --noEmit` | no output | 0 |
| 8 | `npm run build` | 20 routes + `404.html`; entry 426.92 kB / 108.42 kB gzip | 0 |

The reported 358 figure is accurate.

---

## 12. Migration verification status

| Layer | Status |
| :-- | :-- |
| SQL syntax review | Passes visual review; likely valid PostgreSQL 15 |
| Existing-table upgrade logic | **Unverified** — constraint discovery heuristic and duplicate-add risk |
| Trigger behaviour | **Unverified** — no database executed; TRUNCATE bypass identified statically |
| Grants/RLS | **Unverified** — real `rfqs` grants/DDL absent |
| `rfqs` column compatibility | **Unverified** — table DDL not in repository |
| Storage bulk-delete API contract | **Unverified** — endpoint/payload not exercised against Supabase |

No migration was executed and no Supabase connection was made.

---

## 13. Remaining risks

### Critical
None that grant unauthorised access. The erasure feature no longer leaves phone or notes in
place; the remaining attachment issue is a retention/truthfulness defect rather than exposure.

### High
1. Storage deletion failure → rows deleted → retry reports `complete` with the object retained
   and no reconciliation path.
2. HMAC pepper silently falls back to a committed literal (wrong env var name in the chain).
3. Audit dedupe check-then-insert race can create duplicate `deal.erasure_logged` rows.
4. Orphan/missing-parent attachments bypass the erased-parent 404 guard.
5. `TRUNCATE` bypasses the audit immutability trigger; `truncate`/`delete` are not revoked from
   `service_role`.
6. Migration 1 constraint replacement is heuristic and the add is unguarded.

### Medium
7. Attachment bytes cached for one hour (`private, max-age=3600`).
8. Double attachment cleanup masks first-pass failures and reports `attachmentsRemoved: 0` on retry.
9. No key version for operator IDs; rotation breaks audit linkage.
10. Erasure has no durable “pending” marker on the RFQ; a failed run is only visible in logs.
11. Migration tests are text assertions; no staging evidence.
12. `redact.ts` header still says “Atomically”, contradicting the state machine.

### Low
13. `storageObjectsRemoved` counts requested paths, not confirmed deletions.
14. `retrieveAttachmentById` silently falls back to local lookup on PostgREST error.
15. Trigger function is executable by PUBLIC and unpinned (`search_path`).

---

## 14. Exact required corrections

1. **Make storage cleanup authoritative and retryable:** delete `rfq_attachments` rows only after
   Storage deletion succeeds, or persist a `pending_storage_paths` record (or keep rows until
   confirmed) so a retry can find them. Propagate `eraseRFQAttachments` failures from
   `persistRFQErasure` into `stepResults` instead of discarding them.
2. **Stop double cleanup:** call attachment erasure in exactly one place, or make the second call
   return the accumulated status rather than an empty success.
3. **Fail closed on missing attribution secret:** require `ERASURE_AUDIT_SECRET` (≥32 chars) in
   production and throw if absent; remove the literal fallback and the `SESSION_SECRET` coupling;
   add a `key_version` to the audit metadata.
4. **Make audit insertion atomic:** add a partial unique index on `(rfq_reference)` where
   `type = 'deal.erasure_logged'`, handle `23505` by returning the existing row, or take a
   `pg_advisory_xact_lock`.
5. **Close the orphan gap:** treat a missing parent as erased (`row.rfqs == null → 404`), and
   return 404 for local attachments without `rfqId`.
6. **Enforce immutability against TRUNCATE:** revoke `truncate` and `delete` from `service_role`,
   add a `BEFORE TRUNCATE` statement trigger that raises, or move erasure audit rows to a
   dedicated table.
7. **Deterministic constraint replacement:** look up by `conname` (`deal_events_type_check` and
   the original default name), guard the `ADD CONSTRAINT` with a `DO` block, and test on a copy of
   an existing table.
8. **Reduce attachment cache lifetime** or use `no-store` for erased-sensitive downloads.
9. **Persist an erasure-pending marker** on the RFQ when any step fails so operators can find and
   retry incomplete erasures.
10. **Extend tests:** concurrent erasure, storage-failure-then-retry truthfulness, orphan parent,
    missing-secret attribution, and a staging checklist for TRUNCATE/constraint/Storage API.
11. **Fix the `redact.ts` docstring** (“Atomically”) to match the resumable state machine.

---

## 15. Staging prerequisites

1. Apply migration 1 to a database that already has the Prompt 42 `deal_events` table; confirm
   the column becomes `varchar(64)`, exactly one type constraint remains with all eight values,
   and re-running the migration succeeds.
2. Verify the trigger blocks UPDATE and DELETE on `deal.erasure_logged` as `service_role`, then
   confirm the TRUNCATE behaviour (currently bypasses) and apply the revocation fix.
3. Apply migration 2; confirm columns, defaults, indexes, existing-row compatibility, and that
   `anon`/`authenticated` cannot read the new columns.
4. Run a full erasure with a real Storage object: confirm the object is gone from the bucket, the
   rows are gone, the API 404s, and exactly one audit row exists after two sequential calls.
5. Simulate a Storage failure (temporarily deny delete), confirm the response is
   `pending_cleanup`, then confirm a retry either completes or truthfully remains pending — this
   is where the current code is expected to fail.
6. Run two concurrent erasures and count audit rows.
7. Test an attachment whose `rfq_id` no longer resolves and one with no `rfqId`.
8. Confirm production credentials were never used and secrets remain server-side.

---

## 16. Final verdict

**B — PARTIALLY VERIFIED.**

The Prompt 45 critical items are genuinely fixed: phone nulling, note erasure, note-addition
blocking, attachment access denial, `erasedAt`/`redactedAt` preservation, audit dedupe for
sequential retries, schema-prerequisite errors, and migration upgrade DDL. But attachment
storage cleanup can fail and still be reported as complete with no retry path, the HMAC pepper
silently falls back to a committed literal, audit dedupe is race-prone, orphan attachments bypass
the erased-parent guard, and the immutability trigger is bypassable by TRUNCATE. These require
correction before staging sign-off. No commit, push, merge or deployment was performed; stash,
backup branch, bundle and PostHog branch remain intact.
