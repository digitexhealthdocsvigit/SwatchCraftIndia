# SAMPLINGHUB — PROMPT 45: INDEPENDENT AUDIT OF PROMPT 44 SECURITY CORRECTIONS

**Auditor:** Freebuff (independent)
**Date:** 12 November 2026
**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Local path:** `C:\Users\Sanika\Downloads\Sample Swatch book`
**Branch:** `recovery/samplinghub-deals-planning`
**Base HEAD:** `935ab45d7055126be5a4777a55abcb85f6dc69c4`
**Mode:** read-only audit (this report is the only file created)
**Verdict:** **C — BLOCKED; CRITICAL DEFECTS FOUND**

---

## 1. Executive summary

Prompt 44 fixed most of the structural findings from Prompt 43: the RFQ record is now
anonymised, `isErased`/`erasedAt` exist and are enforced in qualification and status-summary
paths, reason codes are a strict five-value allowlist, an attributable `deal.erasure_logged`
event is written and protected from the redaction routine, the migration now grants `update`,
and retention uses real calendar-month arithmetic with no `submittedAt` fallback.

However, the central claim — **complete personal-data erasure** — is still false in material
ways, and two of the new mechanisms are unreliable:

1. **Attachments survive erasure.** The RFQ record's attachment array is cleared locally, but
   `attachmentStore` still holds the attachment records and the Supabase `rfq_attachments` rows /
   Storage objects are never touched. `/api/admin/attachments?id=…` continues to serve the
   buyer's uploaded files after erasure.
2. **Phone numbers survive erasure in Supabase.** `phone: undefined` is skipped by
   `supabasePatchRFQ`, so `phone` is never nulled in the primary record. Local mode deletes it —
   a direct adapter divergence on a personal identifier.
3. **Internal notes survive erasure.** The Supabase path does not touch `internal_notes` at all;
   the local path keeps every note that does not literally contain `@` or `+`, so “Spoke to
   Robert Smith about his order” remains.
4. **The “atomic” workflow is not atomic.** RFQ anonymisation, per-row event redaction and the
   audit append are three independent operations with no transaction, compensation or rollback.
   A failure after step 1 returns 503 with the RFQ already erased and possibly only some events
   redacted.
5. **Retries create duplicate erasure audit records**, and in Supabase they overwrite `erased_at`
   — both contrary to the stated idempotency guarantee.
6. **Neither migration safely upgrades an existing database.** Migration 1 relies on
   `create table if not exists`, so an existing `varchar(32)` column and the old `type` check
   constraint (without `deal.erasure_logged`) are never altered. Migration 2 is a proposal, yet
   the code now writes `closed_at`, `legal_hold`, `is_erased` and `erased_at` immediately.

AuthN, AuthZ, CSRF/origin checks, reason-code validation, PostgREST injection defences and
retention arithmetic all hold up. All eight verification gates pass (309 assertions). The tests
do not exercise the Supabase adapters, attachment retrieval, notes or duplicate-audit behaviour,
which is why these defects pass a green suite.

---

## 2. Baseline and preservation evidence

| Check | Observed | Result |
| :-- | :-- | :-- |
| Repository root | `C:/Users/Sanika/Downloads/Sample Swatch book` | ✔ |
| Branch | `recovery/samplinghub-deals-planning` | ✔ |
| HEAD | `935ab45d7055126be5a4777a55abcb85f6dc69c4` | ✔ |
| Stash | `e9b2e494bb9c8ef391f28fa8cc2bdc863769ac86` | ✔ intact |
| Backup branch | `backup/samplinghub-pre-recovery-stash` = `e9b2e49…` | ✔ |
| PostHog | `50cadf093d44503f0972fb2d23260b8eb94da9b4`, not an ancestor | ✔ isolated |
| Bundle | 34,886,853 B, "records a complete history" | ✔ |
| Reports 40–44 | all present | ✔ |
| New migration | `202611120002_rfqs_erasure_and_closure.sql` (14 lines) | ✔ present |
| Production / Supabase | not contacted; no migration executed | ✔ |

No branch switch, reset, clean, stash operation, install, SQL execution, commit, push, merge or
deploy occurred.

---

## 3. Prompt 44 changed-file inventory

