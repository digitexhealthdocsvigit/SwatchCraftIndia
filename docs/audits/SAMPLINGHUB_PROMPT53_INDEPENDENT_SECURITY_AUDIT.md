# SAMPLINGHUB — PROMPT 53: INDEPENDENT SECURITY AUDIT OF PROMPT 52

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

Prompt 52 is substantially real. Every Prompt 51 high finding has a corresponding code change,
not merely a claimed one, and the test count is honest.

**Resolved in code:**

- **Distributed claim:** `claimRFQForCleanup` performs a single conditional PATCH filtered on
  `is_erased`, `erasure_status='pending_cleanup'`, and a three-branch lease predicate
  (`cleanup_claimed_at is null`, expired, or owned by this worker). PostgreSQL re-evaluates the
  predicate under the row lock, so two instances cannot both claim. `completeRFQClaim` and
  `releaseRFQClaim` filter on `cleanup_owner`, so a stale worker cannot complete or clear a newer
  worker's claim. The in-memory `Set` remains only as a fast local guard.
- **Discovery outages:** `getPendingErasureRFQs` now throws `STORAGE_UNAVAILABLE` on non-2xx and
  network errors; the endpoint catches and returns HTTP 503 for both GET and POST. The silent
  `count: 0` behaviour is gone.
- **Migration 1 constraint discovery:** the heuristic string match is replaced with a
  `pg_constraint` ⋈ `pg_attribute` catalog query that drops only check constraints whose key
  includes the `type` column, preceded by an invalid-type data validation that aborts with
  `MIGRATION_PRECONDITION_FAILED`. The duplicate precondition now runs before any altering DDL
  (only the idempotent `create table if not exists` precedes it).
- **Status coercion:** `mapRFQRow` now returns `row.erasure_status || undefined`; an erased row
  with a null status no longer reads as `complete`.
- **Storage 404:** HTML/proxy pages, non-JSON bodies and unrecognised JSON payloads are rejected
  with explicit failures, and rows are preserved. A confirmed `Object not found`/`NoSuchKey`
  payload is accepted.
- **Reason persistence:** `erasure_reason` is persisted on erasure, reused by recovery, recoverable
  from the audit event as a fallback, and recovery refuses to invent a default — it releases the
  claim and stays pending.
- **Input validation:** `limit` and `batchSize` reject non-integers, negatives and zero with 400;
  batch size is clamped to 25 in the service.
- **Minor items:** metadata JSON response now sends `Cache-Control: no-store`; key version is
  strictly `/^\d+$/`; a missing service key during Storage deletion is now a recorded failure.

**Remaining defects (why this is not an A):**

1. **The lease has no heartbeat (P1).** A cleanup that exceeds the fixed five-minute lease can be
   claimed by a second instance while the first is still deleting objects and redacting events.
   Completion is fenced by `cleanup_owner`, so state cannot be overwritten, but the side effects
   run twice and the first worker's failure can strand the RFQ back in pending after the second
   already succeeded.
2. **A 404 body of JSON `null`/primitive produces a false success (P1).** `JSON.parse` succeeds,
   the `parsed && typeof parsed === 'object'` branch is skipped, no failure is pushed, and the
   orchestrator sets `attachmentsCleaned = true` while rows and objects are retained. This is the
   Prompt 49/51 false-success class in a narrow form. No data is deleted, but erasure can be
   reported complete.
3. **The distributed claim is untested against a mocked PostgREST (P1 evidence gap).** The only
   claim test runs against the local memory adapter. The actual filter semantics, the
   `Prefer: return=representation` response shape, and concurrent PATCH behaviour are unverified.
   Lease expiry is not tested at all.
4. **No per-run time budget (P2).** Up to 25 sequential RFQs with multiple network calls each can
   exceed a serverless execution limit; the batch is bounded by count, not wall clock.
5. **Claim failures are reported as `skipped`, not `failed` (P2).** A database outage during
   claiming is counted in the `skipped` bucket, which can read as healthy contention.

No critical privacy or security defect was found. No PII is exposed through the cleanup surface,
and the earlier protections (phone nulling, note erasure, attachment gating, HMAC fail-closed)
remain intact.

---

## 2. Baseline and preservation

| Check | Observed | Result |
| :-- | :-- | :-- |
| Repository root | `C:/Users/Sanika/Downloads/Sample Swatch book` | ✔ |
| Branch | `recovery/samplinghub-deals-planning` | ✔ |
| HEAD | `935ab45d7055126be5a4777a55abcb85f6dc69c4` | ✔ |
| Worktree | Prompt 46/48/50/52 uncommitted; only this report added | ✔ |
| Stash | `e9b2e494bb9c8ef391f28fa8cc2bdc863769ac86` | ✔ |
| Backup branch | `backup/samplinghub-pre-recovery-stash` = `e9b2e49…` | ✔ |
| PostHog | `50cadf093d44503f0972fb2d23260b8eb94da9b4`, not an ancestor | ✔ isolated |
| Migrations | `202611110001` (7,316 B), `202611120002` (2,364 B) | ✔ |
| Database / Supabase | not contacted; no SQL executed | ✔ |

