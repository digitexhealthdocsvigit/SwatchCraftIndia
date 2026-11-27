# SAMPLINGHUB — PROMPT 49: INDEPENDENT SECURITY AUDIT OF PROMPT 48

**Auditor:** Freebuff (independent)
**Date:** 12 November 2026
**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Local path:** `C:\Users\Sanika\Downloads\Sample Swatch book`
**Branch:** `recovery/samplinghub-deals-planning`
**HEAD:** `935ab45d7055126be5a4777a55abcb85f6dc69c4` (unchanged; Prompt 46 + 48 work uncommitted)
**Mode:** read-only audit — this report is the only file created
**Verdict:** **B — PARTIALLY VERIFIED**

---

## 1. Executive summary

Prompt 48 is substantive and mostly real. All six Prompt 47 findings have corresponding code
changes, not just claims:

- Storage deletion now gates relational row deletion; rows survive a failed Storage call and a
  retry can rediscover the paths.
- The double cleanup is gone: `persistRFQErasure` no longer calls `eraseRFQAttachments`; the
  endpoint orchestrates it once and stamps `erasure_status`.
- The public HMAC literal is gone; the secret fails closed below 32 characters and the wrong
  `SESSION_SECRET` coupling is removed.
- Orphan and erased-parent attachments return 404 in both adapters, and the Supabase adapter now
  fails closed on query errors.
- Attachment responses use `private, no-cache, no-store, must-revalidate`.
- Migration 1 adds a statement-level TRUNCATE trigger, revokes `delete`/`truncate` from all roles
  including `service_role`, adds a partial unique index on `(rfq_reference)` for
  `deal.erasure_logged`, and drops the two known constraint names deterministically.

But important gaps remain, and the 284-assertion suite does not cover them:

1. **Silent false success on lookup failures (high).** `eraseRFQAttachments` pushes a failure only
   for the Storage call and the row DELETE. If the RFQ lookup fails, returns no row, or the
   attachment listing returns a non-2xx, **nothing is pushed** and the function returns
   `failures: []`. The endpoint then reports `attachmentsCleaned: true` and can return
   `status: 'complete'` with attachment rows and Storage objects retained.
2. **No operator-facing retry path for `pending_cleanup` (high).** The marker is written and
   persists, but no endpoint, scheduled job, admin view or query consumes it. `grep` finds
   `pending_cleanup` only in `store.ts` and `redact.ts`. A failed erasure is durable but not
   discoverable without manual database access, so the "resumes across restarts" claim is only
   half true.
3. **The unique index can break the migration on pre-existing duplicates (high).** The index is
   created with no prior duplicate check or cleanup. Rows duplicated by the Prompt 46 race would
   abort the whole migration.
4. **`erasure_status` defaults to `'complete'` for every row (medium).** Never-erased RFQs read
   `complete`, so the column cannot distinguish "erasure finished" from "never erased"; only the
   partial index on `'pending_cleanup'` is meaningful.
5. **Operator attribution still breaks on rotation (medium).** `keyVersion: 1` is a hard-coded
   metadata constant, not a versioned key input; reusing `ADMIN_SESSION_SECRET` means a routine
   session-secret rotation silently changes every historical operator ID with no recorded key
   version to correlate old and new.
6. **Silent complete stamp failure (medium).** If the final `erasureStatus: 'complete'` PATCH
   fails, it is logged and swallowed while the client receives 200 `complete`.

No defect grants unauthorised access or reintroduces erased personal data into an API response,
which is why the verdict is B rather than C. The remaining issues are truthfulness, durability
and migration-safety defects.

---

## 2. Baseline and preservation

