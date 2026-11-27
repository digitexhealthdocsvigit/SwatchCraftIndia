# SamplingHub — Prompt 40: Deals Remediation Implementation Contract

**Status:** planning contract only — no code implemented
**Date:** 11 November 2026
**Branch audited:** `recovery/samplinghub-deals-planning`
**HEAD audited:** `935ab45d7055126be5a4777a55abcb85f6dc69c4`
**Source audit:** `SAMPLINGHUB_PROMPT39_DEALS_INDEPENDENT_AUDIT` (verdict B — Partially Ready)
**Implementer:** Antigravity
**Independent verifier:** Freebuff

This contract converts the Prompt 39 findings into exact, testable work. It is written to be
implemented without further interpretation, except for the owner decisions listed in §9.

---

## 1. Executive summary

The Deals vertical slice passes every existing gate: Deals slice 24/24, Deal handlers 28/28,
`tsc --noEmit` exit 0, `npm test` exit 0 (23 + 24 + 28 assertions), `npm run build` exit 0.
Its security posture is sound for a single-admin deployment: cookie-only HMAC sessions,
origin checks on mutations, service-role-only event writes, fail-closed production storage.

Four source-level defects and one migration-hardening gap must be fixed before the slice is
committed as a baseline:

| ID | Defect | Severity | Blocking |
| :-- | :-- | :-- | :-- |
| A | `PATCH /api/admin/rfqs` accepts unvalidated `status`, `estimatedValueUsd`, `partnerAssigned`, `internalNote` | High (data integrity) | Commit |
| B | Latest qualification derived from the newest 100 global events; badges disappear | High (correctness) | Commit |
| C | Feed cursor uses `created_at > since` with a timestamp-only cursor; ties are skipped | Medium (correctness) | Commit |
| D | `rfq` query parameter interpolated into a PostgREST filter without validation | Medium (query tampering) | Commit |
| E | Migration lacks explicit privilege revocation and `FORCE ROW LEVEL SECURITY` | Medium (defence-in-depth) | Staging |

One privacy gap (buyer names and email domains retained in the audit log with no erasure path)
is real but **must not block the code commit**; it blocks production traffic and requires an
owner decision. See §8 and §9.

No authentication bypass, secret exposure, SQL injection, or destructive behaviour was found.
The slice must not be deployed to production on the strength of this contract alone.

---

## 2. Baseline verification (performed 11 Nov 2026)

| Item | Value | Result |
| :-- | :-- | :-- |
| Repository root | `C:/Users/Sanika/Downloads/Sample Swatch book` | ✔ |
| Branch | `recovery/samplinghub-deals-planning` | ✔ expected |
| HEAD | `935ab45d7055126be5a4777a55abcb85f6dc69c4` | ✔ expected |
| Recovered entries | 20 recovered paths + the pre-existing Prompt 36 report (21 status entries) | ✔ |
| Tracked diff vs stash | identical (`git diff --quiet e9b2e49 -- .`) | ✔ |
| Stash | `stash@{0}` = `e9b2e494bb9c8ef391f28fa8cc2bdc863769ac86` | ✔ intact |
| Backup branch | `backup/samplinghub-pre-recovery-stash` = `e9b2e49…` | ✔ intact |
| Bundle | `SwatchCraftIndia_PRE_RECOVERY_BACKUP.bundle`, 34,886,853 B | ✔ complete history |
| PostHog branch | `feat/samplinghub-posthog-free-analytics` @ `50cadf0…` | ✔ separate, not an ancestor |
| Production | serves `assets/index-CPYKmBiu.js` (build `843dfb7`) | ✔ untouched |

No branch switch, stash operation, install, migration execution, Supabase access, commit,
push, merge or deployment occurred while producing this contract.

---

## 3. Issue A — PATCH validation

**File / function:** `api/admin/rfqs.ts`, handler `PATCH` branch (lines 132–231); payload
destructured at line 134; persistence at lines 165–171.

**Root cause.** The handler trusts the client payload:

```ts
const { id, status, internalNote, estimatedValueUsd, partnerAssigned } = payload;
...
updated = await persistRFQUpdate(id, {
  status: status || existing.status,
  internalNotes: updatedNotes,
  estimatedValueUsd:
    estimatedValueUsd !== undefined ? Number(estimatedValueUsd) : existing.estimatedValueUsd,
  partnerAssigned: partnerAssigned || existing.partnerAssigned,
});
```

There is no enum check, no numeric bounds, no length cap. In local mode a junk status is
persisted silently; in Supabase mode a DB check constraint would reject it *after* the write
attempt, producing a 503 that the operator cannot distinguish from an outage.

### A1. Status

- **Allowed values (authoritative, source-verified):** `New`, `Under Review`, `Qualified`,
  `Quotation Sent`, `Won`, `Lost` (`api/_lib/store.ts:40`, mirrored at
  `components/AdminDashboard.tsx:71`).
- **Note:** Prompt 40 refers to a "five-stage enum"; the source actually has **six** states
  including the intake state `New`. The contract uses all six. Do not drop `New`.
- **Rules:** absent / `undefined` → unchanged; `null` → 400; anything not an exact member of
  the set (including case variants and whitespace-padded values) → **400** with
  `{ error: 'Invalid status', code: 'VALIDATION_INVALID_STATUS', allowed: [...] }`.
- **No trimming into validity.** `" qualified "` is rejected, not coerced.

### A2. estimatedValueUsd

- **Accepted:** absent → unchanged; otherwise a JSON number with
  `Number.isFinite(value) === true`, `value >= 0`, `value <= 1_000_000`.
- **Rejected with 400:** `null`, strings (including `"12000"`), booleans, arrays, objects,
  `NaN`, `Infinity` (reachable through `JSON.parse('1e999')`), negative numbers, and values
  above the cap. Code: `VALIDATION_INVALID_VALUE`.
- **No silent coercion.** Replace `Number(estimatedValueUsd)` with the validated value.
- **Cap justification:** the largest credible single order in this business is a
  multi-collection OEM programme. The published calculator base is $45/unit; a 2,000-unit
  programme is ≈ $90k, and a generous custom programme with tooling is < $300k. A
  **$1,000,000** ceiling is ~3× the largest plausible deal, cannot truncate a real order,
  and bounds the pipeline-sum display (`AdminDashboard.tsx:554`) against overflow and
  absurd values. Cents are allowed; do not round (rounding is silent coercion).
- **Owner confirmation requested** (§9, D2) before the cap is finalised.

### A3. partnerAssigned

- Absent → unchanged. Present must be a string; trimmed length 1–120; reject 400 on empty,
  whitespace-only, non-string, or > 120 (`VALIDATION_INVALID_PARTNER`).
- Do **not** add clearing semantics in this change (`""` is rejected rather than unassigning);
  unassignment is a separate product decision.

### A4. internalNote

- Absent → unchanged (no note appended). Present must be a string; trimmed length 1–2000;
  reject 400 otherwise (`VALIDATION_INVALID_NOTE`). The append behaviour
  (`[...existing.internalNotes, note]`) and the `deal.note_added` event remain unchanged.

### A5. id

- Keep the existing required-string check; additionally bound to 1–64 characters and reject
  control characters. `VALIDATION_INVALID_ID`.

### Expected behaviour

Valid PATCH behaves exactly as today (status/note/partner/value persisted, events emitted,
`eventsLogged` returned, feed refresh token incremented client-side). Invalid input returns
400 **before** `retrieveAllRFQs()` and before any write, so no partial state and no phantom
event.

### Security implications

Closes a data-integrity hole that could poison pipeline reporting and probe DB constraints.
Prevents an authenticated admin session (or a stolen one) from writing arbitrary state.
No change to authentication or origin checks.

### Regression risks

- `AdminDashboard` currently sends `status` on every status change and may send
  `estimatedValueUsd` from a number input — both valid.
- Existing records with legacy non-enum statuses would become unpatchable until corrected;
  acceptable, but the loader should surface a read-only warning (optional, P2).
- The note field may legitimately contain long text; 2,000 chars exceeds any observed note.

### Required tests

Local handler tests (extend `scripts/test_deals_handlers.js`): T1–T3, T13–T16 in §6.