No reset, clean, stash, checkout, commit, push, merge, deploy or environment change occurred.

---

## 3. Conflicts and corrections to the Prompt 52 report

| Claim | Actual |
| :-- | :-- |
| "Moved duplicate detection to the top before any DDL" | `create table if not exists` still precedes it; this is an idempotent no-op on existing databases, so no unsafe partial change. Accurate enough. |
| "Worker B simultaneously attempts to claim" | The test is sequential against the local memory store, not a concurrent Supabase claim. |
| "Strict Storage 404: rejects all ambiguous payloads" | True except JSON `null`/primitive bodies, which bypass the failure branch. |
| "Batch bounded to prevent timeouts" | Bounded by item count only; no time budget. |
| "Lease expiry recovery verified" | No test manipulates `cleanupClaimedAt` to an expired value. Not verified. |

---

## 4. Findings

### P1-1 — Storage 404 with a JSON `null`/primitive body is reported as success

**File:** `api/_lib/store.ts:800–840` (`eraseRFQAttachments`)
**Prompt 51 finding:** storage-404 classification could delete rows on a proxy 404.
**Evidence:** after `JSON.parse`, the code only enters the classification branch when
`parsed && typeof parsed === 'object'`. A body of `null`, `false`, `0`, `""`, or a JSON string
skips the branch entirely; `storageDeleteSuccessful` stays false, but **no failure is appended**.
`attachmentsCleaned` is set from `failures.length === 0`, so erasure proceeds to `complete` while
attachment rows and Storage objects remain.
**Status:** partially resolved — HTML/proxy/unrecognised-JSON are correctly rejected; the
falsy-parsed JSON path is not.
**Failure scenario:** an intermediary returns `Content-Type: application/json` with body `null`
for a Storage route. The RFQ is stamped `complete`, rows are retained, and no retry can be
scheduled because it is no longer `pending_cleanup`.
**Recommended correction:** treat any non-recognised parse result, including `null` and
primitives, as a failure; structure the classification as an exhaustive `if/else` that always
appends either a success classification or a failure.

### P1-2 — Cleanup lease has no heartbeat, so long work is processed twice

**Files:** `api/_lib/store.ts:940–1006`, `api/_lib/deals-cleanup.ts:139–300`
**Prompt 51 finding:** cross-instance concurrency.
**Evidence:** the claim sets `cleanup_claimed_at` once with a fixed 300,000 ms lease. Nothing
renews it. After five minutes a second instance can claim while the first is still inside
`eraseRFQAttachments`/`redactDealEvents`. Completion is protected because `completeRFQClaim`
filters on `cleanup_owner`, and `releaseRFQClaim` cannot clear another owner's claim — the
fencing requirement is met. But the first worker's later `releaseRFQClaim` is a no-op and its
failure response overlaps the second worker's success.
**Status:** partially resolved — mutual exclusion at claim time works; expiry-based duplication is
possible.
**Failure scenario:** a deal with many large attachments takes six minutes on slow Storage. B
claims at minute five, deletes the remaining objects and completes. A finishes, fails to complete
(owner changed), and reports `pending_cleanup`, while the RFQ is actually complete.
**Recommended correction:** renew the lease periodically during cleanup (and between batch items),
or set the lease from a measured upper bound with a heartbeat; keep the owner filter as fencing.

### P1-3 — Distributed claim and lease expiry are not tested against the real adapter

**File:** `scripts/test_deals_security.js:2132–2163`
**Evidence:** `claimRFQForCleanup`, `completeRFQClaim` and `releaseRFQClaim` are exercised only
against the local memory store. No mocked PostgREST request asserts the `or=(...)` filter, the
`Prefer: return=representation` response, or a two-PATCH race. No test sets `cleanupClaimedAt` in
the past to prove expiry recovery, and none proves that a worker whose lease expired and was
superseded cannot complete (only that a different owner cannot).
**Status:** unresolved as evidence, not necessarily as code.
**Recommended correction:** add mocked-active-lease tests asserting the emitted filter, plus
expired-lease and superseded-worker completion tests, and a real PostgreSQL concurrency test in
staging.

### P1-4 — Migration 1 catalog query can drop a composite constraint that also governs other columns