| Check | Observed | Result |
| :-- | :-- | :-- |
| Repository root | `C:/Users/Sanika/Downloads/Sample Swatch book` | ✔ |
| Branch | `recovery/samplinghub-deals-planning` | ✔ |
| HEAD | `935ab45d7055126be5a4777a55abcb85f6dc69c4` | ✔ |
| Worktree | Prompt 46 + 48 changes uncommitted; only this report added | ✔ |
| Stash | `e9b2e494bb9c8ef391f28fa8cc2bdc863769ac86` | ✔ intact |
| Backup branch | `backup/samplinghub-pre-recovery-stash` = `e9b2e49…` | ✔ |
| PostHog | `50cadf093d44503f0972fb2d23260b8eb94da9b4`, not an ancestor | ✔ isolated |
| Migrations present | `202611110001`, `202611120002`; no `202611120003` | ✔ |
| Database / Supabase | not contacted; no SQL executed | ✔ |

No reset, clean, stash, checkout, commit, push, merge, deploy or credential change occurred.

---

## 3. Prompt 48 changed-file inventory

| File | Observed change |
| :-- | :-- |
| `api/_lib/store.ts` (867 L) | `storageDeleteSuccessful` gate before row delete; conditional cleanup removed from `persistRFQErasure`; `erasureStatus` on `RFQUpdateFields` and erasure fields; `isOrphan` flags in both adapters; `retrieveAttachmentById` fails closed; mapping of `erasure_status` |
| `api/admin/attachments.ts` (114 L) | 404 for `isOrphan`/missing `rfqId`; `private, no-cache, no-store, must-revalidate` on both download paths |
| `api/admin/events/redact.ts` (231 L) | Single cleanup call; `persistRFQUpdate({erasureStatus:'complete'})` on full success; docstring corrected |
| `api/_lib/events.ts` (678 L) | `getErasureAuditSecret()` (32-char fail-closed, no literal); `keyVersion: 1`; 409/23505 conflict recovery with re-query |
| `supabase/migrations/202611110001_deal_events.sql` (5.0 KB) | Deterministic drops, partial unique index, `revoke delete, truncate` from all roles, TRUNCATE trigger |
| `supabase/migrations/202611120002_rfqs_erasure_and_closure.sql` | `erasure_status varchar(32) default 'complete'` + partial index |
| `scripts/test_deals_security.js` | 284 assertions, including new F.3 cases |
| `docs/audits/SAMPLINGHUB_PROMPT48_REMEDIATION_IMPLEMENTATION_REPORT.md` | implementation claim, verdict A |

---

## 4. Audit A — Storage cleanup truthfulness and retry

**Verified working:**

- Storage paths are fetched from `rfq_attachments` before deletion; the Storage call is made
  first; `storageDeleteSuccessful` is required before the row DELETE (`store.ts` ~758–790).
- A Storage HTTP failure or thrown error appends a failure and leaves rows intact.
- An empty path list sets success, so base64-only attachments do not deadlock.
- `persistRFQErasure` no longer calls cleanup; the endpoint's Step 2 is the only call.
- Retry rediscovers paths from retained rows and proceeds once Storage recovers.
- Cross-RFQ isolation holds: paths and rows are filtered by the resolved `rfq_id`.
- Response cache headers are now `no-store` variants; `dist/` contains no secret identifiers.

**Defects:**

1. **Silent success when the RFQ lookup or attachment listing fails (high).** Both
   `if (rfqRes.ok) { … }` and `if (attRes.ok) { … }` have no `else`. A 401/404/500 or an empty
   `dbRfqId` produces `failures: []`, so `stepResults.attachmentsCleaned = true` and the run can
   report `complete` with nothing cleaned. This is the same class of false-success Prompt 47
   flagged, surviving on a different branch.
2. **Missing objects are not classified.** A Storage 404 for an already-absent object is treated
   as failure; with rows retained, a legitimate retry could stay `pending_cleanup` permanently.
   The bulk-delete contract is unverified (see §11).
3. **No durable cleanup queue.** Rows serve as the retry record, which works only while the row
   itself survives; there is no record of partial success (e.g., 2 of 3 paths deleted).
4. **List metadata still leaks filenames.** `supabaseFetchAllRFQs` selects
   `*,rfq_attachments(*)` and maps `file_name` into the admin RFQ list. When cleanup is pending
   (rows intentionally retained), an erased RFQ still returns attachment filenames. Bytes are
   guarded, names are not.
