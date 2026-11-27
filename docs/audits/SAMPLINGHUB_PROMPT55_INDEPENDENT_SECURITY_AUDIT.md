# SAMPLINGHUB — PROMPT 55: INDEPENDENT SECURITY AUDIT OF PROMPT 54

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

Prompt 54 does real work on all three Prompt 53 P1s, and the 444/547 test figures are accurate.
Two of the three are fully closed; two residual defects keep this from an A.

**Closed:**

- **Storage 404 classification is now exhaustive for its branch structure.** Empty body, HTML,
  invalid JSON, JSON `null`, primitives, and arrays each push a distinct failure; only a JSON object
  with an accepted absence marker sets success; rows are preserved on every failure path. All eight
  payload classes are tested.
- **PostgREST adapter contract is tested.** Section F.6.3 intercepts fetch and asserts method,
  URL filters, the atomic `or=(...)` claim predicate, `Prefer: return=representation`, request body,
  empty-array response, and 500 error propagation for claim, renew, complete and release.
- **Migration 1 composite-constraint protection is correct.** `array_length(c.conkey, 1) = 1`
  restricts the drop to single-column checks on `type`; the catalog join, invalid-type abort and
  rerun behaviour are unchanged and sound.
- **Failure accounting is corrected.** Claim/database errors return `skipped: false` and are counted
  as `failed`; contention remains `skipped`; the endpoint reports the effective clamped `limit`.

**Residual P1s:**

1. **The absence gate is broader than specified (P1).** Besides `Object not found` and
   `NoSuchKey`, the code also accepts any JSON 404 whose `statusCode` is `404` and whose
   `message` or `error` equals `not found`. A generic proxy/route JSON error
   (`{"statusCode":404,"error":"Not Found"}`) therefore counts as confirmed object absence and the
   attachment rows are deleted with the object still present — the retention false-success class,
   narrowed but not eliminated. The Prompt 54 report's claim that only the two exact markers
   qualify is inaccurate.
2. **The "heartbeat" is checkpoint validation, not a heartbeat (P1).** `renewRFQClaim` is called
   only before Step B and before Step C. Nothing renews during the long Storage DELETE inside
   `eraseRFQAttachments`, which is precisely the slow operation Prompt 53 named. A lease that
   expires mid-delete lets a second worker claim and start its own cleanup; only completion is
   fenced by `cleanup_owner`. Final state stays truthful because a stale worker cannot complete or
   release, but duplicate destructive work is still possible, and the report's "preventing duplicate
   processing during long operations" overstates the guarantee.

**P2s:** the wall-clock budget is only checked between items and accepted unbounded from the API,
so a single slow RFQ or a caller-supplied large `maxExecutionMs` defeats it; unprocessed items are
not reported as remaining; a renewal failure caused by a network error leaves the claim held until
expiry.

No critical privacy or authorization defect was found. Phone nulling, note erasure, attachment
gating, HMAC fail-closed, admin auth and `no-store` remain intact.

---

## 2. Baseline and preservation

| Check | Observed | Result |
| :-- | :-- | :-- |
| Repository root | `C:/Users/Sanika/Downloads/Sample Swatch book` | ✔ |
| Branch | `recovery/samplinghub-deals-planning` | ✔ |
| HEAD | `935ab45d7055126be5a4777a55abcb85f6dc69c4` | ✔ |
| Worktree | Prompt 46–54 changes uncommitted; only this report added | ✔ |
| Stash | `e9b2e494bb9c8ef391f28fa8cc2bdc863769ac86` | ✔ |
| Backup branch | `backup/samplinghub-pre-recovery-stash` = `e9b2e49…` | ✔ |
| PostHog | `50cadf093d44503f0972fb2d23260b8eb94da9b4`, not an ancestor | ✔ isolated |
| Migrations | `202611110001` (7,366 B), `202611120002` (2,364 B) | ✔ |
| Database / Supabase | not contacted; no SQL executed | ✔ |

No reset, clean, stash, checkout, commit, push, merge, deploy or environment change occurred.