**File:** `supabase/migrations/202611110001_deal_events.sql:66–86`
**Prompt 51 finding:** legacy constraint discovery.
**Evidence:** the query selects every check constraint whose `conkey` includes the `type` column,
then drops it wholesale. A hypothetical composite check such as
`check (type <> '' and summary <> '')` would be removed, losing the summary rule.
**Status:** resolved for the realistic legacy cases (single-column type checks, including
auto-generated names); a narrow over-drop remains. Low likelihood in this schema.
**Recommended correction:** filter on constraints whose key is exactly the `type` column, or
recreate any composite rule after the drop.

### P2-1 — No wall-clock bound on a recovery batch

**File:** `api/_lib/deals-cleanup.ts:305–345`
**Evidence:** `batchSize` is clamped to 25, and items are processed sequentially with no deadline.
Each item performs discovery, claim, up to four Supabase operations and Storage deletion.
**Status:** partially resolved (count-bounded only). On Vercel Hobby/Pro limits a 25-item batch can
time out mid-way; already-completed items persist, the rest remain pending, and no claim is
released for the in-flight item until lease expiry.
**Recommended correction:** add a per-run deadline and stop before it, returning the remaining
count.

### P2-2 — Claim/database errors are counted as `skipped`, not `failed`

**File:** `api/_lib/deals-cleanup.ts:158–173`
**Evidence:** a `claimRFQForCleanup` exception returns `skipped: true` with the error text. The
batch response increments `skipped`, so an outage during claiming looks like contention.
**Status:** information is present in `errors`; aggregation is misleading.
**Recommended correction:** return `failed` for infrastructure errors and reserve `skipped` for a
genuinely held claim.

### P2-3 — Legacy pending rows with no reason and no audit event cannot be auto-recovered

**File:** `api/_lib/deals-cleanup.ts:176–215`
**Evidence:** the fallback chain is `erasure_reason` → audit metadata → fail. Migration 2 does not
backfill `erasure_reason` for already-erased rows (there is no reliable source), so any such row
stays pending and reports "Missing erasure reason" until an operator sets the column.
**Status:** safe (no fabricated default) but operationally manual; the report does not document
the manual procedure.
**Recommended correction:** document the one-off remediation SQL for such rows, or add an
authenticated admin action that records a reason for a specific pending RFQ.

### P2-4 — Cosmetic and low items

- `getPendingErasureRFQs` throws inside its own `try`, so the catch re-wraps the message into
  `STORAGE_UNAVAILABLE: Database connection failed during pending discovery: STORAGE_UNAVAILABLE: …`
  (`deals-cleanup.ts:92–115`). Harmless but noisy.
- `limit` is clamped to 100 in discovery but the endpoint does not report the clamp; a caller asking
  for 500 receives at most 100 with no indication.
- `storageObjectsRemoved` still counts requested paths on a 2xx, not confirmed deletions.
- `cleanup_owner` is not constrained to be null unless `cleanup_claimed_at` is null; only the
  application maintains the invariant.
- `erasure_reason` has no check constraint against `REDACTION_REASON_CODES`.

---

## 5. Area summary

| Area | Result | Evidence | Remaining risk |
| :-- | :-- | :-- | :-- |
| Distributed concurrency | Partially resolved | Atomic conditional PATCH (`store.ts:940–1006`), owner-fenced complete/release; local-only tests | Lease expiry can duplicate side effects; real adapter untested |
| Discovery outage handling | Resolved | `getPendingErasureRFQs` throws; endpoint 503 (`cleanup.ts:65–105`) | None material |
| Migration 1 | Resolved for realistic schemas | Duplicate precondition before altering DDL; catalog-based constraint sweep; invalid-type abort | Composite-constraint over-drop; PostgreSQL execution unverified |
| Migration 2 | Resolved | Nullable status, reason/claim columns, guarded check, partial indexes, idempotent | Claim invariant unconstrained; no reason backfill |
| Storage deletion | Partially resolved | HTML/non-JSON/unrecognised JSON rejected; rows preserved | JSON `null`/primitive body yields false success |
| Erasure lifecycle | Resolved | Reason persisted/recovered; no synthetic default; completion bounded to all steps | Legacy rows need manual reason |
| Batch validation | Partially resolved | 400 on invalid input; clamp 25; bounded query limit | No time budget; claim errors counted as skipped |
| Privacy and authorization | Resolved | Auth + origin on cleanup; non-PII discovery; metadata hidden; no-store; HMAC fail-closed | None material |

---

## 6. Independent test execution