5. **`storageObjectsRemoved`** still counts requested paths on any 2xx, not confirmed deletions.
6. **Cache invalidation is prospective only.** `no-store` prevents new caching; copies already
   in a browser or proxy cannot be revoked. This is inherent, not a regression, but staging
   should not assume "cache invalidation" is complete.
7. **Local path order:** local attachment records are removed before Supabase cleanup runs, so a
   Supabase failure leaves local state already cleaned; retry is still consistent, but the two
   stores can diverge during the failure window.

---

## 5. Audit B — Attribution secret

**Verified:**

- `getErasureAuditSecret()` (`events.ts:546`) uses
  `ERASURE_AUDIT_SECRET || ADMIN_SESSION_SECRET`, trims, and throws
  `CONFIGURATION_ERROR` when absent or under 32 characters. No literal remains anywhere.
- The throw happens before any erasure mutation, so a missing secret fails closed; no partial
  erase occurs.
- Raw admin emails are never persisted: only `admin:<16 hex>` reaches the audit row.
- `dist/` scan for `ERASURE_AUDIT_SECRET`, `ADMIN_SESSION_SECRET` and the old literal returned no
  files, so the secret logic stays server-side.
- Error text names variables, never values.
- Tests cover missing, short and valid secret, plus the `ADMIN_SESSION_SECRET` fallback
  (`test_deals_security.js:1079–1128`).

**Residual:**

1. **Rotation destroys attribution continuity (medium).** `keyVersion: 1` is hard-coded in the
   metadata and is not derived from the key. Rotating `ADMIN_SESSION_SECRET` (a routine auth
   action) changes every operator ID with no way to correlate old rows.
2. **Purpose coupling (medium).** Attribution HMACs with the session-signing key; a session
   compromise or rotation now affects audit attribution, and vice versa. A dedicated
   `ERASURE_AUDIT_SECRET` is supported but not required in production.
3. **Uncaught configuration throw (low).** `computeAttributableOperatorId` is called outside the
   step `try` blocks in `redact.ts`; a missing secret produces a generic 500 rather than the
   JSON `503 CONFIGURATION_ERROR` the other storage failures use. It fails closed, but the error
   shape is untruthful for API consumers.
4. No secret value was read, printed or changed during this audit.

---

## 6. Audit C — Concurrent audit-event deduplication

**Verified in code:**

- Migration 1 creates
  `unique index uq_deal_events_erasure_audit_per_rfq on (rfq_reference) where type = 'deal.erasure_logged'`.
  The column and predicate match the application insert exactly, so the database enforces one
  audit row per RFQ.
- `recordErasureAudit` still does the optimistic pre-check, then catches insert errors whose
  message contains `23505`, `409`, `duplicate key` or the index name, re-queries by
  `rfq_reference` **and** `type=eq.deal.erasure_logged`, and returns the winner
  (`events.ts:641–665`).
- PostgreSQL/PostgREST returns 409 with the constraint name on a unique violation, and
  `appendDealEvent` embeds both the status and the body in its error message, so the matcher can
  fire in practice.
- If the re-query fails or returns nothing, the original error is rethrown → `pending_cleanup`,
  never false success.
- The existing row's timestamp, actor and metadata are preserved because it is returned, not
  rewritten.

**Residual:**

1. **Existing duplicates are not handled before index creation (high).** `CREATE UNIQUE INDEX`
   runs unconditionally. Any duplicate pair left by Prompt 46 aborts migration 1 entirely, and
   the migration has no diagnostic query or pre-clean step. No test creates duplicate rows.
2. **Loser's attribution is discarded.** In a genuine race the second operator's identity is
   lost; the audit records only the winner. Acceptable for dedupe, but worth documenting.
3. **Index absence degrades silently.** If the index is not applied, the 409 path never fires and
   the original check-then-insert race returns.
4. **Test simulates, not proves.** The concurrency test mocks a 409/duplicate-key response; it
   does not run concurrent transactions. Real PostgreSQL behaviour is unverified.

---

## 7. Audit D — Orphan and missing-parent attachment protection

**Verified:**

