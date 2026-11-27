# SAMPLINGHUB — PROMPT 43: INDEPENDENT SECURITY AUDIT OF PROMPT 42

**Auditor:** Freebuff (independent)
**Date:** 12 November 2026
**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Local path:** `C:\Users\Sanika\Downloads\Sample Swatch book`
**Branch:** `recovery/samplinghub-deals-planning`
**Base HEAD:** `935ab45d7055126be5a4777a55abcb85f6dc69c4`
**Mode:** read-only audit (this report is the only file created)
**Verdict:** **B — PARTIALLY VERIFIED; CORRECTIONS REQUIRED**

---

## 1. Executive summary

Prompt 42's PATCH validation (A), reference validation (D) and migration hardening (E) are
implemented as specified and hold up under independent testing. The redaction (D1) and
retention (D4) features are **not fit for purpose as written**:

- Redaction removes personal data from `deal_events` but leaves the **primary PII store
  (`rfqs`) untouched**, and the very next qualification or status change re-writes the buyer's
  company name into a new event. Erasure is therefore neither complete nor durable.
- `redactedReason` stores up to 200 characters of caller-supplied free text verbatim. An operator
  can (accidentally or otherwise) write the personal data they are erasing straight back into the
  audit log.
- The Supabase redaction path **discards `tier` and `score`**, while the local path preserves
  them — the two adapters produce different audit records.
- There is **no persistent record of who authorised a redaction**; the actor is overwritten with
  `admin:redacted`, and no event or log row records the operator.
- The retention clock falls back to `submittedAt` because **no `closedAt` field exists anywhere**,
  so a deal submitted three years ago and won yesterday is immediately purge-eligible.
- "24 months" is implemented as a 30.4375-day average with 1-decimal rounding, making deals
  eligible at roughly **729 days**, not 730, and behaviour differs from calendar months around
  leap years and month ends.
- Legal hold is a free-text `[LEGAL_HOLD]` note tag or a caller-supplied ID list; there is no
  persisted, admin-settable hold field and no UI.

No authentication bypass, cross-tenant access, SQL injection or destructive operation was found.
All seven mandated commands pass, but several pass because the tests do not exercise the paths
where the defects live (Supabase redaction parity, non-finite numbers, erasure re-population,
retention boundaries).

---

## 2. Repository, branch and HEAD evidence

| Check | Observed | Result |
| :-- | :-- | :-- |
| Repository root | `C:/Users/Sanika/Downloads/Sample Swatch book` | ✔ |
| Branch | `recovery/samplinghub-deals-planning` | ✔ |
| HEAD | `935ab45d7055126be5a4777a55abcb85f6dc69c4` | ✔ |
| Stash | `stash@{0}` = `e9b2e494bb9c8ef391f28fa8cc2bdc863769ac86` | ✔ intact |
| Backup branch | `backup/samplinghub-pre-recovery-stash` = `e9b2e49…` | ✔ |
| Bundle | 34,886,853 B, "records a complete history" | ✔ |
| PostHog branch | `50cadf0…`, **not** an ancestor of HEAD | ✔ isolated |
| Prompt 40 / 41 / 42 reports | all present in `docs/audits/` | ✔ |
| Production | not contacted; no deploy | ✔ |

No branch switch, reset, clean, stash apply/pop/drop, install, migration execution or Supabase
connection occurred during this audit.

---

## 3. Prompt 42 changed-file inventory

Stage 1 (B/C) had already introduced `components/dealsFeedCursor.ts`,
`scripts/test_deals_remediation.js` and the chunked qualification code. Prompt 42 added or
changed, verified by inspection:

| File | Prompt 42 contribution |
| :-- | :-- |
| `api/admin/rfqs.ts` | `ALLOWED_STATUSES`, value/partner/note/ID validation, trimmed persistence |
| `api/_lib/events.ts` | `RFQ_REFERENCE_SAFE_PATTERN`, `isValidRfqReference`, validation in append/list, `redactDealEvents` |
| `api/admin/events.ts` | `?rfq=` validation returning 400 |
| `api/admin/events/redact.ts` | **new** redaction endpoint |
| `api/_lib/deals-retention.ts` | **new** dry-run retention evaluation |
| `supabase/migrations/202611110001_deal_events.sql` | revoke/grant/force RLS block (38 → 49 lines) |
| `scripts/test_deals_security.js` | **new** 174-assertion suite |
| `package.json` | `test` now also runs the security suite |
| `docs/audits/SAMPLINGHUB_PROMPT42_…REPORT.md` | implementation report |

All Deals files remain **untracked**; there is no commit, so `git diff` cannot attribute changes
per prompt. Attribution above is by content and by the Stage 1 inventory in Prompt 41.

---

## 4. A — PATCH validation findings

**Correct.**

- Six statuses exactly match `StoredRFQ.status` (`New`, `Under Review`, `Qualified`,
  `Quotation Sent`, `Won`, `Lost`). No case-folding, no trimming into validity.
- `status` absent → unchanged; `null`, number, empty string, padded/case variants → **400**
  `VALIDATION_INVALID_STATUS`.
- `estimatedValueUsd`: `typeof === 'number'`, `Number.isFinite`, `0 ≤ v ≤ 1_000_000`. Strings,
  arrays, objects, `null`, negatives and `1e999` (parsed as `Infinity`) are rejected. This closes
  the original `Number("12000")` coercion.
- `partnerAssigned` 1–120 trimmed; `internalNote` 1–2 000 trimmed; `id` 1–64 with control
  characters rejected.
- All validation runs **before** `retrieveAllRFQs()` and before any write; rejected payloads
  create no events and leave storage byte-identical (independently confirmed by the suite's
  before/after JSON comparison, and by code order).
- Auth, SameSite=Strict cookie, `isTrustedOrigin` CSRF check and CORS allowlist are unchanged
  and still precede mutation handling.

**Weaknesses (not blocking):**

1. `isValidId` accepts dots, spaces and other characters up to 64, while `appendDealEvent`
   requires `^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$`. A legitimate-but-legacy ID such as
   `RFQ.2026.9041` passes PATCH, persists successfully, then the audit event is rejected and
   swallowed by `logDealEvents` → the admin sees success with `eventsLogged: 0` and the audit
   trail silently misses the change. Same for DELETE. This is an **audit-integrity gap**, not a
   validation bypass.
2. `id` is validated on its trimmed length but used untrimmed for lookup, so `" RFQ-… "` yields a
   404 rather than 400 — cosmetic inconsistency.
3. Explicit `null` cannot clear a value or partner; acceptable per contract but worth documenting.

---

## 5. D — RFQ reference validation findings

**Correct and deliberately non-strict.**

- Pattern: `^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$`. It rejects comma, dot, parentheses, quotes,
  backslash, spaces, control characters and > 32 chars, so PostgREST `eq.`/`in.()` filter
  injection is closed.
- Applied consistently on write (`appendDealEvent`), single-reference read (`listDealEvents`),
  chunked reads (`listLatestQualifications` filters through the same validator), the feed
  endpoint (`?rfq=` → 400 `VALIDATION_INVALID_RFQ_REFERENCE`) and redaction.
- Strict `RFQ-YYYY-NNNN` was **not** enabled, correctly, because production reference values have
  never been evidenced. The report's staging SQL check is appropriate.
- `encodeInList` additionally quote-escapes, giving defence in depth.

**Gaps:**

1. **Silent audit loss for legacy references.** `api/rfq/submit.ts` and `api/admin/qualify.ts`
   pass DB `reference_id` values into the validator. If any production reference is a UUID, has a
   dot, or exceeds 32 chars, intake events are silently dropped (submit swallows the error) and
   manual qualification returns 503. `listLatestQualifications` silently omits those deals, so
   badges vanish with no diagnostic.