| # | Command | Actual result | Exit |
| :-- | :-- | :-- | --: |
| 1 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_security.js` | **379 passed, 0 failed** | 0 |
| 2 | `node scripts/test_server_security_acceptance.js` | 23 passed, 0 failed | 0 |
| 3 | `node scripts/test_deals_slice.js` | 24 passed, 0 failed | 0 |
| 4 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_handlers.js` | 28 passed, 0 failed | 0 |
| 5 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_remediation.js` | 28 passed, 0 failed | 0 |
| 6 | `npm test` | **482 passed, 0 failed** (23+24+28+28+379) | 0 |
| 7 | `npx tsc --noEmit` | clean | 0 |
| 8 | `npm run build` | 20 routes + `404.html`; 426.92 kB / 108.42 kB gzip | 0 |

The Prompt 52 report's 379/482 figures are accurate.

**Coverage assessment:**

| Required scenario | Covered | Quality |
| :-- | :-- | :-- |
| Two workers competing | Partly | Local memory adapter, sequential calls, no Supabase mock |
| Lease expiry and recovery | **No** | No test sets `cleanupClaimedAt` into the past |
| Stale worker after new claim | Partly | Different-owner completion tested; not an actually expired-and-superseded worker |
| Database discovery outage | Yes | Asserts 503 and error text |
| Genuine absence vs proxy 404 | Yes | HTML, unrecognised JSON, `Object not found`/`NoSuchKey` |
| Non-JSON plaintext 404 | Code path present | Not directly asserted |
| JSON `null`/primitive 404 | **No** | The false-success branch is untested |
| Legacy constraint discovery | Text only | Asserts `pg_constraint`/`pg_attribute` strings |
| Null erasure status | Yes | Asserts no coercion |
| Reason persistence across retries | Yes | `erasure_reason` and audit fallback |
| Mid-batch failure | **No** | No test aborts mid-batch |
| Erased metadata/download protection | Yes | Prior sections retained |

No tests were modified.

---

## 7. Migration verification status

| Layer | Status |
| :-- | :-- |
| Migration 1 syntax and ordering | Static review passes; duplicate precondition precedes altering DDL |
| Catalog constraint discovery | **NOT VERIFIED** — no PostgreSQL execution |
| Invalid historical type abort | **NOT VERIFIED** |
| Migration 2 columns, backfill, check, indexes | Static review passes; idempotent |
| Claim columns and index | Present; claim invariant unconstrained |
| Trigger/revoke/RLS behaviour | **NOT VERIFIED** |
| Fresh-database bootstrap | Migration 1 creates the table before the precondition, so a fresh project can apply it |
| Fresh `rfqs` bootstrap | Still impossible — migration 2 requires an existing `rfqs` table by design |

No SQL was executed and no database was contacted. Static SQL review is not a successful database
test.

---

## 8. Staging readiness

**Staging preparation is permitted.** The distributed claim, outage propagation, reason
persistence, metadata privacy and status coercion are genuine improvements, and the remaining
defects do not expose data or permit unauthorised access.

**Sign-off is not yet warranted.** Close P1-1 (exhaustive 404 classification) and P1-2
(lease heartbeat or measured lease) first, and add the P1-3 tests. Then run:

1. Apply migration 1 to an existing table with duplicates, an auto-named type constraint, and an
   invalid historical type; confirm each precondition aborts without partial changes and that the
   reconciled re-run succeeds.
2. Apply migration 2; confirm null status for never-erased rows and `complete` only for
   previously erased rows.
3. Run two genuinely concurrent cleanup POSTs on separate instances; confirm one claims and the
   other skips.
4. Expire a lease mid-cleanup and confirm the old worker cannot complete; verify lease renewal if
   implemented.
5. Force a `null` JSON Storage 404 and confirm `pending_cleanup`, not `complete`.
6. Force a discovery 500 and confirm HTTP 503.
7. Run a 25-item batch under the production timeout and confirm graceful partial completion.
8. Re-verify attachment 404s, metadata hiding, phone nulling, note erasure and HMAC fail-closed.

---

## 9. Final verdict

**B — PARTIALLY VERIFIED.**

Prompt 52 resolves the substance of every Prompt 51 high finding: database-lease claiming with
owner fencing, outage propagation, catalog-based constraint replacement, removal of the status
coercion, strict HTML/JSON 404 classification, reason persistence and strict input validation.
The test count is accurate and the new tests are meaningful where they exist.

It is not an A because a JSON `null`/primitive 404 still yields a false success, the lease has no
heartbeat so expiry can duplicate side effects, and the distributed claim and lease expiry are
untested against the real adapter. These are P1 and fixable, but staging sign-off should wait for
them.

No commit, push, merge, deploy, branch switch, reset, stash operation, migration execution,
Supabase connection or credential change was made. Stash `e9b2e49…`, the backup branch, the bundle
and the PostHog branch remain exactly as found. The only new file is this report.