### Acceptance criteria

1. Every invalid case returns **400** and leaves storage byte-identical (`getAllRFQs()` deep-equal
   before/after; no new events).
2. Every valid case returns 200 with the same shape as today.
3. `npm test` and `tsc --noEmit` pass.

---

## 4. Issue B — Qualification badge pagination

**Files / functions:**
`api/admin/rfqs.ts` `GET` branch, lines 79–90 (`latestQualification`, `listDealEvents({ limit: 100 })`);
`api/_lib/events.ts` `listDealEvents` (line 189) and `ListDealEventsOptions` (line 183).

**Root cause.** Badges are derived by scanning **the 100 newest events of any type across the
whole log** and taking the first `deal.qualified` per reference. Twenty routine status/note
events across a handful of deals push older qualifications out of that window; the badge then
vanishes with no error while the qualification still exists in the log.

### B1. API shape

Add to `api/_lib/events.ts`:

```ts
export interface ListDealEventsOptions {
  limit?: number;
  since?: string;
  rfqReference?: string;
  type?: DealEventType;          // NEW — maps to PostgREST `type=eq.<type>`
}

export async function listLatestQualifications(
  rfqReferences: string[]
): Promise<Map<string, DealEvent>>;
```

`listLatestQualifications` returns at most one event per input reference — the newest
`deal.qualified` by `(created_at desc, id desc)` — and never throws for an individual missing
reference.

### B2. Supabase strategy (no N+1)

1. De-duplicate and validate input references; cap the call at 500 references (the RFQ list is
   already fully fetched, so this is a bound, not a truncation of real data).
2. Chunk references into groups of **25**.
3. Per chunk, issue **one** query:
   `GET /rest/v1/deal_events?select=*&type=eq.deal.qualified&rfq_reference=in.(<encoded list>)&order=created_at.desc,id.desc&limit=100`
4. If the page is full (100 rows) and some chunk references remain unresolved, fetch the next
   page with `offset` (max **5 pages / 500 rows per chunk**).
5. Any reference still unresolved after the cap gets **one** targeted query
   (`rfq_reference=eq.<ref>&type=eq.deal.qualified&limit=1`). This is bounded by unresolved
   references only and is normally zero.
6. Merge results; newest wins.

Query count: `ceil(N/25)` in the normal case (≈ 1 query for 20 deals), not `N`.

### B3. Local adapter

Filter `memoryEvents` (already newest-first) by `type === 'deal.qualified'`, keep the first per
reference, ignore unknown references. No file-format change.

### B4. Handler change

Replace the `listDealEvents({ limit: 100 })` scan with a single
`await listLatestQualifications(rawRfqs.map(r => r.id))`, keeping the existing try/catch that
degrades to "no badges" with a `console.warn`. Do not fail `GET /api/admin/rfqs` when the event
log is down.

### Expected behaviour

Badges survive arbitrary log volume; ordering is deterministic (newest qualification wins,
`id` breaks timestamp ties); the RFQ list still loads when the event store is unavailable.

### Security implications

None negative: the new `type` filter is a fixed enum value, and reference values are validated
(§7) before use. Read volume per request is bounded (≤ 500 rows per chunk), reducing the
current unbounded-scan pressure.

### Regression risks

Extra queries per admin list load (1–2 typical). Keep the 5-second feed polling independent;
do not add the qualification query to the feed endpoint.

### Required tests

T4 (local, 150 events) and T17 (Supabase/staging) in §6.

### Acceptance criteria

1. With ≥ 150 `deal.status_changed` events newer than a `deal.qualified`, the badge is still
   returned for the older qualification.
2. With two qualifications for one deal, the newer is returned; equal timestamps resolve by
   descending `id`.
3. Local mode makes zero network calls; Supabase mode issues ≤ `ceil(N/25) + unresolved` queries
   (instrumented in a test double).

---

## 5. Issue C — Activity feed cursor

**File / function:** `components/DealsActivityFeed.tsx`, `fetchEvents` (lines 50–90),
`sinceRef` (line 48), polling effect (lines 94–99).