2. No logging when a reference is filtered out during badge retrieval.
3. Staging evidence still required: `SELECT reference_id FROM public.rfqs WHERE reference_id !~ '^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$';`
   plus the stricter `RFQ-\d{4}-\d{4}` check, and confirmation that no writer can create an
   out-of-pattern reference.

---

## 6. E — Migration security findings

**Source-level: correct intent; two deployment caveats.**

- `revoke all on public.deal_events from anon, authenticated` — correct, removes default
  PostgREST grants; idempotent.
- `grant select, insert … to service_role` — **insufficient for the feature set**: redaction is an
  `UPDATE`. It currently works only because Supabase's default privileges grant `ALL` on new
  tables to `service_role`, which this migration does not revoke. A project that has tightened
  default privileges would apply this migration successfully and then fail every redaction with
  `42501`. Either grant `update` explicitly or document the dependency.
- `force row level security` — correct hardening; `service_role` has `BYPASSRLS`, so legitimate
  access is unaffected, but this must be proven on staging, not assumed.
- The `for all to service_role` policy is redundant under `BYPASSRLS` but harmless and documents
  intent.
- Idempotency: `revoke`/`grant`/`force` are re-runnable; `drop policy if exists` precedes
  `create policy`. `create table if not exists` will **not** retrofit constraints onto a
  pre-existing table.
- No `drop table`, `truncate`, `delete` or `cascade`.

**Staging-only unknowns:** table ownership, `BYPASSRLS` behaviour, `rfqs.reference_id` type,
pre-existing `deal_events` shape, and whether default grants exist.

---

## 7. D1 — Redaction and authorization findings

### Controls that work

- Endpoint requires a valid admin session (401 otherwise) and a trusted origin (403 otherwise);
  unauthenticated and cross-origin calls are rejected **before** parsing the body.
- `rfqReference` is validated before any query; PostgREST filter injection is not possible.
- Redaction is scoped to one `rfq_reference`; it cannot be pointed at "all records".
- `summary` is replaced and `actor` is overwritten; the response is `no-store`; errors return a
  generic 503 without row data.
- Event ID, type, reference and timestamp survive, so audit continuity is preserved.

### Defects

1. **Incomplete erasure (high).** `redactDealEvents` only touches `deal_events`. The `rfqs` row
   still holds `fullName`, `companyName`, `email`, `phone` and `specifications`. The feature is
   labelled "personal-data erasure" but leaves the primary PII store intact.
2. **Re-population (high).** Because the RFQ is untouched, any later `POST /api/admin/qualify`,
   status change, note or partner assignment writes a **new** event containing the company name
   (`summary: \`${company}: …\``). Requirement 9 (“original personal information cannot be
   repopulated by repeated processing”) is not met. There is no `erased` flag, no write block and
   no read-time masking.
3. **`redactedReason` is an unvalidated PII channel (high).** Up to 200 characters of
   caller-supplied free text are stored verbatim in metadata and returned by the feed. A reason
   such as “Erase Jane Doe, jane@acme.com” reintroduces exactly the data being erased. Requirement
   5 fails.
4. **No audit of the erasure action (high).** No event is emitted, no table records the operator,
   and `actor` is overwritten with `admin:redacted`. A redaction cannot be attributed or reviewed;
   requirement 12 (“auditable, owner-controlled workflow”) is only partially met.
5. **Adapter divergence (medium).** The Supabase path replaces `metadata` with
   `{redacted, redactedAt, redactedReason}`, losing `tier`/`score`; the local path preserves them.
   The API therefore produces different audit records by environment, and violates requirement 7
   in Supabase mode.
6. **Idempotency is overstated (medium).** Repeated calls mutate `redactedAt` (and
   `redactedReason`) on every invocation. Data converges, but the record is not stable, and the
   original redaction timestamp is lost.
