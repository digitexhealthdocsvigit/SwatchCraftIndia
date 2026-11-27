# SAMPLINGHUB — PROMPT 51: INDEPENDENT SECURITY AUDIT OF PROMPT 50

**Auditor:** Freebuff (independent)
**Date:** 12 November 2026
**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Local path:** `C:\Users\Sanika\Downloads\Sample Swatch book`
**Branch:** `recovery/samplinghub-deals-planning`
**HEAD:** `935ab45d7055126be5a4777a55abcb85f6dc69c4` (unchanged; all work uncommitted)
**Mode:** read-only audit — this report is the only file created
**Verdict:** **B — PARTIALLY VERIFIED**

---

## 1. Executive summary

Prompt 50 addresses every finding from Prompt 49 with real code, not keywords. The four high
items are materially improved:

- `eraseRFQAttachments` now records RFQ lookup failures, empty `dbRfqId`, attachment-listing
  failures and network exceptions, and returns early. The ten Prompt 50 scenarios are implemented
  as mocked tests.
- A durable recovery surface exists: `getPendingErasureRFQs`, `retryPendingErasure`,
  `processPendingErasures` and an authenticated `GET`/`POST /api/admin/events/cleanup` endpoint.
  The client cannot make it fire accidentally, batch size is clamped, and the POST is origin-checked.
- Attachment metadata is suppressed server-side for erased RFQs in `mapRFQRow`, `getAllRFQs`,
  `getRFQById`, `getAttachmentsByRfq` and the `api/admin/rfqs.ts` serializer, while the underlying
  rows are retained for retry.
- Migration 1 now runs an explicit duplicate precondition that raises
  `MIGRATION_PRECONDITION_FAILED` with the affected references, and migration 2 removes the
  `DEFAULT 'complete'`, backfills already-erased rows and adds a state check constraint.
- The completion stamp is verified, the configuration error is caught and returned as JSON 503,
  attachment lookup failures return 503 with distinct codes, and the key version is configurable.

However, five real defects remain, two of them capable of reproducing the Prompt 49 failure modes:

1. **The recovery lock is process-local (high).** `activeErasureLocks` is a `Set` in one Node
   process. On Vercel two instances can process the same RFQ concurrently; the Prompt 50 brief
   explicitly says not to treat this as a distributed lock, and there is no database guard,
   advisory lock or conditional update.
2. **Pending discovery hides database outages (high).** `getPendingErasureRFQs` returns `[]` on
   Supabase error, so the admin endpoint reports `count: 0` and HTTP 200 during an outage — the
   operator sees "nothing pending" instead of a service failure.
3. **The removed dynamic constraint sweep can block erasure (high).** Migration 1 now only drops
   `deal_events_type_check` and `deal_events_type_check1`. Any existing type-check constraint with
   another name survives and rejects `deal.erasure_logged`, so audit inserts fail and erasure never
   completes. The guarded `ADD CONSTRAINT` prevents a duplicate-name error but does not remove the
   stale constraint.
4. **`mapRFQRow` re-labels a null status as `complete` for erased rows (medium-high).** Because of
   `row.erasure_status || (isErased ? 'complete' : undefined)`, the new completion check
   (`updated.erasureStatus === 'complete'`) can pass when the database value is actually `null`,
   weakening the truthfulness fix it was meant to guarantee.
5. **Storage 404 classification is body-text matching (high).** Any 404 whose body contains
   "not found" — including a reverse-proxy HTML "404 Not Found" page or a wrong-route 404 — is
   treated as proof the object is absent, deleting the row and reopening the retention defect.

No unauthorised access, PII reintroduction through a guarded API, or cross-RFQ deletion was found.
The remaining problems are concurrency, truthfulness and migration robustness, so the verdict is B.

---

## 2. Baseline and preservation