---

## 3. Findings

### P1-1 — Absence gate accepts a generic JSON 404 with `statusCode: 404` and `"not found"`

**File:** `api/_lib/store.ts:823–860` (the `isGenuineAbsent` expression)
**Prompt 53 finding addressed:** P1-1, exhaustive Storage 404 classification.
**Evidence:** after the exhaustive type checks, the code computes:

```
msg === 'Object not found' || msg === 'NoSuchKey' ||
err === 'Object not found' || err === 'NoSuchKey' ||
msg.toLowerCase() === ... || err.toLowerCase() === ... ||
(String(parsed.statusCode) === '404' &&
  (msg.toLowerCase() === 'not found' || err.toLowerCase() === 'not found'))
```

The final clause is not one of the two accepted markers named by Prompt 53/54. A reverse proxy or
framework JSON 404 such as `{"statusCode":404,"error":"Not Found"}` satisfies it, sets
`storageDeleteSuccessful = true`, and the code then deletes the `rfq_attachments` rows while the
object may still exist.
**Test:** F.6.1 covers the eight malformed classes and `{"message":"Object not found"}`; it does
not test rejection of a generic `statusCode`/`"not found"` body. No test proves this clause is
safe.
**Scenario:** Storage is fronted by a service that returns JSON 404 errors. The bulk delete route is
briefly wrong or unauthorized at the edge; the body is `{"statusCode":404,"error":"Not Found"}`;
rows are purged, the object survives, and no retry reference remains.
**Status:** partially resolved.
**Recommended correction:** delete the `statusCode`/`not found` clause and accept only
`Object not found`/`NoSuchKey` (case-insensitive), as documented; add a rejection test for generic
JSON 404s.

### P1-2 — Lease renewal is checkpoint-only, not a heartbeat during destructive work

**Files:** `api/_lib/deals-cleanup.ts:184–300`, `api/_lib/store.ts:1032–1094`
**Prompt 53 finding addressed:** P1-2, lease heartbeat.
**Evidence:** `checkAndRenewLease` is invoked exactly twice: after Step A (before attachment
cleanup) and after Step B (before redaction/audit). It is not called inside
`eraseRFQAttachments` (the single long Storage DELETE) or inside `redactDealEvents`. The renewal
itself is correctly atomic (`PATCH` with `cleanup_owner`, `erasure_status=pending_cleanup`,
`cleanup_claimed_at=gt.threshold`, `Prefer: return=representation`), requires ownership, refuses to
extend an expired lease, and completion/release are owner- and status-fenced.
**Timeline (two workers, slow Storage):**

| Time | Worker A | Worker B | State |
| :-- | :-- | :-- | :-- |
| 0:00 | claims (lease to 5:00), anonymises, renews at 0:10 | — | owner A |
| 0:10 | begins Storage DELETE for a large set | — | owner A |
| 5:01 | still in Storage DELETE | claim predicate now true (expired) | owner B |
| 5:01 | — | claims, anonymises, deletes Storage in parallel | both deleting |
| 8:00 | finishes, renews for Step C → renewal succeeds if B renewed? No: owner B, so A gets null | — | A aborts before redaction |
| 8:05 | A releases (owner A) → no-op, returns pending | B completes | complete |

The final DB state is truthful and no stale worker can stamp completion, but the duplicate Storage
DELETE (and potentially duplicate redaction if timing differs) is exactly what the heartbeat was
meant to prevent. The report's limitation note admits in-flight requests cannot be cancelled, but
the code also does not renew between the start and end of that request, so the claim can lapse
during it.
**Test:** F.6.2 exercises renewal success, other-owner rejection, expired-lease rejection, reclaim,
and stale complete/release — all against the memory adapter. No test spans a long Storage operation
with expiry.
**Status:** partially resolved.
**Recommended correction:** renew inside the attachment loop (per object or per small batch), or set
the lease from a measured upper bound plus jitter and renew at a fraction of it; release the claim
on renewal failure when the failure is a transient error rather than an expiry/ownership loss.