| File | Prompt 44 change (verified in source) |
| :-- | :-- |
| `api/_lib/store.ts` (645 L) | `closedAt`, `legalHold`, `isErased`, `erasedAt` on `StoredRFQ`; `RFQUpdateFields`; Supabase column mapping; `persistRFQErasure` |
| `api/_lib/events.ts` (557 L) | `deal.erasure_logged` type; reason-code allowlist; 64-char reference pattern; local/Supabase redaction; `recordErasureAudit` |
| `api/admin/rfqs.ts` (410 L) | `isValidId` delegates to reference validator; `closedAt` transition stamping; `legalHold` PATCH; erased-name masking in event summaries |
| `api/admin/qualify.ts` (150 L) | 409 `RFQ_ERASED` guard |
| `api/admin/events/redact.ts` (173 L) | reason-code validation, RFQ-existence check, two-tier workflow, hashed operator ID, audit event |
| `api/_lib/deals-retention.ts` (196 L) | `addCalendarMonths`, authoritative closure resolution, persisted legal hold |
| `supabase/migrations/202611110001_deal_events.sql` | `varchar(64)`, `deal.erasure_logged`, `update` grant |
| `supabase/migrations/202611120002_rfqs_erasure_and_closure.sql` | new columns + partial indexes (proposal only) |
| `scripts/test_deals_security.js` (718 L) | expanded to 206 assertions |

All Deals files remain untracked; there is still no commit, so attribution is by content.

---

## 4. Complete erasure lifecycle findings

### What works

- **Primary record, local mode:** `fullName`, `companyName`, `email`, `phone`, `specifications`
  are overwritten/cleared; `isErased`/`erasedAt` persist; `attachments` array cleared
  (`store.ts:479–525`).
- **Qualification guard:** `POST /api/admin/qualify` returns **409 `RFQ_ERASED`** before running
  the agent (`qualify.ts:96–106`).
- **Status path:** `PATCH` forces `[Redacted Company]` into event summaries when
  `existing.isErased` (`rfqs.ts:306–308`), so a status change cannot resurrect the buyer name.
- **No other writer re-derives the name:** submit only runs on new RFQs; the audit event carries
  no name; partner/value events carry no name.
- **Read API:** `GET /api/admin/rfqs` returns the anonymised record in local mode.

### Critical defects

1. **Attachments are not erased (critical).**
   `persistRFQErasure` clears the RFQ's attachment array but never removes entries from
   `attachmentStore` (`store.ts:634` still returns by `rfqId`) and never deletes
   `rfq_attachments` rows or Storage objects. `api/admin/attachments.ts:43` loads by ID with
   `getAttachmentById`, so every uploaded file remains downloadable after erasure. The test only
   asserts the RFQ array is empty (`test_deals_security.js:522`), not that the attachment is
   unreachable.
2. **Phone retained in Supabase (critical for the erasure claim).**
   `erasureFields` sets `phone: undefined`; `supabasePatchRFQ` applies `patch.phone` only when
   `updates.phone !== undefined` (`store.ts:359`). The local adapter deletes the number, the
   Supabase adapter leaves it intact — a personal identifier survives in production mode.
3. **Internal notes retained (high).**
   The Supabase patch never sets `internal_notes`; the local branch keeps notes that lack `@` or
   `+`, so names, addresses and case detail remain. Notes are free text and are exactly where
   operators record personal context.
4. **Free-text notes can still be added to an erased record (high).**
   `PATCH` accepts `internalNote` on an erased RFQ and persists it; only the event summary is
   masked. This re-opens a PII channel after erasure.
5. **“Atomic” is not atomic (high).**
   `redact.ts:132–150` calls `persistRFQErasure`, then `redactDealEvents`, then
   `recordErasureAudit`, each with its own network/disk writes. Any failure returns
   **503 `ERASURE_PARTIAL_FAILURE`** while leaving the RFQ anonymised and/or a prefix of events
   redacted (the Supabase redaction is a per-row loop, `events.ts` ~437–478). The error text
   claims the operation was aborted to prevent partial state; it was not.
6. **Audit append is not transactional with erasure (high).**
   If the third step fails, the personal data is gone but no attributable record exists.

### Other lifecycle findings

- `redactDealEvents` excludes `deal.erasure_logged` in both adapters (`type=neq` /
  `type !== 'deal.erasure_logged'`), so repeat erasure cannot overwrite the audit row. Good.
- The erasure audit summary contains the RFQ reference and reason code only — no PII.
- `rfqReference` remains; pseudonymous alone, but still resolves to a person while the RFQ row
  exists.