| Case | Local | Supabase |
| :-- | :-- | :-- |
| No `rfqId` | `isOrphan: true` → 404 | n/a (row always has parent) |
| Parent not found | `isOrphan: true` → 404 | `!hasParent` → `isOrphan` → 404 |
| Parent erased | `isParentErased` → 404 | `rfqs.is_erased` → 404 |
| Parent lookup failure | n/a | `return undefined` → 404 (fail closed) |
| Malformed/absent row | `undefined` → 404 | `undefined` → 404 |

- The endpoint guard is `!attachment || isParentErased || isOrphan || !rfqId`
  (`attachments.ts:43–47`), defence in depth over the adapter flags.
- Active RFQs with a resolvable parent still download normally (test at line 1197).
- No second download route exists; the only other exposure is the RFQ list's attachment metadata
  (§4 defect 4).

**Residual:** Supabase mode now maps a transient PostgREST failure to **404** rather than 503.
That is safe but masks infrastructure errors as "not found"; consider 503 for non-2xx. Also, a
row whose embedded parent is filtered by RLS would appear orphaned — safe, but potentially
confusing during staging.

---

## 8. Audit E — TRUNCATE and immutability

**Verified in SQL:**

- `trg_protect_erasure_audit` still blocks UPDATE of rows where OLD or NEW type is
  `deal.erasure_logged`, and DELETE of such rows.
- New `prevent_deal_events_truncate()` raises on `BEFORE TRUNCATE … FOR EACH STATEMENT`, and the
  trigger is recreated idempotently.
- `revoke delete, truncate on public.deal_events from public, anon, authenticated, service_role`
  is explicit and covers the application role. Combined with `grant select, insert, update`,
  `service_role` can no longer DELETE or TRUNCATE the table.
- `anon`/`authenticated` have no grants; RLS is enabled and forced.
- UPDATE remains granted because erasure redaction needs it; the row trigger still protects
  audit rows, so the grant cannot rewrite them.
- No retention code deletes `deal_events` (`deals-retention.ts` is explicitly dry-run only), so
  revoking DELETE introduces no known regression.

**Residual / unverified:**

1. **Owner and superuser can still bypass.** The table owner can `ALTER TABLE … DISABLE TRIGGER`,
   drop the trigger, or drop the index; `session_replication_role = replica` bypasses triggers
   for superusers. The implementation does not claim otherwise, and `service_role` is not the
   owner, so application-level protection is intact. Database behaviour is unverified.
2. **Trigger and function ownership is not pinned.** `SECURITY INVOKER` (default) is correct for
   a raise-only trigger, but ownership and `search_path` should be confirmed on staging.
3. **`EXECUTE` is default-granted to PUBLIC** on both trigger functions; direct invocation is
   rejected by PL/pgSQL for trigger functions, so this is low risk.
4. **A future `TRUNCATE … CASCADE`** from a referencing table would still be blocked by the
   trigger (it fires), which is the desired outcome.

---

## 9. Audit F — Deterministic constraint replacement

**Verified:**

- `deal_events_type_check` and `deal_events_type_check1` are dropped by name before re-adding;
  the new constraint includes all eight event types.
- The heuristic loop remains but now runs after the deterministic drops, so it only catches
  unknown names; it cannot delete the `summary` check (its definition contains neither `type`
  nor the pattern).
- Re-adding the check validates existing rows, so invalid data aborts the migration instead of
  being deleted — correct fail-fast behavior.
- `rfq_reference` widens 32 → 64 with no truncation risk.
- Re-running the file is idempotent for the named constraints and for the trigger/index
  `if not exists` statements (assuming the index does not already fail on duplicates).
- Migration 2 uses `alter table public.rfqs` and `add column if not exists`, and the application
  can read/write `erasure_status` (`store.ts:379`), including PGRST204 tolerance for the other
  new columns.

**Residual:**

1. **The heuristic still exists.** A differently named constraint on a `text`-typed column would
   not match `'%type%in%'`, leaving the old constraint while `ADD CONSTRAINT
   deal_events_type_check` is unguarded; the migration would then fail. Low probability given the
   varchar column, but not deterministic in the strict sense.