7. **Authorization is coarse (medium).** Any valid admin session may redact any reference. With a
   single shared admin credential this is the same person, but there is no owner confirmation,
   dual control or role check, and no confirmation that the RFQ exists.
8. **Per-reference only (medium).** A data subject with several deals must be redacted deal by
   deal; there is no identity-level erasure.
9. **Race with intake/qualification (medium).** A concurrent or subsequent event write can land
   after the PATCH, so erasure is not atomic with respect to new events.
10. **`rfqReference` retention (low/medium).** The reference is pseudonymous, but combined with
    the retained `rfqs` row it still resolves to the person; alone it is not direct PII.

---

## 8. D4 — Retention-policy findings

**Correct:** only `Won`/`Lost` are considered; active statuses increment `activeIgnoredCount` and
are never candidates; legal-hold flags/notes/IDs are excluded; the module performs no I/O and no
mutations; audit events are not touched.

**Defects:**

1. **Wrong retention clock (high).** `rfq.closedAt || rfq.submittedAt || now`. `StoredRFQ` has
   **no `closedAt` field** (confirmed: the only `closedAt` occurrences in the codebase are inside
   this module). In practice the clock always starts at **submission**, so an old deal closed
   yesterday is immediately purge-eligible. The correct source is the latest
   `deal.status_changed` event whose `to` is `Won`/`Lost` (or a new persisted `closedAt`).
2. **24 months is not calendar months (medium).** `ageMonths = round(days / 30.4375 * 10) / 10`,
   compared with `>= 24`. Effects:
   - 729.0 days → 23.951 → rounds to **24.0 → eligible**, i.e. roughly a day early.
   - 24 true calendar months can be 730 or 731 days (leap years), and month-end cases such as
     29 Feb → 28/29 Feb are not modelled at all.
   - "730 days" would also not equal 24 calendar months in every case. Use calendar arithmetic
     (`addMonths` with day clamping) and an explicit boundary test, or state the policy in days
     and drop the "24 months" wording.
3. **Legal hold is not enforceable (high).** There is no `legalHold` column, no admin control and
   no UI; holds exist only as a free-text `[LEGAL_HOLD]` note tag (which any admin can edit or
   delete) or as a caller-supplied ID list. A retention job built on this could purge under hold.
4. **No link to erasure.** The docstring says audit events are redacted under D1, but no code
   connects retention to redaction, and no purge job exists (correctly, per instructions).
5. `totalEvaluated` uses `rfqs.length` while the loop skips non-objects; a null entry makes the
   totals inconsistent.

---

## 9. Cross-module security review

| Interaction | Finding |
| :-- | :-- |
| Submit → event log | Reference validation is fail-closed inside `appendDealEvent`, but submit **swallows** the error. A non-conforming production reference silently loses `deal.created`/`deal.qualified`, while the RFQ still returns 201. |
| Admin PATCH/DELETE → event log | `isValidId` (64, permissive) and the reference pattern (32, restricted) disagree, so some successful admin writes log zero events. |
| Qualify → event log | Reference validation failure returns 503 (fail-closed) — correct, but a legacy reference makes qualification permanently unavailable. |
| Feed → list | `?rfq=` is validated (400). Badge retrieval silently drops invalid references rather than reporting them. |
| Redaction → RFQ lifecycle | Redaction does not mark the RFQ; subsequent admin actions recreate PII. No lock, no idempotent erasure marker. |
| Retention → redaction | Documented as linked; not implemented. Legal hold has no persisted source of truth. |
| AuthN/AuthZ | Consistent across all Deals endpoints; no privilege escalation introduced. The redaction endpoint is admin-only, origin-checked, `no-store`. |
| Route layout | `api/admin/events.ts` (file) and `api/admin/events/redact.ts` (directory) coexist. Vercel resolves these to `/api/admin/events` and `/api/admin/events/redact`, but this file/directory pair should be verified on a real deployment. |

---

## 10. Test results and actual exit codes