| Check | Observed | Result |
| :-- | :-- | :-- |
| Repository root | `C:/Users/Sanika/Downloads/Sample Swatch book` | ✔ |
| Branch | `recovery/samplinghub-deals-planning` | ✔ |
| HEAD | `935ab45d7055126be5a4777a55abcb85f6dc69c4` | ✔ |
| Worktree | Prompt 46/48/50 uncommitted; only this report added | ✔ |
| Stash | `e9b2e494bb9c8ef391f28fa8cc2bdc863769ac86` | ✔ intact |
| Backup branch | `backup/samplinghub-pre-recovery-stash` = `e9b2e49…` | ✔ |
| PostHog | `50cadf093d44503f0972fb2d23260b8eb94da9b4`, not an ancestor | ✔ isolated |
| Migrations | `202611110001` (6,057 B), `202611120002` (1,935 B) | ✔ |
| Database / Supabase | not contacted; no SQL executed | ✔ |

No reset, clean, stash, checkout, commit, push, merge, deploy or credential change occurred.

---

## 3. Prompt 50 changed-file inventory

| File | Verified change |
| :-- | :-- |
| `api/_lib/store.ts` (901 L) | Lookup/listing/network failures recorded in `eraseRFQAttachments`; storage 404 body sniffing; `attachments: []` for erased rows in `mapRFQRow`, `getAllRFQs`, `getRFQById`, `getAttachmentsByRfq`; `retrieveAttachmentById` throws `STORAGE_UNAVAILABLE`; `erasureStatus` union extended with `failed`/`null` |
| `api/_lib/deals-cleanup.ts` (new, 8.2 KB) | Discovery, per-RFQ retry, in-memory lock, bounded batch |
| `api/admin/events/cleanup.ts` (new, 2.8 KB) | Authenticated GET/POST recovery endpoint, origin check, `no-store` |
| `api/admin/events/redact.ts` | Operator-ID config error → 503 JSON; completion stamp verified; 503 when stamp fails |
| `api/admin/attachments.ts` | 503 for lookup/stream failures; distinct 404 codes (`ATTACHMENT_NOT_FOUND`, `PARENT_ERASED`, `ORPHAN_ATTACHMENT`, `STORAGE_OBJECT_NOT_FOUND`) |
| `api/admin/rfqs.ts` | Serializer blanks attachments for erased RFQs |
| `api/_lib/events.ts` | `getErasureAuditKeyVersion()` (`ERASURE_AUDIT_KEY_VERSION`, default 1) stamped in metadata |
| `supabase/migrations/202611110001_deal_events.sql` | Duplicate precondition block; guarded `ADD CONSTRAINT`; dynamic constraint loop removed |
| `supabase/migrations/202611120002_rfqs_erasure_and_closure.sql` | `erasure_status` default null; backfill for erased rows; `rfqs_erasure_status_check` |
| `scripts/test_deals_security.js` (1,879 L) | 284 → 337 assertions, Section F.4 |

---

## 4. Finding-by-finding verification (Prompt 49)

### 4.1 Supabase lookup false success — corrected

`eraseRFQAttachments` now:

- returns with `RFQ lookup returned HTTP <status>` when `!rfqRes.ok`;
- returns with `RFQ '<ref>' not found … (missing internal rfq_id)` when the row is absent;
- returns with `Attachment listing returned HTTP <status>` when `!attRes.ok`;
- treats an empty `attRows` array as a genuine zero-attachment success;
- deletes rows only when Storage deletion succeeded, and only calls DELETE when rows exist.

All ten required scenarios exist in `test_deals_security.js` (success, 401, 403, 404, 500,
listing 500, timeout, missing `dbRfqId`, zero attachments, retry), asserting the failure text.

**Residual:**
- The `storagePaths.length > 0 && serviceKey` branch still leaves `storageDeleteSuccessful`
  false with no failure when the key is missing; unreachable today because
  `isSupabaseConfigured()` requires the key, but fragile.
- Storage 404 classification (§4.5) is the weak point.

### 4.2 Durable pending-cleanup consumer — implemented, with gaps