- `productType`, `quantity`, `exportMarket`, `partnerAssigned`, `estimatedValueUsd` remain; not
  direct identifiers, but commercial data retained.
- `specifications` is redacted in both modes.

---

## 5. Redaction attribution and audit integrity

- **Operator identifier:** `admin:` + first 12 hex chars of SHA-256(admin email)
  (`redact.ts:118–120`). No email is stored, and the ID is stable across calls.
- **Weakness:** the hash is **unsalted and unkeyed**. Administrator emails are low-entropy
  (`name@company`), so a dictionary/rainbow attack recovers them trivially; the “pseudonymous”
  identifier is reversible with modest effort. Use an HMAC with a server-side secret (pepper) or
  a random per-admin opaque ID instead.
- **Duplicate audit records:** `recordErasureAudit` is called on every request, including a
  repeat erasure of an already-erased RFQ. The test only asserts the *original* audit row is
  preserved (`test_deals_security.js:606–614`); it never asserts the count stays 1. A retried
  request silently produces a second (or third) `deal.erasure_logged` event, muddying the audit.
- **Immutability is application-level only.** The migration grants `update` to `service_role` on
  the whole table and installs no trigger or rule preventing modification/deletion of
  `deal.erasure_logged` rows. The claim “cannot be altered by ordinary updates/deletes” is true
  only for this redaction routine, not for the database.
- **Idempotency divergences:**
  - Local `persistRFQErasure` preserves the original `erasedAt`; the Supabase path overwrites
    `erased_at` on every call.
  - `redactDealEvents` preserves `metadata.redactedAt` but returns a fresh `redactedAt` in the
    API response, so the response timestamp does not match the stored one on retries.
  - A repeat call with a different valid reason code rewrites `reasonCode` on all events, so the
    recorded reason is the latest, not the original.
- **Retry semantics:** a second erasure of an erased RFQ returns 200 (`rfqErased: true`) and
  re-runs all three steps, including a fresh audit row — safe for data, misleading for audit.

---

## 6. Local / Supabase adapter parity

| Behaviour | Local | Supabase | Verdict |
| :-- | :-- | :-- | :-- |
| `fullName`, `companyName`, `email`, `specifications` | redacted | redacted | ✔ |
| `phone` | deleted | **retained** | ✘ critical |
| `attachments` | array cleared, store retained | array/rows/storage untouched | ✘ critical |
| `internalNotes` | crude `@`/`+` filter | untouched | ✘ high |
| `erasedAt` on repeat | preserved | overwritten | ✘ medium |
| `metadata.tier` / `score` | preserved | preserved | ✔ (Prompt 43 finding fixed) |
| event redaction | full-array map | per-row PATCH loop | functional, non-atomic |
| audit event | appended | appended | ✔ |

The Report's “local/Supabase parity” claim is therefore only partially true; the test suite
never enables Supabase mode (`delete process.env.SUPABASE_URL` at line 42) and contains no fetch
double, so no adapter parity is actually executed.

---

## 7. Migration reviews

### 7.1 `202611110001_deal_events.sql` (53 lines)

**Correct:** `varchar(64)` on fresh create; `deal.erasure_logged` in the type check; revoke from
`anon`/`authenticated`; `grant select, insert, update` to `service_role` (fixes the Prompt 43
`update` gap); `force row level security`; no destructive statements.

**Defects:**

1. **No upgrade path for an existing table.** `create table if not exists` will not change
   `rfq_reference varchar(32)` to 64, and will not add `deal.erasure_logged` to an existing check
   constraint. Any environment where Prompt 42's migration already ran keeps the 32-char limit
   and the old type list; erasure audit inserts then fail with a check violation. A follow-up
   needs `alter table … alter column rfq_reference type varchar(64)` and
   `drop constraint`/`add constraint` (constraint name unknown without the live schema).
2. **`update` is granted table-wide.** There is no column restriction and no trigger protecting
   `deal.erasure_logged`; the append-only guarantee is convention, not enforcement.
3. **RLS policy is redundant** under `BYPASSRLS` (harmless) and `FORCE RLS` behaviour for the
   owner remains unproven.
4. `create index if not exists` and `drop policy if exists` are idempotent; the `grant`/`revoke`
   are re-runnable. ✔

### 7.2 `202611120002_rfqs_erasure_and_closure.sql` (14 lines)