| # | Command | Result | Exit |
| :-- | :-- | :-- | --: |
| 1 | `node scripts/test_deals_slice.js` | 24 passed, 0 failed | 0 |
| 2 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_handlers.js` | 28 passed, 0 failed | 0 |
| 3 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_remediation.js` | 28 passed, 0 failed | 0 |
| 4 | `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_security.js` | 174 passed, 0 failed | 0 |
| 5 | `npm test` | 23 + 24 + 28 + 28 + 174 = **277 passed**, 0 failed | 0 |
| 6 | `npx tsc --noEmit` | no output | 0 |
| 7 | `npm run build` | 20 routes + `404.html`; entry 426.92 kB / 108.42 kB gzip | 0 |

The reported **277/277** figure is accurate.

### Test-quality issues (not failures)

1. **`NaN`/`Infinity` cases are not actually exercised.** In the test body those values are
   passed through `JSON.stringify`, which serialises them as `null`; the suite therefore tests
   `null` four times. The production code does reject genuine `Infinity` (from `1e999`), but the
   assertion does not prove it. Use a raw JSON string (`'{"estimatedValueUsd":1e999}'`).
2. **No Supabase redaction test.** The adapter divergence (metadata loss) is untested.
3. **No test for a `reason` containing personal data**, nor for re-population after redaction.
4. **No test for the `closedAt` fallback**, 729/730-day boundary, leap-year or month-end cases.
5. **Migration "tests" are `String.includes` assertions** — they verify text, not database
   outcomes. Staging evidence is still required.
6. **No test for `isValidId` vs reference-pattern mismatch**, so the silent audit-gap defect
   passes unnoticed.
7. All security tests run in local file mode with Supabase env deleted; the production adapter
   paths are never executed.

---

## 11. TypeScript and build verification

`npx tsc --noEmit` and `npm run build` both pass (exit 0). The build emits the same entry bundle
as Stage 1 (426.92 kB raw / 108.42 kB gzip), so Prompt 42 introduced no bundle regression. The
admin chunk grew slightly (72.52 kB) from the validation and feed changes.

---

## 12. Preservation evidence

| Item | Evidence | Result |
| :-- | :-- | :-- |
| Stash | `refs/stash` = `e9b2e49…`, subject unchanged | ✔ |
| Backup branch | `backup/samplinghub-pre-recovery-stash` = `e9b2e49…` | ✔ |
| Bundle | `SwatchCraftIndia_PRE_RECOVERY_BACKUP.bundle`, 34,886,853 B, verifies | ✔ |
| PostHog branch | `50cadf0…`, not an ancestor of HEAD | ✔ |
| Prompt 40/41/42 reports | all present | ✔ |
| Production DB | not accessed | ✔ |
| Migration | not executed | ✔ |
| Commit/push/merge/deploy | none | ✔ |

---

## 13. Risks

### Critical
None that grant unauthorised access or destroy data today. The redaction workflow is *functionally*
incomplete (see High), and must not be represented as complete erasure.

### High
1. Erasure does not touch the `rfqs` PII row and is undone by the next qualification or status
   change (re-population).
2. `redactedReason` stores arbitrary caller text, including PII, in the audit log.
3. No attributable, persisted audit record of who performed a redaction.
4. Retention clock uses `submittedAt` because `closedAt` does not exist → premature eligibility.
5. Legal hold is only a free-text note or in-memory list; not enforceable.
6. Legacy/non-conforming reference IDs silently lose audit events and badges.

### Medium
7. Supabase redaction drops `tier`/`score` while local preserves them.
8. Repeated redaction mutates `redactedAt`/`redactedReason`; "idempotent" is overstated.
9. `grant select, insert` omits the `update` needed by redaction.
10. "24 months" is a 30.4375-day average with rounding; ~729-day effective threshold and no
    calendar/leap handling.
11. Any admin can redact any deal; no owner confirmation or dual control.
12. Erasure is per-reference, not per-person.
13. Race between redaction and concurrent event writes.