Verified:

- Supabase discovery queries only `reference_id, erased_at, erasure_status` for
  `is_erased=true&erasure_status=pending_cleanup`, ordered and limited; local discovery uses the
  filtered store and returns no PII.
- Retry re-runs anonymisation, attachment cleanup, event redaction, audit, then a verified
  `complete` stamp; failed steps keep the record pending.
- Batch size clamped 1–50 in the service and 1–100 in discovery; the endpoint clamps in the service.
- `GET` performs no mutation; `POST` rejects untrusted origins; both require the admin session;
  responses and logs carry references and error categories only, no names/emails/filenames.
- `Cache-Control: no-store` on responses.

**Defects:**

1. **Process-local lock (high).** `activeErasureLocks` cannot coordinate serverless instances.
   Two instances can run cleanup for the same RFQ simultaneously: duplicate Storage deletes,
   one instance seeing an ambiguous 404, conflicting status writes, and duplicate work. The unique
   audit index prevents duplicate audit rows but nothing serialises the cleanup. There is no
   `SELECT … FOR UPDATE`, advisory lock, compare-and-set on `erasure_status`, or claim column.
2. **Discovery swallows errors (high).** Both the non-2xx path and the `catch` return `[]`. A
   PostgREST outage is indistinguishable from "no pending erasures"; the endpoint returns 200.
3. **No automatic scheduler (documented, not a code defect).** Recovery is manual only; the report
   states this correctly rather than claiming automation.
4. **Reason code is replaced.** Retry always uses `DATA_RETENTION_EXPIRED`; if the original audit
   row was never written, the original reason is lost.
5. **`failed` state is dead.** The type and check constraint allow it, nothing writes it; failed
   retries remain `pending_cleanup` (acceptable design, but the state model is only partly used).
6. **Batch is synchronous.** Up to 50 sequential RFQs in one request can exceed serverless timeouts;
   no per-item time budget.

### 4.3 Attachment metadata privacy — corrected server-side

- `mapRFQRow` returns `attachments: []` when `row.is_erased`.
- `getAllRFQs` and `getRFQById` blank attachments for erased local rows.
- `getAttachmentsByRfq` returns `[]` when the parent is erased.
- The `rfqs.ts` serializer blanks again and omits `downloadUrl`.
- Rows are not deleted to achieve hiding, so retry references survive.
- Active RFQs keep metadata and download URLs; malformed metadata on active RFQs is filtered by
  `Array.isArray` in the serializer.

Tests cover pending and completed erasure states, active RFQs and the no-PII discovery shape.
Residual: `api/admin/qualify.ts` still echoes `rfq.attachments`, but qualification returns 409 for
erased RFQs before that point, so it is not reachable for erased records (low).

### 4.4 Migration duplicate precondition — implemented, ordering caveat

- The `DO` block aggregates `count(*)` and `string_agg(rfq_reference, ', ')` over duplicate groups
  and raises `MIGRATION_PRECONDITION_FAILED` with count and references. On zero duplicates
  `dup_count` is 0 and the block proceeds.
- It runs before `create unique index`, deletes nothing, and preserves attribution.
- The reconciliation procedure in the report is reasonable.
- The block is syntactically consistent with PL/pgSQL (`select … into` over a grouped subquery,
  `%` placeholders matching two arguments).

**Residual:**

1. It runs after the column alteration and constraint replacement. Applied outside an explicit
   transaction (e.g., pasted into a SQL console), a failure leaves those earlier changes applied.
   Re-running is safe, but the migration is not atomic by construction.
2. Static tests only assert string presence; no fixture proves the block executes or that duplicates
   are counted correctly.
3. **The dynamic constraint cleanup was removed**, leaving only the two known names (§4.6).

### 4.5 Erasure state model and completion truthfulness — improved, undermined by coercion

- `erasure_status` is nullable, backfilled to `complete` only for already-erased rows, and guarded
  by `rfqs_erasure_status_check` (`null`, `pending_cleanup`, `complete`, `failed`).