### P1-3 — Adapter contract tests are genuine but do not cover concurrency or malformed responses

**File:** `scripts/test_deals_security.js:2394–2490`
**Evidence:** tests capture the last request and assert method, URL filters, `or=(...)` predicate,
`Prefer` header and body for claim/renew/complete/release; they cover empty `[]` and a 500. They do
not issue two concurrent PATCHes, do not test a renewal after expiry through the adapter, and do not
test a malformed JSON response body (`res.json()` throwing).
**Status:** resolved for contract shape; **real PostgreSQL concurrency remains NOT VERIFIED** and is
correctly described as such in the report.
**Recommended correction:** add a staging test with two real transactions; optionally a mock that
returns 204/empty body to confirm error handling.

### P2-1 — Wall-clock budget is advisory

**Files:** `api/_lib/deals-cleanup.ts:380–420`, `api/admin/events/cleanup.ts` POST
**Evidence:** the deadline is checked only before starting each item. A single RFQ can exceed
`maxExecutionMs` by an arbitrary amount, and the endpoint accepts any positive finite
`maxExecutionMs` (e.g. 3,600,000), so a caller can effectively disable the budget. Unprocessed items
are not reported (`totalPending` is the discovered page size, not the true backlog; no
`remaining`/`budgetExhausted` field).
**Test:** F.6.4 uses `maxExecutionMs: 1` but asserts only that `batchSize <= 25` and `processed` is a
number — it does not assert that processing actually stopped early.
**Status:** partially resolved.
**Recommended correction:** clamp `maxExecutionMs` to a server maximum, check the deadline inside
the per-RFQ loop and before each network stage, and return `remaining`/`budgetExhausted`.

### P2-2 — Renewal failure on transient error leaves the claim held

**File:** `api/_lib/deals-cleanup.ts:187–202`
**Evidence:** when `renewRFQClaim` throws (network/5xx), `checkAndRenewLease` returns false and the
caller returns immediately without `releaseRFQClaim`. The lease was never lost, so the RFQ stays
claimed for the remainder of the five minutes.
**Status:** minor availability issue.
**Recommended correction:** attempt a release before returning on transient renewal failures, while
still not releasing when the owner was superseded (the release is owner-fenced, so this is safe).

### P2-3 — A 2xx Storage response is accepted without body inspection

**File:** `api/_lib/store.ts:800–806`
**Evidence:** `if (storageRes.ok) { … storageDeleteSuccessful = true; }`. A 200 HTML error page or a
wrong-route 200 counts as a confirmed deletion.
**Status:** low; the 404 path is the one Prompt 53 targeted.
**Recommended correction:** treat 2xx as success but optionally verify the bulk-delete response
lists the requested prefixes.

---

## 4. Audit-area summary

| Audit area | Verdict | Evidence | Remaining risk |
| :-- | :-- | :-- | :-- |
| Storage 404 classification | Partially resolved | Exhaustive type tree (`store.ts:800–860`); primitive tests in F.6.1 | Generic `statusCode:404`/`"not found"` JSON accepted as absence |
| Lease renewal and ownership | Partially resolved | Atomic owner/expiry-fenced `renewRFQClaim`; complete/release fenced | Renewal only at two checkpoints; slow Storage delete can outlive the lease |
| PostgREST adapter tests | Resolved for contract; concurrency unverified | F.6.3 asserts method, filters, `Prefer`, body, `[]`, 500 | No two-transaction test; no malformed-response test |
| Migration 1 regression | Resolved | `array_length(c.conkey,1)=1`; targeted catalog join | Text-only test; PostgreSQL execution NOT VERIFIED |
| Batch execution limits | Partially resolved | Max 25; deadline between items | Per-item overrun; API-unbounded `maxExecutionMs`; no remaining count |
| Failure accounting | Resolved | Claim errors `skipped:false` → `failed`; contention `skipped` | Discovered page size not a true backlog |
| Privacy and authorization | Resolved | Auth + origin on cleanup; non-PII discovery; metadata hidden; phone/notes/HMAC unchanged | None material |