### Low
14. `id` trimmed for validation but not for lookup.
15. File/directory route coexistence needs deployment verification.
16. Test assertions on migration text rather than DB behaviour.

---

## 14. Exact required corrections

1. **Make erasure complete or rename it.** Either anonymise the RFQ row (name, company, email,
   phone, specifications) in the same operation, or add an `erased_at` flag and mask those fields
   at read time. Do not call the endpoint "erasure" while the PII row remains intact.
2. **Block re-population.** Once erased, reject/suppress qualification and admin writes that
   derive a summary from the RFQ, or resolve names at read time from a redactable source. Add a
   regression test that redacts and then re-runs the agent and asserts no PII reappears.
3. **Constrain `redactedReason`.** Accept only a bounded enum/code (or ≤120 chars of
   `[A-Za-z0-9 _-]`), never free text; strip anything resembling an email, domain or phone.
4. **Record the erasure action immutably.** Emit a dedicated audit event (or append to a separate
   audit table) with the acting admin, reference, timestamp and reason code — outside the redacted
   rows, so attribution survives.
5. **Restore metadata parity.** Preserve `tier`/`score` in the Supabase PATCH, or drop them
   consistently and update the contract.
6. **Add `update` to the service_role grant** (or document reliance on default privileges) and
   note that `delete` is intentionally absent.
7. **Derive `closedAt` from the event log** (latest `deal.status_changed` to `Won`/`Lost`) or add a
   persisted `closedAt` column written on transition; never fall back to `submittedAt`.
8. **Use calendar-month arithmetic** (`addMonths` with day clamping), remove the 1-decimal
   rounding, and add boundary tests for 729/730/731 days, 29 Feb and month ends. Document whether
   the rule is 24 calendar months or 730 days.
9. **Persist legal hold** as a first-class, admin-settable field with its own audit event; do not
   rely on a note tag.
10. **Align ID validation with the reference pattern** (or log a warnings-level `EVENT_INVALID`
    and surface `eventsLogged: 0` to the UI) so legacy IDs cannot silently drop audit events.
11. **Extend tests**: raw `1e999` JSON, Supabase redaction parity via a fetch double, reason-PII
    rejection, post-redaction re-population, retention boundaries/leap years, legacy-ID event gap.
12. **Log filtered references** during badge retrieval so missing badges are diagnosable.

---

## 15. Staging prerequisites

No staging action was performed. Before production approval, provide evidence for:

1. `rfqs.reference_id` values all match the widened safe pattern, and the count that would fail
   strict `RFQ-YYYY-NNNN` (expected: 0 before enabling it).
2. `deal_events` created on staging; migration applied **twice** without error.
3. `anon` and `authenticated` receive `42501` on `select`/`insert`/`update`; `service_role` can
   `select`, `insert` **and `update`** (redaction), including under `FORCE ROW LEVEL SECURITY`.
4. Redaction PATCH updates every event for a reference, returns the correct count, and does not
   exceed PostgREST's max-rows silently.
5. Redaction followed by a qualification run proves whether PII reappears (it will, until
   correction 2 is implemented).
6. Retention evaluation against real closed deals with known closure dates, including a
   leap-year boundary, matches the agreed policy.
7. Route resolution for `/api/admin/events/redact` on a real deployment.
8. No production credentials used; secrets stay in the platform.

---

## 16. Final verdict

**B — PARTIALLY VERIFIED; CORRECTIONS REQUIRED.**

A, D and E are implemented correctly and independently confirmed. D1 and D4 exist, are
authenticated and mutation-safe, but do not meet their own stated guarantees: erasure is
incomplete and reversible by normal admin activity, it can re-store personal data through
`redactedReason`, it is unattributable, and the retention clock is based on submission rather
than closure with non-calendar month arithmetic. No commit, push, merge or deployment was
performed; the stash, backup branch, bundle and PostHog branch remain intact.