**Root cause.** The cursor is a single timestamp taken from `incoming[0].createdAt` and sent as
`since`, which the server turns into `created_at=gt.<ts>`. Any event whose `created_at` equals
the cursor timestamp — routine, because Postgres `now()` is transaction-scoped and two intake
events can share a millisecond — is permanently skipped.

### Decision: `gte` + client-side dedupe by ID

**Chosen:** send the cursor as `since` but change the server comparison to **`gte`**, and rely on
the existing ID-based merge to drop duplicates.

**Why not a compound `(created_at, id)` cursor:**

- PostgREST cannot express a row-value comparison; it would require an `or=(created_at.gt.X,and(created_at.eq.X,id.gt.Y))`
  filter with UUID ordering semantics that differ between `uuid` and `text`, and that is fragile
  across PostgREST versions.
- It would add a second ordering key to every query and still need ID dedupe on the client.
- `gte` plus dedupe is strictly simpler and makes skipping impossible; the cost is a bounded
  re-fetch of the events at exactly the cursor timestamp (normally 1–2 rows, ≤ 20 per poll).

### Exact changes

1. `api/_lib/events.ts` `listDealEvents`: change the Supabase filter from `gt.${since}` to
   `gte.${since}`; keep `order=created_at.desc,id.desc`. (Document the change in the interface
   comment: `since` is inclusive.)
2. `components/DealsActivityFeed.tsx`:
   - Keep `sinceRef` but only ever advance it to `max(createdAt)` across the merged page, never
     from `incoming[0]` blindly.
   - Keep the ID-based merge (already present) as the dedupe mechanism; it must also bound the
     retained list to 40 (already present).
   - Add a `seenIds` ref capped at 200 entries as a secondary guard, so a re-delivered page
     cannot duplicate rows even if merge logic changes.
   - Create an `AbortController` per `fetchEvents` call, store it in a ref, abort the previous
     request before starting a new one, and abort on unmount. Swallow `AbortError` without
     setting `error` state.
   - Set `sinceRef` only on a successful response containing at least one event.

3. No server change to the feed endpoint beyond the `gte` comparison.

### Expected behaviour

No skipped events at equal timestamps; no duplicates from overlapping polls; no state updates
after unmount; visibility pause unchanged.

### Security implications

None. The cursor remains an ISO timestamp supplied by the client and is validated (400 on
invalid) — no injection surface.

### Regression risks

Slightly more rows returned per poll; the 20-row limit bounds it. Initial load unchanged.

### Required tests

T5, T6, T9 in §6 (local component-level logic via a fetch double; no browser automation
required for acceptance).

### Acceptance criteria

1. Two events with identical `created_at` both appear after one poll cycle.
2. Polling twice with the same cursor yields no duplicate rows.
3. Unmounting mid-request produces no console error and no state update warning.

---

## 6. Issue D — PostgREST filter validation

**File / function:** `api/_lib/events.ts`, `listDealEvents` line 200
(`params.set('rfq_reference', \`eq.${rfqReference}\`)`); caller `api/admin/events.ts` line ~40.

**Root cause.** The query parameter `?rfq=` flows unvalidated into a PostgREST filter value.
`URLSearchParams` percent-encodes the URL, but PostgREST decodes the value and parses it as
filter syntax, so characters such as `,` (OR), `.` (operator nesting), `(`, `)`, and spaces can
alter the predicate. Impact is read-only and admin-only, but it is query tampering and must be
closed.

### Confirmed reference format (source-verified)

Generated at `api/_lib/store.ts:190` and `:474`:

```ts
`RFQ-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`
```

Seed records use the same shape (`RFQ-2026-9041`, `RFQ-2026-8874`, `RFQ-2026-7612`). The
Supabase path persists this value as `reference_id` and returns it as the RFQ `id`
(`store.ts:193, 245, 264`). Therefore:

```ts
const RFQ_REFERENCE_PATTERN = /^RFQ-\d{4}-\d{4}$/;
```

### Exact changes

1. Export `isValidRfqReference(value: unknown): value is string` from `api/_lib/events.ts`.
2. In `listDealEvents`, when `options.rfqReference` is provided and fails the pattern, throw
   `EVENT_INVALID: malformed rfqReference` **before** any fetch. Do not silently drop the filter
   (that would broaden the result set).