2. **`erasure_status default 'complete'`** marks never-erased rows as complete; the state machine
   only ever queries `'pending_cleanup'`, so this is semantic debt rather than a live bug.
3. **Reapplication with data** can fail on the unique index if duplicates exist (§6).
4. No RFQ table DDL is in the repository, so column types, FK behaviour for the PostgREST embed,
   and grants remain assumptions. Migration ordering (1 before 2 before any erasure) is still
   documented only in prose.

---

## 10. Additional checks and regressions

- **`erasure_status` lifecycle:** set to `pending_cleanup` in `persistRFQErasure`, set to
  `complete` only after all steps succeed. Correct direction, no path sets `complete` early.
  But the final stamp failure is swallowed (§12) and nothing reads the marker.
- **Duplicate cleanup removal:** verified — `persistRFQErasure` contains no attachment call;
  `redact.ts` calls it once. No double network work remains.
- **Restart retry:** the marker and the retained rows survive process restart, but retry requires
  a human to call the same endpoint; there is no scheduler or queue.
- **Key rotation:** documented only by the hard-coded `keyVersion: 1`; no rotation procedure.
- **Migration interaction:** migration 1's index is required for the 409 path but is not a
  prerequisite for erasure itself; migration 2's `erasure_status` is required for the complete
  stamp, and its absence makes erasure fail fast at the `is_erased` check.
- **API surface:** `GET /api/admin/rfqs`, PATCH, qualify, events, attachments and redact were
  re-checked; no new route bypasses the guards and no erased-record path regained PII. The one
  regression is attachment filename metadata in the RFQ list while cleanup is pending.
- **No secrets in `dist/`** and no new dependency or lockfile change.

---

## 11. Test execution (independent)