**Correct:** adds `is_erased boolean not null default false`, `erased_at timestamptz`,
`closed_at timestamptz`, `legal_hold boolean not null default false`, all nullable/defaulted so
existing rows remain valid; three partial indexes are appropriate; header documents rollback.

**Defects:**

1. **Proposal-only, but already assumed by code.** `rfqs.ts` writes `closed_at` on the first
   transition to Won/Lost and writes `legal_hold` on toggle; `persistRFQErasure` writes
   `is_erased`/`erased_at`. If this migration is not applied before deploying Prompt 44, closing
   a deal, applying a legal hold, or erasing a record returns **503** from PostgREST because the
   columns do not exist. Deployment ordering is not encoded anywhere.
2. **`alter table if exists` hides a missing table.** If `public.rfqs` is absent, the ALTER is
   skipped but the subsequent `create index … on public.rfqs` errors, so the migration aborts
   midway rather than failing fast with a clear message.
3. **No RLS/grant review.** New columns inherit existing table privileges. Whether `anon`/
   `authenticated` can read `is_erased`/`legal_hold` depends on the hosted table's grants, which
   are not in the repository. The `rfqs` DDL was never supplied, so column types, check
   constraints, defaults and ownership are all unverified.
4. **No backfill.** Historical closed deals have `closed_at = null` and are (correctly) excluded
   from retention, but there is no reconciliation plan to derive them from status events.

**Verification classification:** SQL syntax is reviewable and appears valid PostgreSQL 15; the
schema is a *proposal against an unseen table*; live behaviour is entirely unverified.

---

## 8. Retention and legal-hold findings

**Correct:**

- Closure time resolves from `rfq.closedAt`, then an optional `statusTransitionsMap`; there is
  **no `submittedAt` fallback**, and missing closure time yields `eligibleForPurge: false` with an
  explicit reason.
- `addCalendarMonths` clamps day-of-month correctly: 29 Feb 2024 + 24 → 28 Feb 2026; 31 Aug + 24
  → 31 Aug; 15 May → 15 May.
- Eligibility is `now >= addCalendarMonths(closedAt, 24)`, so exactly 24 calendar months is
  eligible and one day earlier is not.
- `legalHold === true` (persisted column), `[LEGAL_HOLD]` note tag, or an explicit ID list all
  exempt a deal; `activeIgnoredCount` excludes non-closed statuses.
- Pure function: no I/O, no mutations, no deletion, no job.
- `totalEvaluated` now counts only objects actually evaluated (Prompt 43 mismatch fixed).
- Time zone: UTC getters/setters; ISO inputs; boundary tests at 12:00 UTC pass.

**Gaps:**

1. **`statusTransitionsMap` has no producer.** Nothing in the app builds it from
   `deal.status_changed` events, and `evaluateRetentionCandidates` has no caller outside tests.
   The capability exists but is unwired; historical closure dates remain unavailable.
2. **History cannot be reconstructed safely** for deals closed before Prompt 44, because no event
   may exist or the event may have been redacted. Correctly excluded rather than invented, but
   the owner needs a reconciliation decision.
3. **Legal hold is persisted but weakly audited.** Toggling writes a `deal.note_added` event with
   `action: legal_hold_applied/released`, not a dedicated type; an auditor cannot filter holds
   from the feed reliably.
4. Erased RFQs remain eligible for retention evaluation; their `closedAt` may survive, which is
   fine, but no coordination between erasure and retention exists.

---

## 9. RFQ identifier validation findings

- Single pattern `^[A-Za-z0-9][A-Za-z0-9_-]{0,63}$` shared by `appendDealEvent`,
  `listDealEvents`, `listLatestQualifications`, `rfqs.ts` (`isValidId` now delegates),
  `qualify.ts`, the feed and redaction. The Prompt 43 ID/reference mismatch is fixed.
- Comma, dot, quote, parenthesis, backslash and whitespace cannot reach a PostgREST filter;
  `in.()` remains quote-escaped. Strict `RFQ-YYYY-NNNN` remains disabled. ✔
- **Residual:** a 33–64 character reference is now accepted by the application but **rejected by
  any pre-existing `varchar(32)` column** and by the old check constraint (see §7.1). This is a
  deployment defect, not a validation defect.
- `isValidRfqReference` rejects empty/whitespace and enforces leading alphanumeric; no unsafe
  fallback path exists. Failed event writes are still swallowed by `logDealEvents` in
  `rfqs.ts` (returns `eventsLogged: 0`), so an event can silently fail for any future reason.

---