3. In `api/admin/events.ts`, validate `?rfq=` and return **400**
   `{ error: 'Invalid rfq reference', code: 'VALIDATION_INVALID_RFQ_REFERENCE' }`.
4. `rfqReference` written to events is already validated by `cleanText(..., 32)`; add the
   pattern to `appendDealEvent` as well, so no malformed reference can be written.
5. Encode with `URLSearchParams` as today (never string-concatenate the URL).

### Expected behaviour

`?rfq=RFQ-2026-9041` → 200, filtered. `?rfq=eq.x,or(...)` / dots / parentheses / spaces /
newlines / > 32 chars → 400. No DB request is made for malformed input.

### Security implications

Removes the filter-injection surface and hardens the write path against junk references.
Preserves the "audit survives deletion" design (references are not resolved against `rfqs`).

### Regression risks

Any legacy/imported RFQ whose `reference_id` does not match `RFQ-YYYY-NNNN` becomes unfilterable
by the `rfq` parameter. Owner decision D3 (§9). Mitigation if legacy IDs exist: widen to
`^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$` and still reject all filter metacharacters
(`, . ( ) " \` space`).

### Required tests

T7, T8, T18 in §6.

### Acceptance criteria

1. Metacharacter payloads return 400 with no outbound PostgREST call (assert with a fetch spy).
2. A valid reference returns only that deal's events.
3. `appendDealEvent` rejects a malformed reference before any network call.

---

## 7. Issue E — Migration hardening

**File:** `supabase/migrations/202611110001_deal_events.sql` (38 lines).

**Current state.** `create table if not exists`, constrained `type`, `summary` length check,
two indexes, `enable row level security`, and one `for all to service_role` policy. No explicit
privilege revocation; no `FORCE ROW LEVEL SECURITY`.

### Exact SQL to add (after the table and policy, at the end of the migration)

```sql
-- Defence in depth: rely on RLS, and remove the default PostgREST grants that Supabase
-- applies to new public tables for the anon and authenticated roles.
revoke all on public.deal_events from anon, authenticated;

-- The application accesses this table exclusively through the service role.
grant select, insert on public.deal_events to service_role;

-- Apply RLS even to the table owner. service_role has BYPASSRLS and is unaffected;
-- verify that behaviour on staging before production (see §11).
alter table public.deal_events force row level security;
```

### Evaluated points

- **Revoking from `anon`/`authenticated`:** correct and idempotent (`revoke` on absent grants is
  a no-op). It removes reliance on "RLS enabled + no policy" alone.
- **Preserving service-role access:** `grant select, insert` is sufficient — the application
  never updates or deletes events. Keep `grant usage on schema public` to `service_role` as
  Supabase already provides it; do not grant `all`.
- **`FORCE ROW LEVEL SECURITY`:** makes policies apply to the table owner. It does **not**
  override `BYPASSRLS`, which the Supabase `service_role` holds, so legitimate service-role
  reads/writes continue to work. This must be *proven* on staging, not assumed.
- **Do not** remove the existing `to service_role` policy: with `FORCE RLS` it is the explicit
  statement of intent, and it costs nothing.
- **Idempotency:** all three statements are re-runnable. `create table if not exists` still does
  not retrofit constraints onto a pre-existing table; if `deal_events` already exists in any
  environment, inspect it before running (see §11).
- **No `updated_at`/`deleted_at`:** this table is append-only by design; do not add them.

### Source-level vs staging

Source review can confirm syntax, ordering, and intent. It **cannot** confirm: whether default
grants exist in the target project, whether `service_role` retains access under
`FORCE RLS`, whether `public.rfqs.reference_id` is `text/varchar` (not `uuid`), or whether the
RLS state matches. Those are staging checks (§11) and must be evidenced.

### Acceptance criteria

1. Migration applies cleanly on a fresh staging database and is re-runnable without error.
2. `anon`/`authenticated` receive `42501` (permission denied) on `select`/`insert`.
3. Service-role insert/list round-trips, including `metadata` and `created_at`.
4. Deleting an RFQ leaves its `deal_events` rows intact.
5. No production access at any point.