| # | Command | Actual result | Exit |
| :-- | :-- | :-- | --: |
| 1 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_security.js` | **284 passed, 0 failed** | 0 |
| 2 | `node scripts/test_server_security_acceptance.js` | 23 passed, 0 failed | 0 |
| 3 | `node scripts/test_deals_slice.js` | 24 passed, 0 failed | 0 |
| 4 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_handlers.js` | 28 passed, 0 failed | 0 |
| 5 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_remediation.js` | 28 passed, 0 failed | 0 |
| 6 | `npm test` | **387 passed, 0 failed** (23+24+28+28+284) | 0 |
| 7 | `npx tsc --noEmit` | clean | 0 |
| 8 | `npm run build` | 20 routes + `404.html` | 0 |

The Prompt 48 report's 387 total and 284 security assertions are accurate.

**Coverage assessment:**

| Scenario | Covered? | Quality |
| :-- | :-- | :-- |
| Storage failure → row retention → retry | Yes | Mocked `fetch`; asserts rows not deleted, then deletes on retry |
| RFQ/attachment-lookup failure during cleanup | **No** | The silent-success path is untested |
| Concurrent erasure | Partly | Simulated 409 by mock; no real concurrent transactions |
| Orphan / missing parent | Yes | Local adapter and endpoint 404 |
| Missing / short secret | Yes | Throw and `ADMIN_SESSION_SECRET` fallback |
| Unique-index conflict | Yes | Mocked 409 with re-query; DB not exercised |
| TRUNCATE protection | Text only | `String.includes` assertions; no execution |
| Migration upgrade compatibility | **No** | No existing-table or duplicate-row fixture |
| Existing duplicate audit rows | **No** | Not tested; migration would fail |
| Cache invalidation | Yes | Response header assertion only |

A simulation proves the handler's branch, not PostgreSQL's uniqueness or trigger behaviour.

---

## 12. Remaining risks

### Critical
None identified. No unauthorised access, no PII served through guarded endpoints, no erased data
restored.

### High
1. Cleanup reports success when the RFQ lookup or attachment listing fails (silent retention).
2. `pending_cleanup` has no consumer; failed erasures are not operationally discoverable.
3. Migration 1's unique index aborts if pre-existing duplicate audit rows exist.
4. Erased RFQs with pending cleanup still expose attachment **filenames** in the admin RFQ list.

### Medium
5. `erasure_status` defaults to `'complete'`, conflating never-erased with finished.
6. Attribution key rotation breaks operator-ID continuity; `keyVersion` is a constant.
7. Swallowed failure of the final `complete` stamp while returning 200.
8. Supabase lookup errors become 404 rather than 503, masking outages.
9. Missing Storage objects may pin an erasure at `pending_cleanup` indefinitely.
10. Heuristic constraint loop and unguarded `ADD CONSTRAINT` remain.
11. Migration tests are string assertions; no staging execution.

### Low
12. `storageObjectsRemoved` counts requested paths.
13. Uncaught configuration throw yields a generic 500 rather than a JSON error.
14. Trigger function `EXECUTE` is public; owner/superuser bypass is inherent.
15. Already-cached attachment bytes cannot be revoked.

---

## 13. Required corrections

1. Treat non-2xx RFQ lookup, missing `dbRfqId`, and non-2xx attachment listing as failures in
   `eraseRFQAttachments`; never return empty `failures` on an incomplete cleanup.
2. Add a retry/discovery surface for `pending_cleanup` (admin list or scheduled job) and stop
   returning attachment metadata for erased RFQs.
3. Check for and resolve duplicate `deal.erasure_logged` rows before creating the unique index;
   make the migration fail with an actionable message if duplicates exist.
4. Remove the `default 'complete'` on `erasure_status` (use `null`), or backfill explicitly.
5. Fail the request (or at least report `pending_cleanup`) when the final status stamp fails.
6. Make attribution key versioning real: derive/store a key version and document rotation and
   re-keying; require a dedicated `ERASURE_AUDIT_SECRET` in production.
7. Treat Storage 404 on delete as success (or verify the object is absent) so retries do not
   deadlock.
8. Apply the constraint replacement by name only and guard `ADD CONSTRAINT`.
9. Extend tests: lookup-failure truthfulness, duplicate-row migration fixture, real PostgreSQL
   concurrency and TRUNCATE checks on staging.

---

## 14. Staging readiness

**Staging preparation is permitted only after the four high findings are addressed.** The
Prompt 48 changes are a clear improvement and safe to exercise on a non-production database, but
staging sign-off should not proceed while a lookup failure can report a completed erasure.

Staging checklist:

1. Apply migration 1 to a copy of the existing `deal_events` table with deliberate duplicate
   `deal.erasure_logged` rows; confirm the migration either handles them or fails with a clear
   message.
2. Confirm varchar(64), exactly one type constraint, the partial unique index, and re-run
   idempotency.
3. As `service_role`, attempt `DELETE`, `TRUNCATE`, and `UPDATE` of an erasure row; confirm all
   are blocked. As table owner, document the known bypass.
4. Apply migration 2; confirm `erasure_status` values and index, and that normal PATCHes tolerate
   the pre-migration schema.
5. Run a real erasure with a Storage object: verify object removal, row removal, 404s, one audit
   row, and `no-store` headers.
6. Deny Storage delete, confirm `pending_cleanup`, restore, retry, confirm completion.
7. Force a 500 on the RFQ lookup and on the attachment listing; confirm the endpoint does **not**
   report `complete`.
8. Run two truly concurrent erasures against PostgreSQL and count audit rows.
9. Verify orphan, missing-parent and active-parent downloads against real Supabase.
10. Confirm no production credentials were used.

---

## 15. Final verdict

**B — PARTIALLY VERIFIED.**

Five of the six Prompt 47 findings are genuinely corrected in code and covered by at least a
mock-level test; the sixth (constraint replacement) is improved but still partly heuristic. The
remaining high-severity problems are false-success reporting when Supabase lookups fail, an
unactionable `pending_cleanup` marker, a migration that can abort on pre-existing duplicates, and
filename metadata exposure for erased RFQs whose cleanup is pending. These are fixable and
narrow, but they block an A and block staging sign-off.

No commit, push, merge, deploy, branch switch, reset, stash operation, migration execution,
Supabase connection or credential change was made. Stash `e9b2e49…`, the backup branch and the
PostHog branch remain exactly as found.