- `redact.ts` now verifies the update result and returns 503 `pending_cleanup` if the stamp is
  missing or throws; the 200 path requires `stampSuccessful`.
- Local testing of a forced stamp failure asserts the 503 and pending status.

**Defect:** `mapRFQRow` still coerces `erasureStatus: row.erasure_status || (isErased ? 'complete' : undefined)`.
For any erased row whose `erasure_status` is `null`, the object reports `complete`, so the very
check that is supposed to confirm persistence can succeed without a persisted value. The null state
that migration 2 introduces is therefore invisible to the application, and a genuinely unknown
status is presented as completed.

### 4.6 Storage 404 and error classification — partly corrected

- Attachment endpoint: 503 `STORAGE_UNAVAILABLE` on database lookup failure, 404
  `ATTACHMENT_NOT_FOUND`, 404 `PARENT_ERASED`, 404 `ORPHAN_ATTACHMENT`, 404
  `STORAGE_OBJECT_NOT_FOUND` for a Storage stream 404, 503 `STORAGE_STREAM_ERROR`/`_TIMEOUT`
  otherwise.
- `retrieveAttachmentById` throws on non-2xx and on connection errors, so failures no longer
  collapse to 404.
- Erased and orphan access remains denied.

**Defect:** deletion-side 404 classification matches `'not found'`, `'nosuchkey'` or
`'object not found'` anywhere in the body. A reverse proxy or wrong-route 404 commonly returns
`404 Not Found` HTML, which would be accepted as proof of absence; rows would then be deleted with
the object still in the bucket. That reproduces the retention defect under a plausible
infrastructure failure.

### 4.7 Attribution key versioning — partly addressed

- `getErasureAuditKeyVersion()` reads `ERASURE_AUDIT_KEY_VERSION`, falls back to 1, and stamps
  `keyVersion` on new audit metadata. Dedupe returns existing rows, so old identifiers keep their
  original version metadata.
- No public fallback exists; the secret remains server-side; `dist/` contains no secret
  identifiers.
- Configuration errors are now caught in `redact.ts` and returned as JSON 503 instead of an
  uncaught rejection.

**Residual:** the version is not part of the HMAC input (correct) but there is no re-keying or
lookup-by-version path, no validation that the value matches the secret in use, and `parseInt`
accepts malformed values like `1abc`. Rotation still changes every operator ID; the report describes
the behaviour but no operational rotation procedure exists. Scoring this medium, not blocking.

---

## 5. Distributed concurrency assessment

| Concern | Finding |
| :-- | :-- |
| Lock scope | `activeErasureLocks` is a module-level `Set`; one isolate only |
| Cross-instance protection | none (no advisory lock, row lock, claim column or CAS) |
| Duplicate audit rows | prevented by the partial unique index and 409 recovery |
| Duplicate Storage deletes | possible; second delete may 404 and be classified absent or ambiguous |
| Status races | both workers can PATCH `pending_cleanup`/`complete`; last write wins |
| Data loss risk | low — operations are idempotent and erasure is irreversible |
| Operational risk | medium — contradictory responses, stranded pending rows, wasted egress |
| Test coverage | only same-process simulated concurrency; no real cross-instance test |

A serverless deployment must not treat this lock as mutual exclusion. A database claim
(`UPDATE … SET erasure_status='pending_cleanup' WHERE … AND status IS DISTINCT FROM …`) or
`pg_try_advisory_lock` would be required.

---

## 6. Migration analysis

### 6.1 `202611110001_deal_events.sql`

**Correct:** varchar(64) upgrade, deterministic drops of the two known constraint names, guarded
add of the eight-value type check, indexes, RLS/policy, grants, revoke of `delete`/`truncate` from
all roles, row immutability trigger, statement-level TRUNCATE trigger, duplicate precondition
before the partial unique index.

**Defects / unverified:**