---

## 8. Personal data retention and erasure

**Exposure found.** `deal.created` / `deal.qualified` summaries contain the buyer/company name
(`api/rfq/submit.ts:130, 146`; `api/admin/qualify.ts:99`). Qualification metadata contains
`reasons`, including the corporate email domain (e.g. `+10 email: corporate domain (acme.com)`).
`actor` contains the admin email. All of this is retained indefinitely, and the append-only
design has no erasure path.

### Option A — Redaction of existing events (recommended)

- Add `redacted_at timestamptz null` to `deal_events` (new migration, not this one).
- New admin-only endpoint `POST /api/admin/events/redact` (trusted origin, session required,
  body `{ rfqReference, reason }`) that, in one statement, replaces `summary` with
  `"Redacted on data-erasure request"`, sets `metadata = '{"redacted": true}'`, and stamps
  `redacted_at`.
- Event `id`, `type`, `rfq_reference`, `created_at` survive, so the audit trail still proves an
  event happened; the personal data does not.
- The action itself is logged (server log + a `deal.redacted`-style operational record is
  **not** added to the enum in this change; use an out-of-band audit note to avoid reviving the
  PII in a second event).

**Effort:** ≈ 4–5 h (endpoint + migration + tests + operator runbook).
**Pros:** true erasure, no read-path change, simple display logic.
**Cons:** irreversible loss of audit detail; needs dual control (two-person approval) to prevent
abuse; summary text becomes generic.

### Option B — Data minimisation by reference

- Stop writing names/domains into events. Store `rfq_reference`, type, actor id, and
  non-identifying structured fields (`productType`, `quantityTier`, `score`, `tier`,
  `reasons` without the domain).
- Resolve display names at read time by joining to `rfqs`; when the RFQ is deleted, the feed
  shows `"Deleted deal RFQ-…"`.
- Requires rewriting every producer, changing the feed rendering, and accepting that deleted
  deals lose their human-readable history permanently.

**Effort:** ≈ 8–10 h (producer changes, read-path join, feed/UI changes, migration/backfill
decision, tests).
**Pros:** no erasure endpoint, minimal data at rest, privacy-by-design.
**Cons:** audit readability degrades after deletion; historical events keep the old shape unless
backfilled; larger blast radius; does not by itself satisfy a retrospective erasure request for
events already written.

### Recommendation

**Option A**, as a separately approved follow-up, because it is cheaper, preserves audit
integrity, and handles both future and already-written events. Option B remains the better
long-term architecture once a second department writes events.

**Owner decisions required:** choose A or B; approve who may authorise redaction; approve a
retention period (suggest 24 months for closed deals, then redact/anonymise). No existing record
may be deleted or redacted as part of this contract.

---

## 9. Prioritisation

| ID | Item | Priority | Rationale |
| :-- | :-- | :-- | :-- |
| A | PATCH validation | **P0** | Data integrity; trivial to exploit with a valid session |
| B | Qualification lookup | **P0** | Badges silently disappear as the log grows |
| C | Feed cursor + abort | **P0** | Events silently skipped at timestamp ties |
| D | RFQ reference validation | **P0** | Query tampering; cheap to close |
| E | Migration hardening (SQL) | **P0** (source) | Must ship with the migration, not after |
| — | Re-run all five existing gates | **P0** | No commit without green |
| — | Staging migration run + RLS evidence | **P1** | Cannot be proven locally |
| — | Erasure/redaction decision + implementation | **P1** | Blocks production traffic, not the code commit |
| — | Retention job, event cap/archival | **P2** | Scale concern, not correctness today |
| — | Qualification idempotency/dedupe | **P2** | Log noise; no incorrect state |
| — | RBAC / multi-admin isolation | **P2** | Out of scope until a second admin exists |
| — | Realtime transport | **P2** | 5 s polling is an accepted bound |

**Does erasure block the initial code commit?** No. The slice is not deployed, production serves
`843dfb7`, and no customer event has been written by this code. Erasure must block **production
traffic** and be resolved before the first real RFQ is accepted on a deployment that includes
this slice.

**Owner decisions required before implementation starts:**