**Actual PostgreSQL concurrency was not tested.** No database was contacted; the claim, renewal,
complete and release predicates are verified only at the HTTP contract level.

---

## 5. Independent test execution

| # | Command | Actual result | Exit |
| :-- | :-- | :-- | --: |
| 1 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_security.js` | **444 passed, 0 failed** | 0 |
| 2 | `node scripts/test_server_security_acceptance.js` | 23 passed, 0 failed | 0 |
| 3 | `node scripts/test_deals_slice.js` | 24 passed, 0 failed | 0 |
| 4 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_handlers.js` | 28 passed, 0 failed | 0 |
| 5 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_remediation.js` | 28 passed, 0 failed | 0 |
| 6 | `npm test` | **547 passed, 0 failed** (23+24+28+28+444) | 0 |
| 7 | `npx tsc --noEmit` | clean | 0 |
| 8 | `npm run build` | 20 routes + `404.html`; 426.92 kB / 108.42 kB gzip | 0 |

The Prompt 54 report's 444/547 figures are accurate.

| Required behavior | Result |
| :-- | :-- |
| Primitive/malformed 404 bodies | Tested (8 classes) |
| Generic `statusCode:404` JSON 404 rejection | **NOT TESTED** |
| Renewal success / other-owner / expired | Tested (memory adapter) |
| Renewal after expiry through adapter | **NOT TESTED** |
| Stale worker after new claim | Tested (memory) |
| Slow Storage spanning expiry | **NOT TESTED** |
| Two independent workers (real concurrency) | **NOT TESTED** |
| PostgREST request construction | Tested (contract) |
| Empty/malformed PostgREST responses | Empty tested; malformed JSON body **NOT TESTED** |
| Mid-batch failure | **NOT TESTED** |
| Budget exhaustion stops processing | Asserted weakly (shape only) |
| Failed vs skipped accounting | Tested |

---

## 6. Migration verification status

Migration 1's catalog predicate now keeps composite constraints and drops only single-column checks
on `type`; the duplicate precondition, invalid-type abort, guarded re-add, unique index, revokes and
triggers are unchanged from Prompt 53 and remain syntactically coherent. The migration test is a
string assertion (`array_length(c.conkey, 1) = 1`), not an execution.

**NOT VERIFIED:** catalog behaviour, constraint rebuild, trigger/RLS/revoke effects, rerun on a real
database. No SQL was executed and no database was contacted. Static SQL review is not a database
test.

---

## 7. Staging readiness

Staging preparation is permitted. The remaining P1s are narrow and do not expose data.

Sign-off should wait for:

1. Removal of the generic `statusCode`/`not found` absence clause, plus a rejection test.
2. Renewal during the long Storage operation, or a defensible lease bound with mid-operation checks.
3. Server-side clamp on `maxExecutionMs`, an in-loop deadline check, and a `remaining` field.
4. Release attempt on transient renewal failure.

Staging checklist additions: real two-transaction claim race; a deliberately slow Storage delete
(> lease) to observe renewal/fencing; a JSON 404 with `{"statusCode":404,"error":"Not Found"}` to
confirm it is rejected; a mock returning 204/empty body; and a batch run under the production
timeout.

---

## 8. Final verdict

**B — PARTIALLY VERIFIED.**

Prompt 54 closes the exhaustive 404 type handling, the adapter contract testing, the migration
composite-constraint regression and the failure accounting. It does not fully close the two
remaining P1s: the absence gate still accepts a generic JSON "not found" body, and renewal happens
only at two checkpoints so a slow Storage delete can outlive its lease and be processed twice. Both
are narrow, neither exposes personal data, and final state remains fenced — but they are real and
should be corrected before staging sign-off.

No commit, push, merge, deploy, branch switch, reset, stash operation, migration execution,
Supabase connection or credential change was made. Stash `e9b2e49…`, the backup branch, the bundle
and the PostHog branch remain exactly as found. The only new file is this report.