## 10. Regression-test quality

**Strengths:** 206 assertions; genuine negative cases for status/value/length; raw `1e999` JSON
now tests real `Infinity`; direct `Number.isFinite` checks; complete-erasure assertions for the
local RFQ; qualification 409; erased-summary masking; reason-code rejection including a PII
payload; calendar-month, 729/730-day, leap-year and missing-closure tests; persisted legal hold.

**Gaps that let the defects through:**

1. **No Supabase execution.** `delete process.env.SUPABASE_URL` at line 42; no fetch double; the
   “parity” claim is untested. Phone retention, `erased_at` overwrite and attachment leakage are
   invisible to the suite.
2. **Attachments tested only as an empty array** on the RFQ (`:522`); the attachment endpoint and
   `attachmentStore` are never queried after erasure.
3. **Internal notes are never seeded or asserted** during erasure.
4. **Duplicate audit rows untested** — the repeat test checks only that the original row survives,
   not that no second row was created.
5. **Partial failure untested.** No mock forces step 2 or 3 to fail, so the 503-with-partial-state
   behaviour is unverified.
6. **Migration assertions are string `includes`** (`:402–426`), not database outcomes; the
   existing-table upgrade gap cannot be caught this way.
7. **No test for `legalHold` PATCH validation/event type**, and none for note-writing on an
   erased record.
8. `metadata.redactedAt` idempotency is asserted for events, but the API response timestamp is
   not compared with the stored one.

---

## 11. Complete test ledger and exit codes