1. **Removed dynamic constraint sweep (high for legacy schemas).** Only
   `deal_events_type_check` and `deal_events_type_check1` are dropped. A pre-existing check with a
   different generated name remains enforced and excludes `deal.erasure_logged`; the new constraint
   coexists, so erasure audit inserts fail with a check violation, the audit step fails, and every
   erasure stays `pending_cleanup`. Prompt 48's heuristic loop was removed rather than replaced with
   a safe named-or-definition lookup.
2. **Duplicate precondition is not atomic with earlier DDL** unless the runner wraps the file in a
   transaction.
3. **Index re-run** is safe only because duplicates were reconciled; otherwise the precondition
   stops it again (intended).
4. Trigger/revoke/index behaviour remains unverified without PostgreSQL; owner/superuser bypass is
   inherent and correctly not claimed otherwise.

### 6.2 `202611120002_rfqs_erasure_and_closure.sql`

- Fail-fast `alter table public.rfqs`; nullable `erasure_status`; backfill only for `is_erased=true`;
  guarded check constraint; four partial indexes.
- Compatible with the application: erasure fails fast on missing `is_erased`; normal patches strip
  unmigrated `closed_at`/`legal_hold`.
- **Unverified:** column types, FK for the PostgREST embed, grants/RLS on `rfqs`; no RFQ DDL in the
  repository.
- Backfill is idempotent but rewrites rows on every re-run; acceptable.

**Ordering:** migration 1 before 2 before any erasure/cleanup; documented only in prose.

---

## 7. Additional security and regression review

- RFQ read/update/status/note/qualify/events/legal-hold/erase/attachment paths were re-checked; no
  new unauthenticated route exists; the cleanup endpoint uses the same session and origin checks.
- Erased records still reject note addition (409) and qualification (409), and serializers show
  `[Redacted Company]`.
- `getPendingErasureRFQs` selects non-PII fields only; local discovery derives from the store, whose
  erased attachments are already blanked.
- `api/rfq/submit.ts` keeps returning attachment metadata for newly created, non-erased RFQs — correct.
- Recovery responses expose RFQ references and error strings; error strings include HTTP statuses
  and the reference, no personal data or filenames.
- Attachment metadata JSON response (no buffer) still lacks `Cache-Control: no-store` — minor.
- No new dependencies, no package/lockfile change, no `dist/` secret identifiers.

---

## 8. Independent test execution

