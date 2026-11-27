# SamplingHub — Deals Vertical Slice

**Status:** implemented, pending staging verification against Supabase
**Date:** 11 November 2026

The Deals slice proves the operating-system pattern end to end on one department:
an inquiry arrives, an event is written, an agent qualifies the deal, an admin acts,
and the whole chain is visible in a live activity feed.

```
Buyer submits RFQ
   └─ persistRFQ()                       (Supabase in production, fail-closed)
   └─ appendDealEvent('deal.created')     actor: system:intake
   └─ qualifyDeal()                       deterministic rules engine
   └─ appendDealEvent('deal.qualified')   actor: agent:rules-v1
   └─ sendRfqNotification()               (unchanged, decoupled)

Admin opens Deals
   └─ GET /api/admin/rfqs                 RFQs + latest qualification per deal
   └─ GET /api/admin/events               feed, polled every 5s while visible
   └─ POST /api/admin/qualify             re-run agent → new event
   └─ PATCH /api/admin/rfqs               status / note / partner / value → events
   └─ DELETE /api/admin/rfqs              delete → deal.deleted event (audit survives)
```

## Files

| File | Purpose |
| :--- | :--- |
| `api/_lib/dealAgent.ts` | Deterministic qualification agent (`rules-v1`), pure and testable |
| `api/_lib/events.ts` | Append-only deal event log: Supabase adapter + local dev store |
| `api/admin/events.ts` | Authenticated feed endpoint (`GET`, `no-store`) |
| `api/admin/qualify.ts` | Runs the agent for one deal and records the event |
| `api/admin/rfqs.ts` | Deals list, persistent PATCH/DELETE, event emission, qualification mapping |
| `api/rfq/submit.ts` | Records intake and auto-qualification events after persistence |
| `components/DealsActivityFeed.tsx` | Polling live feed with pause-when-hidden |
| `components/AdminDashboard.tsx` | Deals tab: tier badges, agent panel, feed |
| `supabase/migrations/202611110001_deal_events.sql` | `deal_events` table, indexes, RLS |
| `scripts/test_deals_slice.js` | Runnable tests for agent + event log |

## Event log

Append-only. Events are never updated or deleted by the application, and `deal_events`
deliberately has **no foreign key** to `rfqs` so the audit trail survives deal deletion.

| Type | Actor | Written when |
| :--- | :--- | :--- |
| `deal.created` | `system:intake` | RFQ persisted |
| `deal.qualified` | `agent:rules-v1` or `admin:<email>` | Agent run (automatic or manual) |
| `deal.status_changed` | `admin:<email>` | Pipeline stage change |
| `deal.note_added` | `admin:<email>` | Internal note appended |
| `deal.partner_assigned` | `admin:<email>` | OEM partner set |
| `deal.value_updated` | `admin:<email>` | Estimated value changed |
| `deal.deleted` | `admin:<email>` | Deal removed from the pipeline |

Storage: Supabase `public.deal_events` when `SUPABASE_URL` + `SUPABASE_SERVICE_ROLE_KEY`
are set; otherwise `os.tmpdir()/samplinghub_deal_events.json`. In production without
Supabase, event writes **fail closed** (`EVENT_STORAGE_UNCONFIGURED`) rather than
pretending an audit trail exists. During RFQ intake the event write is best-effort and
logged, because the lead is already durably persisted.

## Qualification agent (`rules-v1`)

Server-side and deterministic — no LLM, so scores are reproducible and buyer-supplied
text cannot influence them. Maximum 100 points:

| Signal | Points |
| :--- | :--- |
| Quantity ≥500 / ≥250 / ≥100 / ≥50 / >0 | 20 / 16 / 12 / 8 / 4 |
| Named export market | 15 (4 if unspecified) |
| Direct phone/WhatsApp | 8 |
| Named trading company | 7 |
| Specification ≥120 / ≥40 / >0 chars | 20 / 12 / 6 |
| Uploaded references | 10 (+5 for video) |
| Requested format within the 7 core OEM formats | 10 |
| Corporate (non-free-mail) domain | 10 |

Tiers: **A** ≥70, **B** ≥45, **C** <45. Each award carries a human-readable reason, and
each tier returns a recommended next action. The full result is stored in the event
metadata, so the score at any point in time is recoverable from the log.

## API contracts

```
GET  /api/admin/events?limit=30&since=<ISO>&rfq=<REF>
     200 { success, count, events: [{ id, rfqReference, type, actor, summary, metadata, createdAt }] }
     400 invalid since | 401 unauthenticated | 503 EVENT_LOG_UNAVAILABLE

POST /api/admin/qualify            { id }
     200 { success, qualification: { score, tier, reasons, recommendedAction, model, qualifiedAt }, event }
     400 missing id | 401 | 403 untrusted origin | 404 unknown RFQ | 503 storage/event failure

PATCH /api/admin/rfqs              { id, status?, internalNote?, estimatedValueUsd?, partnerAssigned? }
     200 { success, rfq, eventsLogged } | 404 | 503 STORAGE_UNAVAILABLE
```

## Migration

Apply `supabase/migrations/202611110001_deal_events.sql` to the **staging** project
first. It is idempotent (`create table if not exists`, `drop policy if exists`) and
enables RLS with a service-role-only policy, so the feed is never publicly readable.

## Verification

```
npm run typecheck
npm test          # server security + deals slice
npm run build
```

Manual acceptance on a preview deployment with staging Supabase:

1. Submit an RFQ → two events appear in the feed within 5 seconds, with a tier badge in the table.
2. Change status, add a note, assign a partner, change the value → each emits its event.
3. Re-run the agent from the deal panel → a new `deal.qualified` event; the badge updates.
4. Delete the deal → `deal.deleted` remains in the feed after the row is gone.
5. Confirm the feed pauses when the tab is hidden and resumes on focus.

## Known limits (deliberate scope)

- The feed is polling, not websocket/SSE; 5 seconds is the freshness bound.
- Qualification is rules-based; no model calls or external AI keys are involved.
- `estimatedValueUsd` is stored as sent; numeric bounds are not yet enforced.
- Attachment download and large-file upload remain P0 items from the Prompt 31 audit and
  are untouched by this slice.