| # | Command | Result | Exit |
| :-- | :-- | :-- | --: |
| 1 | `node scripts/test_deals_slice.js` | 24 passed, 0 failed | 0 |
| 2 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_handlers.js` | 28 passed, 0 failed | 0 |
| 3 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_remediation.js` | 28 passed, 0 failed | 0 |
| 4 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_security.js` | **206 passed, 0 failed** | 0 |
| 5 | `node scripts/test_server_security_acceptance.js` | 23 passed, 0 failed | 0 |
| 6 | `npm test` | **309 passed, 0 failed** (23+24+28+28+206) | 0 |
| 7 | `npx tsc --noEmit` | no output | 0 |
| 8 | `npm run build` | 20 routes + `404.html`; entry 426.92 kB / 108.42 kB gzip | 0 |

The 206/206 security figure is accurate. Green gates do not cover the adapter, attachment, notes
or partial-failure paths listed above.

---

## 12. TypeScript and production build

`npx tsc --noEmit` → exit 0. `npm run build` → exit 0, admin chunk 72.52 kB / 18.64 kB gzip,
public entry unchanged at 426.92 kB / 108.42 kB. No bundle regression.

---

## 13. Risk classification

### Critical

1. **Attachments remain retrievable after erasure** (local store and Supabase Storage/rows), via
   `GET /api/admin/attachments?id=…`. Personal documents survive a “complete” erasure.
2. **Phone number retained in Supabase** because `undefined` is skipped by the patch builder;
   the primary PII record is not fully anonymised in production mode.

### High

3. Internal notes retained (Supabase: entirely; local: only `@`/`+` notes removed).
4. Notes can be added to an erased RFQ, re-opening a PII channel.
5. Erasure is non-atomic; partial failure returns 503 with the RFQ already erased and events
   partially redacted.
6. Audit append can fail after erasure, leaving no attribution.
7. Reason-free duplicate audit records on retry; `erased_at` overwritten in Supabase.
8. Migration 1 cannot upgrade an existing `deal_events` table (varchar 32 + old type check).
9. Migration 2 is required by code but labelled proposal-only; closing a deal or setting a legal
   hold 503s until it is applied.
10. Unsalted admin-email hash is reversible by dictionary attack.

### Medium

11. `redactedAt` in the API response differs from the preserved stored timestamp on retries.
12. Repeat erasure with a different reason code rewrites the recorded reason.
13. No DB-level immutability for `deal.erasure_logged`; `service_role` can update/delete.
14. `statusTransitionsMap` has no producer; historical closure dates remain unrecoverable.
15. Legal-hold toggle is logged as `deal.note_added`, not a distinct event type.
16. `atomic`/`parity` claims in the report exceed the implementation.

### Low

17. `insert ... truncated`/error text can appear in server logs; no PII observed.
18. `alter table if exists` followed by index creation fails mid-script rather than fast.
19. `logDealEvents` still swallows event-write failures.

---

## 14. Exact required corrections

1. **Erase attachments end-to-end:** delete `rfq_attachments` rows, delete the Storage objects,
   remove `attachmentStore` entries (`rfqId`), and make `GET /api/admin/attachments` return 404
   for attachments whose parent RFQ is erased. Add a test that requests the attachment ID after
   erasure and asserts failure.
2. **Null the phone explicitly.** Send `phone: null` (and map `null` in `supabasePatchRFQ`), or
   delete the key and add a dedicated `clearPhone` operation; do not rely on `undefined`.
3. **Erase notes:** clear `internal_notes` in Supabase and replace (not partially filter) the
   array locally; block new notes on erased RFQs with **409 `RFQ_ERASED`** or store them only in
   an anonymised form.
4. **Make the workflow resumable and honest:** either perform erasure inside one Postgres
   transaction/RPC, or record a durable `erasure_started` marker and make retries idempotent;
   return a distinct status/`partial: true` payload when steps 2–3 fail, and reconcile on retry.
   Do not claim “aborted to prevent partial state”.
5. **Deduplicate audit:** write the `deal.erasure_logged` event only when the RFQ was not already
   erased (or key it by `(rfqReference, reasonCode)`), and preserve the original `erased_at` in
   the Supabase path.
6. **Pepper the operator hash:** `HMAC-SHA256(adminEmail, ERASURE_AUDIT_SECRET)` with a
   server-side secret, or use an opaque per-admin UUID.
7. **Enforce audit immutability in SQL:** revoke `delete`/`update` on `deal.erasure_logged` rows
   via a trigger/RLS policy, or move audit records to a separate append-only table.
8. **Add upgrade DDL** for `deal_events`: alter `rfq_reference` to `varchar(64)` and replace the
   type check constraint (drop by discovered name, re-add) guarded by `if exists`.
9. **Order the deployment:** apply `202611120002` before deploying code that writes `closed_at`,
   `legal_hold`, `is_erased`, `erased_at`; document it, and fail fast if `public.rfqs` is absent.
10. **Wire closure history:** build `statusTransitionsMap` from the latest `deal.status_changed`
    event with `to ∈ {Won, Lost}` and pass it to the evaluator, or add a backfill job owner.
11. **Distinct legal-hold event type** (e.g. `deal.legal_hold_changed`) and a filterable feed.
12. **Extend tests:** Supabase fetch-double parity, attachment 404 after erasure, notes erasure,
    duplicate-audit count, forced partial failure, existing-table migration upgrade, legal-hold
    PATCH, and response-vs-stored `redactedAt`.

---

## 15. Staging prerequisites

1. Supply the real `public.rfqs` DDL (columns, types, constraints, grants, RLS, ownership).
2. Apply migration 1 to an environment that **already** has the Prompt 42 table, then verify the
   `varchar(64)` alteration and the new `deal.erasure_logged` check constraint exist.
3. Apply migration 2; verify all four columns, defaults, partial indexes and existing-row
   compatibility; confirm `anon`/`authenticated` cannot read the new columns.
4. Verify `service_role` can `select`/`insert`/`update` under `FORCE RLS`, and that
   `deal.erasure_logged` cannot be deleted by the application role.
5. Run a full erasure against staging: confirm RFQ fields (including phone), notes, attachment
   rows, Storage objects and event rows are all gone/redacted; confirm the attachment endpoint
   returns 404; confirm exactly one audit row exists after two calls.
6. Force a mid-workflow failure (e.g. revoke `update` temporarily) and verify the reported state
   matches reality and a retry converges.
7. Reconcile historical `closed_at` from status events; confirm retention excludes unresolved
   deals and that legal holds survive.
8. Evidence that no production system was contacted.

---

## 16. Final verdict

**C — BLOCKED; CRITICAL DEFECTS FOUND.**

Prompt 44 makes real progress: anonymisation, erasure markers, qualification blocking, reason
codes, attributable audit, calendar-month retention and identifier unification are implemented
and locally tested. But the erasure feature still leaves downloadable attachments and, in
Supabase mode, the buyer's phone number and all internal notes in place; the multi-step workflow
is not atomic and claims otherwise; retries duplicate audit records; and neither migration
upgrades an existing database safely. These are critical privacy and data-integrity defects in
the exact feature under audit, so the corrections cannot be accepted as verified. No commit,
push, merge or deployment was performed; stash, backup branch, bundle and PostHog branch remain
intact.