| # | Command | Actual result | Exit |
| :-- | :-- | :-- | --: |
| 1 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_security.js` | **337 passed, 0 failed** | 0 |
| 2 | `node scripts/test_server_security_acceptance.js` | 23 passed, 0 failed | 0 |
| 3 | `node scripts/test_deals_slice.js` | 24 passed, 0 failed | 0 |
| 4 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_handlers.js` | 28 passed, 0 failed | 0 |
| 5 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_remediation.js` | 28 passed, 0 failed | 0 |
| 6 | `npm test` | **440 passed, 0 failed** (23+24+28+28+337) | 0 |
| 7 | `npx tsc --noEmit` | clean | 0 |
| 8 | `npm run build` | 20 routes + `404.html`; 426.92 kB / 108.42 kB gzip | 0 |

The Prompt 50 report's 337/440 figures are accurate.

| Scenario | Covered? | Quality |
| :-- | :-- | :-- |
| RFQ lookup 401/403/404/500, listing 500, timeout, missing id, zero, retry | Yes | Mocked fetch, asserts failure text |
| Pending discovery | Yes | Local adapter store fixture |
| Recovery success / retry / auth | Yes | Handler invocation with/without session |
| Two concurrent recovery requests | Same-process only | Simulated lock; no cross-instance |
| Batch limit | Partly | Asserts echoed `batchSize`, not clamping behaviour |
| Attachment filename privacy | Yes | Pending and completed erased rows |
| Migration duplicate precondition | Text only | No SQL execution, no duplicate fixture |
| NULL erasure status | **No** | The `mapRFQRow` coercion is untested |
| Completion-stamp failure | Yes | Forced `persistRFQUpdate` failure |
| Storage 404 classification | Partly | Stream 404 tested; delete-side body sniffing untested |
| Key rotation | No | Only version default shape |

A green suite does not cover the five defects above.

---

## 9. Remaining risks

### Critical
None. No unauthorised access or PII exposure through a guarded route was found.

### High
1. Process-local recovery lock permits cross-instance duplicate processing.
2. Pending discovery masks database outages as "zero pending" with HTTP 200.
3. Legacy type-check constraint names block `deal.erasure_logged` insertion after migration 1.
4. Storage delete 404 body matching can accept a proxy/route 404 as object absence, deleting the
   retry record while the object remains.
5. `mapRFQRow` coercion makes an unpersisted/null status read as `complete`, weakening the verified
   completion stamp.

### Medium
6. Duplicate precondition runs after earlier DDL; non-transactional runners leave partial changes.
7. Recovery discards the original reason code when no audit row exists.
8. `failed` state is defined but never written.
9. Synchronous batch of up to 50 RFQs risks function timeouts.
10. `getPendingErasureRFQs` limit `NaN` path yields an invalid query and a silent empty list.
11. Attachment metadata JSON response lacks `no-store`.
12. `qualify.ts` echoes attachments (unreachable for erased records).
13. Key-version validation is loose; rotation procedure undocumented.
14. Migration tests and trigger/RLS behaviour remain static-only.

### Low
15. `storageObjectsRemoved` counts requested paths.
16. Storage key-present branch can silently skip deletion if the key disappears at runtime.
17. No scheduler; manual operation is a deliberate, documented choice.

---

## 10. Staging readiness

**Staging preparation is permitted for the corrected paths, but not staging sign-off.** The
lookup truthfulness, metadata privacy, recovery surface and completion stamp are genuine
improvements and worth exercising against a non-production database. Before sign-off, fix the
cross-instance lock and the storage-404 classification, restore a safe constraint-name sweep, make
discovery surface errors, and remove the `mapRFQRow` coercion.

Staging checklist:

1. Apply migration 1 to a copy of the existing table with (a) no duplicates, (b) one duplicate RFQ,
   (c) multiple duplicates, (d) an extra type-check constraint with a non-standard name. Confirm the
   precondition message lists references, nothing is deleted, and re-run succeeds after reconciliation.
2. Confirm exactly one type constraint remains and that `deal.erasure_logged` inserts succeed.
3. As `service_role`, attempt UPDATE/DELETE/TRUNCATE of an erasure row and confirm all are blocked;
   document the owner bypass.
4. Apply migration 2; confirm null status for never-erased rows, `complete` for previously erased
   rows, and the check constraint rejects other values.
5. Run a real erasure with a Storage object; verify object removal, row removal, 404s and `no-store`.
6. Force a Storage delete 500 and a proxy-style 404; confirm neither is treated as success.
7. Force Supabase discovery 500; confirm the cleanup endpoint reports a failure rather than
   `count: 0`.
8. Run two simultaneous cleanup POSTs on separate instances; confirm no duplicate processing.
9. Verify orphan, erased-parent and active attachment downloads.
10. Confirm no production credentials were used.

---

## 11. Final verdict

**B — PARTIALLY VERIFIED.**

Prompt 50 implements all six Prompt 49 findings in real code and adds meaningful tests, and the
suite count is honest. But the recovery lock does not work across serverless instances, discovery
hides outages, the migration no longer handles legacy constraint names, the delete-side 404
heuristic can misclassify infrastructure errors, and `mapRFQRow` still presents a null status as
complete. Those are material and fixable, so this is not an A, and staging sign-off should wait.

No commit, push, merge, deploy, branch switch, reset, stash operation, migration execution,
Supabase connection or credential change was made. Stash `e9b2e49…`, the backup branch, the bundle
and the PostHog branch remain exactly as found.