- **D1 — Erasure approach:** Option A (redaction) or Option B (minimisation). Recommended: A.
- **D2 — Value cap:** confirm $1,000,000, or supply the business maximum.
- **D3 — Legacy references:** confirm every production `rfqs.reference_id` matches
  `RFQ-YYYY-NNNN`, or authorise the widened `^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$` pattern.
- **D4 — Retention period** for closed deals (suggest 24 months).

---

## 10. Test matrix

Local = runnable with `node`/`tsc` on this branch. Staging = requires a Supabase staging project
and a deployed preview; no production access.

| ID | Test | Input | Expected result | Expected DB behaviour | Prevents | Where |
| :-- | :-- | :-- | :-- | :-- | :-- | :-- |
| T1 | Invalid status | `PATCH { status: 'Closed' }` | 400 `VALIDATION_INVALID_STATUS` | No write, no event | Junk pipeline state | Local |
| T2 | Status case/space | `' qualified '`, `'QUALIFIED'` | 400 | No write | Accidental coercion | Local |
| T3 | Valid status | `'Qualified'` | 200, `rfq.status` updated, `eventsLogged: 1` | One `deal.status_changed` | Regression of valid flow | Local |
| T4 | Qualification beyond window | 150 newer status events + 1 old `deal.qualified` | 200, badge present for that RFQ | 1–2 chunk queries, no full scan | Badge disappearing | Local (+T17 staging) |
| T5 | Same-timestamp events | Two events, identical `created_at` | Both returned and both rendered | `gte` filter returns both | Skipped event at tie | Local |
| T6 | Duplicate poll response | Same page fetched twice | No duplicate rows | No extra write | Duplicate/de-dup regression | Local |
| T7 | Malformed references | `?rfq=` values: `a,b`, `a.b`, `(a)`, `a b`, `'`, `\`, 33+ chars | 400 `VALIDATION_INVALID_RFQ_REFERENCE` | **No outbound request** | PostgREST filter injection | Local |
| T8 | Valid reference | `?rfq=RFQ-2026-9041` | 200, only that deal's events | Filtered read | Over-broad read | Local |
| T9 | Unmount cancellation | Unmount mid-fetch | No state update, no error banner | None | Post-unmount leak | Local |
| T10 | Anon RLS denial | `select`/`insert` with anon key | `42501` permission denied | RLS denies | Public audit log | Staging |
| T11 | Service-role access | insert + list as service role | 200/201, row returned | Row persisted | Broken legitimate access | Staging |
| T12 | Delete retains audit | Delete RFQ with events | 200; events still listed | No cascade | Lost audit trail | Local + staging |
| T13 | Negative value | `-1` | 400 `VALIDATION_INVALID_VALUE` | No write | Negative pipeline value | Local |
| T14 | Non-finite value | `1e999` (parses to Infinity), `"12000"`, `null` | 400 | No write | NaN/Infinity persistence | Local |
| T15 | Excessive value | `1000001` | 400 | No write | Overflow / absurd value | Local |
| T16 | Oversized note/partner | 2,001-char note; 121-char partner | 400 | No write | Unbounded storage | Local |
| T17 | Chunked qualification query | 60 RFQs, qualifications scattered | All badges returned | `ceil(60/25)=3` chunk queries | N+1 and truncation | Staging |
| T18 | Malformed write reference | `appendDealEvent({ rfqReference: 'a,b' })` | Throws `EVENT_INVALID` | No insert | Junk reference in log | Local |
| T19 | Migration re-run | Apply twice | Second run succeeds | No duplicate objects | Non-idempotent migration | Staging |
| T20 | `reference_id` type | Inspect column, insert `RFQ-2026-9041` | Insert succeeds | Text-compatible column | Silent production insert failure | Staging |

---

## 11. Staging verification procedure

**Never use production credentials. Never print secrets. Never run SQL from this contract.**

1. Owner (or delegate) creates/uses a **dedicated staging** Supabase project and Vercel Preview.
2. Confirm `public.rfqs.reference_id` type and sample values (read-only inspection, §T20).
3. Apply `202611110001_deal_events.sql` (including §7 additions) through the project's normal
   migration path; apply **twice** to prove idempotency (T19).
4. With the **anon** key, attempt `select` and `insert` on `deal_events` → expect `42501` (T10).
5. With the **service-role** key (server-side only, never in the browser), insert and list one
   event (T11); confirm `metadata`, `created_at`, constraints.
6. Run the manual acceptance script from `docs/SAMPLINGHUB_DEALS_VERTICAL_SLICE.md`: submit an
   RFQ → two events within 5 s; status/note/partner/value changes; re-run agent; delete → event
   survives; feed pauses when hidden.
7. Run T5/T6/T17 against the Preview with a seeded 60-RFQ, 150-event dataset.
8. Record evidence: migration output, role-denial responses, row counts before/after, network
   panel showing the feed cursor and query counts, and the Preview build SHA.

**Evidence required for staging approval:** all of T10, T11, T12, T17, T19, T20 passing, plus
the six manual acceptance steps, plus a written statement that no production system was
contacted.

---

## 12. Estimated implementation hours

| Work | Hours |
| :-- | --: |
| A — PATCH validation (handler + helpers + tests) | 2.0 |
| B — `listLatestQualifications` (Supabase chunking + local + handler + tests) | 3.0 |
| C — Feed cursor, `gte`, AbortController, dedupe guard, tests | 1.5 |
| D — Reference pattern, write-path guard, endpoint 400, tests | 1.0 |
| E — Migration SQL hardening | 1.0 |
| Test matrix T1–T9, T13–T16, T18 | 2.5 |
| **P0 total** | **11.0** |
| Staging run + evidence (T10–T12, T17, T19, T20 + manual) | 2.5 |
| Erasure Option A (if approved) + tests + runbook | 5.0 |
| **Total to production-ready** | **≈ 18.5** |

---

## 13. Antigravity implementation sequence

1. Read this contract and confirm baseline (§2). Stop if any SHA differs.
2. Implement **D** first (smallest, isolates the reference rule), then **A**; run `tsc` and the
   handler suite after each.
3. Implement **B**, adding the `type` filter and `listLatestQualifications`; extend the handler
   test with the 150-event case before wiring the UI.
4. Implement **C** in the feed and flip the server comparison to `gte`; add T5/T6/T9.
5. Update the migration per §7 (no execution).
6. Add the new tests; run `node scripts/test_deals_slice.js`,
   `node --experimental-loader ./scripts/_ts_loader.mjs scripts/test_deals_handlers.js`,
   `npx tsc --noEmit`, `npm test`, `npm run build`.
7. Update `docs/SAMPLINGHUB_DEALS_VERTICAL_SLICE.md` only where behaviour changed (`gte` cursor,
   400s, chunked lookup, redaction status) — no other docs.
8. Hand back with a diffstat, the five command outputs, and a statement of what was **not**
   changed. Do not commit unless the owner authorises it.

---

## 14. Freebuff independent verification criteria

Freebuff will accept the remediation only if, on the same branch:

1. `git diff` touches only the files named in §3–§7 plus tests and the one behaviour doc.
2. All five gates pass, with exit codes captured: slice 24/24 or more, handlers 28/28 or more,
   `tsc` 0, `npm test` 0, build 0.
3. T1–T9, T13–T16, T18 pass locally; T4 proves the badge survives > 100 newer unrelated events.
4. T7 proves **no outbound PostgREST request** is made for malformed references (fetch spy).
5. The migration diff contains no `drop table`, no `delete`, no `truncate`, no `cascade`, and no
   production identifiers.
6. No secret, key, or `.env` value appears in the diff; no lockfile change unless justified.
7. The stash (`e9b2e49…`), backup branch and bundle are untouched; the PostHog branch remains at
   `50cadf0…` and is not an ancestor.
8. No commit, push, merge or deploy is performed by the implementer without explicit owner
   approval.

---

## 15. Final verdict

**B — OWNER DECISIONS REQUIRED.**

The contract is complete and implementable. Implementation is blocked on four owner decisions
(§9): erasure approach (D1), value cap (D2), legacy reference format (D3), and retention period
(D4). No source file was modified in producing this contract; the only new file is this document.
