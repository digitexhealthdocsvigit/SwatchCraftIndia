# SamplingHub — Department Operating System Build Plan

**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Date:** 11 November 2026
**Scope:** Turn the current single-admin export CRM into a department-based operating system with agents, a shared event log and a live activity feed.
**Reference:** the department map (Sales, Deals, Marketing, Customer, Operations, Back Office, Intelligence, Knowledge Base).

---

## 1. Where we actually are

Grounded in the repository as it stands today, not in the marketing mock.

**Already real**

- Public B2B site (React 19 + Vite, 20 prerendered routes) with RFQ intake.
- Supabase PostgREST adapters for RFQ insert, list, **update and delete**; fail-closed in production.
- HttpOnly cookie admin auth with HMAC sessions, origin checks, CSP/HSTS headers on the hardened branch.
- **Deals slice (delivered):** `api/_lib/dealAgent.ts` (deterministic `rules-v1` qualification), `api/_lib/events.ts` (append-only `deal_events`), `api/admin/events.ts` (feed), `api/admin/qualify.ts` (agent run), `components/DealsActivityFeed.tsx` (5-second polling feed), tier badges in the admin deals table.
- Admin shell with nine tabs: RFQs, CRM, Pro-Forma Calc, Partners, QC, Outreach, Analytics, Launch, Settings.
- Test harness: `npm test` (23 + 24 + 28 assertions) and `npm run typecheck`; resolver for `.js`→`.ts` specifiers.

**Not real yet**

- Production runs `843dfb7` (7 Nov) — none of the hardening or the Deals slice is deployed.
- Attachment download and large-file upload are still P0 defects.
- No job queue, no agent runtime, no RBAC, no audit log of admin actions, no realtime transport.
- Integrations: Resend email only. No Gmail, Calendar, Slack, Stripe, QuickBooks, WhatsApp Business.
- Departments Customer, Operations, Back Office, Intelligence and Knowledge Base do not exist in code.
- Single shared admin credential; no users, roles or teams.

**Conclusion:** roughly 15–20 % of the image's functional surface and under 5 % of its agentic substance. The Deals slice is the pattern to replicate — it is the first department that is genuinely event-sourced rather than a mock card.

---

## 2. Target architecture

Everything in the department map is a view over three primitives plus a domain model. Build the primitives once; each department then becomes mostly configuration and UI.

```
                    ┌──────────────────────────────────────────┐
   Departments  →   │  Sales  Deals  Marketing  Customer  Ops  │
                    │  Back Office  Intelligence  Knowledge    │
                    └──────────────────┬───────────────────────┘
                                       │ reads/writes via
                    ┌──────────────────▼───────────────────────┐
   Primitives   →   │  1. os_events   append-only event log    │
                    │  2. os_jobs     queue + agent runtime    │
                    │  3. RBAC + audit_log                     │
                    └──────────────────┬───────────────────────┘
                                       │
                    ┌──────────────────▼───────────────────────┐
   Domain model →   │ companies · contacts · deals · quotes   │
                    │ projects · tasks · tickets · calls       │
                    │ invoices · content · kb_documents        │
                    └──────────────────┬───────────────────────┘
                                       │
                    ┌──────────────────▼───────────────────────┐
   Integrations →   │ Gmail · Calendar · Slack · WhatsApp ·    │
                    │ Stripe · QuickBooks                      │
                    └──────────────────────────────────────────┘
```

**Non-negotiable rules**

1. Agents are server-side, deterministic where possible, and always write an `os_events` record.
2. Agents never send customer-facing messages without human approval in this phase.
3. Every admin mutation writes an audit event; the audit trail never cascades away with its entity.
4. Nothing ships without typecheck, tests and a staging-database preview run.

---

## 3. Decision gates (resolve before Phase 1)

| Gate | Decision | Why it blocks | Default recommendation |
| :--- | :--- | :--- | :--- |
| **D1** | Internal OS for Digitex, or a product to sell? | Determines multi-tenancy, onboarding, billing, data isolation — months of difference | **Internal** (single tenant) until departments 1–5 are live |
| **D2** | Supabase or Redis as the storage target | Two divergent lineages exist; mixing them is the top architectural risk | **Supabase** (already the Deals/CRM path) |
| **D3** | AI provider and monthly budget for agents | Rules-based agents cannot summarise or draft; model calls need a key and a cap | Keep `rules-v1` for scoring; add a model only for drafting/summarising, behind approval |
| **D4** | Realtime transport | Polling is fine for one department, weak for nine | Stay on polling through Phase 2; move to Supabase Realtime in Phase 3 |
| **D5** | Integration priority order | OAuth verification and vendor review take calendar time | Gmail + Calendar first, then Slack, then Stripe/QuickBooks |

Owner-side work (Supabase project, bucket, RLS, Resend domain, Vercel env, credential rotation) is **not** included in the hour estimates and runs in parallel.

---

## 4. Phase overview

| Phase | Name | Departments unlocked | Engineering hours | Calendar (1 dev) |
| :--- | :--- | :--- | :--- | :--- |
| **0** | Foundation & safe release | — (unblocks all) | 52–74 | 2–3 weeks |
| **1** | Core OS substrate | — (unblocks all) | 96–128 | 3–4 weeks |
| **2** | Deals completion + Gmail/Calendar | Deals | 88–118 | 3–4 weeks |
| **3** | Customer | Customer | 96–128 | 3–4 weeks |
| **4** | Operations | Operations, QC | 104–140 | 4–5 weeks |
| **5** | Back office + commerce | Back Office | 96–132 | 4–5 weeks |
| **6** | Marketing | Marketing | 80–108 | 3–4 weeks |
| **7** | Intelligence + Knowledge Base | Intelligence, Knowledge | 120–160 | 4–5 weeks |
| **8** | Hardening & productization (optional) | all | 72–104 | 3–4 weeks |
| | **Total** | | **804–1,092** | **≈6–8 months** |

Estimates assume one senior full-stack engineer already familiar with the codebase, at ~30 productive hours per week, and exclude owner setup, vendor review, design, and external QA. Treat them as ±30 %. With two engineers working frontend/backend in parallel the calendar compresses to roughly **4–5 months**, limited by the sequential dependency on Phase 1.

---

## 5. Phases in detail

### Phase 0 — Foundation & safe release (52–74 h)

**Why first:** every later phase writes through the same persistence and auth paths. Building departments on the current production build would add features on top of lost data.

**Scope**

- P0-1 Supabase update/delete adapters — **done in the Deals slice**; remaining: validate against a real staging project.
- P0-2 attachment download: resolve `rfq_attachments` by UUID, verify admin scope, stream or short-lived signed URL, escape filenames, `no-store`.
- P0-3 large uploads: server-issued signed upload URLs, direct browser→Storage uploads, server-chosen object keys, magic-byte verification, quotas, orphan cleanup.
- P1-1 password hashing → scrypt/Argon2id with versioned format; rotate `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET`; scrub the historical password literal from current docs.
- P1-2 auth hardening: POST-only logout, shared-store rate limiting, login/session audit log, `__Host-` cookie, revocation table.
- P1-3/P1-4 reproducible gates: typecheck + tests in CI, bundle budget, secret scan.

**Deliverables:** working attachments end to end; ≥20 MB uploads accepted and 26 MB rejected server-side; `npm run typecheck && npm test` green in CI; hardened branch merged and deployed to preview.

**Exit criteria:** staging Supabase proves insert/update/delete/attachment persistence across cold starts; two-instance test passes; production promoted only after a written go/no-go.

**Dependencies:** D2 (storage target), owner Supabase + Resend provisioning.

---

### Phase 1 — Core OS substrate (96–128 h)

**Why:** this is the engine behind every department card. Nothing after this phase should invent its own event, job or permission model.

**Scope**

1. **Event bus.** Generalise `deal_events` → `os_events` (`id`, `tenant_id`, `entity_type`, `entity_id`, `type`, `actor`, `summary`, `metadata`, `created_at`). Keep a compatibility view or dual-write during migration. Add a typed registry of event names per department and a strict validator (reject unknown types).
2. **Job queue + agent runtime.** `os_jobs` (`id`, `type`, `payload`, `status`, `attempts`, `run_after`, `locked_at`, `result`, `error`) with a claim/lease model safe for serverless, retries with backoff, dead-letter status. `agent_runs` records every agent invocation: inputs hash, output, model/version, duration, tokens/cost.
3. **Human-in-the-loop approvals.** `os_approvals` (`id`, `job_id`, `proposed_action`, `status`, `decided_by`, `decided_at`). Any outbound message or irreversible action requires an approval row before execution.
4. **RBAC + audit.** `users`, `roles`, `user_roles`, `admin_sessions`; permission checks in a shared server helper (`requirePermission(req, 'deals:write')`). `audit_log` for every mutation, independent of the entity it describes.
5. **Realtime.** Move the feed from 5-second polling to a `GET /api/events/stream` SSE endpoint or Supabase Realtime channel, keeping polling as fallback.
6. **Observability.** Structured request logs, error tracking, and a `System Health` admin tab fed by real rows (replaces the Prompt 22 `automation_logs` plan with a working implementation).

**Data model added:** `os_events`, `os_jobs`, `agent_runs`, `os_approvals`, `users`, `roles`, `user_roles`, `admin_sessions`, `audit_log`, `notification_logs` (exists).

**Exit criteria:** a scheduled job runs, retries on failure, dead-letters after N attempts, and appears in the feed; two admins with different roles see different tabs; revoking a session takes effect immediately; every mutation produces an audit row.

**Dependencies:** Phase 0 (auth + persistence), D3 (agent runtime shape), D4 (transport).

---

### Phase 2 — Deals completion + Gmail/Calendar (88–118 h)

**Departments:** Deals (from the map).

**Already delivered:** qualification agent, event log, live feed, tier badges, persistent PATCH/DELETE with events.

**Remaining scope**

- Promote `rfqs` → `deals` with `companies`/`contacts` FKs; migrate existing rows idempotently.
- Deal stage machine with allowed transitions and per-stage required fields (server-enforced).
- Quote documents: pro-forma PDF generation from the existing calculator, stored in Storage, versioned, attached to the deal; approval before sending.
- Tasks and follow-ups: `tasks` (`deal_id`, `owner`, `due_at`, `status`), auto-created from the agent's recommended action.
- Pipeline metrics: weighted value by stage, age in stage, SLA breaches — computed from events, not hand-maintained counters.
- Gmail + Calendar: OAuth connection, encrypted token store, send approved quotes/emails, create follow-up events, ingest replies into the deal timeline.

**Exit criteria:** an inbound RFQ produces an event, a qualification, a task, a draft quote, and (after approval) a sent email visible on the deal timeline; stage changes are blocked when required fields are missing; reply ingestion links the message to the right deal.

**Dependencies:** Phase 1 (queue, approvals, RBAC), D5 (integration order).

---

### Phase 3 — Customer (96–128 h)

**Department:** Customer.

**Scope**

- `companies` and `contacts` as first-class entities, deduplicated by domain/email; merge tooling.
- Inbox: unified conversation view (Gmail, WhatsApp Business, web form) mapped to company/contact/deal.
- Tickets: `tickets` (`subject`, `priority`, `status`, `assignee`, `company_id`), SLA timers from event timestamps, escalation jobs.
- CSAT: post-resolution survey, `csat_responses`, rollup on the Customer card.
- Agent: triage agent that classifies inbound messages, proposes a ticket, links it to a deal, and drafts a reply for approval.
- Move the feed to Supabase Realtime here (D4).

**Exit criteria:** an email reply creates or updates a ticket; SLA breach raises an event and notifies Slack; CSAT score appears on the Customer card; agent classification accuracy is measurable against human overrides.

**Dependencies:** Phase 2 (contacts/companies, Gmail), Phase 1 (queue, approvals).

---

### Phase 4 — Operations (104–140 h)

**Departments:** Operations, Quality.

**Scope**

- `projects` and `tasks` linked to won deals; stage machine mirroring the existing 5-stage coordination copy (inquiry → prototype → partner coordination → QC → dispatch).
- Partner registry: replace the empty `OEM_PARTNERS` array with real rows (`partners`, `partner_capabilities`, `partner_rates`), plus assignment history from events.
- Crew/capacity: `crew_members`, `allocations` — who is working on which project, week by week.
- QC and dispatch: `qc_checks` against the documented three-stage protocol, photo evidence in Storage, dispatch records with AWB/tracking.
- Agents: partner-selection suggestion (rate, capability, capacity, lead time) and a QC checklist agent that flags missing evidence before dispatch. Both advisory; human confirms.

**Exit criteria:** a won deal becomes a project with tasks and an assigned partner; QC cannot be marked complete without required evidence; capacity view shows current allocations without double-booking.

**Dependencies:** Phase 2 (deals), Phase 1 (queue).

---

### Phase 5 — Back office + commerce (96–132 h)

**Department:** Back Office.

**Scope**

- `invoices`, `invoice_lines`, `payments`; quote → invoice conversion; numbering and status machine; PDF from Storage.
- `expenses` and simple cost attribution per project for margin reporting.
- Revenue view computed from invoices/payments plus deal pipeline — no hardcoded figures.
- Payroll-lite: `staff`, `compensation_terms`, `payroll_runs` as a records-and-reminders system only (no tax filing engine).
- Stripe: payment links and reconciliation webhooks. QuickBooks: invoice/expense sync once accounting is confirmed.
- Agent: dunning agent that flags overdue invoices and drafts reminders for approval.

**Exit criteria:** a won deal produces an invoice, a payment webhook reconciles it, the Back Office card shows real revenue and receivables, and margin per project is derivable.

**Dependencies:** Phase 4 (projects for cost attribution), D5.

---

### Phase 6 — Marketing (80–108 h)

**Department:** Marketing.

**Scope**

- `content_items` (blog, social, email) with a real draft → review → scheduled → published workflow replacing the static Launch Center tabs.
- Publishing to the existing blog plus social channels; `campaigns` with UTM tagging.
- Attribution: link campaign touches to deals/contacts so pipeline can be traced to a source.
- Agent: brief-to-draft agent for blog/social copy, grounded in `kb_documents`, always human-approved before publish; brand-voice guardrails.
- SEO regression gate in CI (the existing 121-assertion SEO suite becomes a required check).

**Exit criteria:** a content item moves through the workflow to published with a real URL; a campaign shows attributed pipeline; the SEO suite runs in CI on every PR.

**Dependencies:** Phase 1, Phase 7 (knowledge grounding) for drafts — can ship without the agent first.

---

### Phase 7 — Intelligence + Knowledge Base (120–160 h)

**Departments:** Intelligence, Knowledge Base.

**Scope**

- Call capture: `calls` with recording reference, participants, linked deal; transcription job in the queue.
- `transcripts` and `insights` (objections, competitors, pricing signals, next steps) extracted with a model behind approval; every insight links back to the source timestamp.
- KPI rollups: a nightly job materialising per-department metrics so cards read pre-computed numbers rather than scanning tables.
- Knowledge Base: `kb_documents` (SOPs, pricing rules, partner specs, brand voice) with ingestion, chunking and embeddings; retrieval used by agents with **permission-scoped** access.
- Move the existing `docs/*.md` playbooks into the KB with a sync step so agents and humans read the same source.

**Exit criteria:** a recorded call yields a transcript and linked insights within minutes; every agent answer cites KB documents it used; nightly rollups populate all department cards.

**Dependencies:** Phase 1 (jobs, approvals), D3 (model budget).

---

### Phase 8 — Hardening & productization (optional, 72–104 h)

Only if D1 moves to "product".

**Scope:** tenant isolation and `tenant_id` on every table; onboarding and invitations; plan/limits enforcement; per-tenant billing (Stripe subscriptions); SOC-style access review; data export and deletion; load and abuse testing; accessibility audit across all department views; documentation and runbooks.

**Exit criteria:** two tenants cannot see each other's rows under any query path; a new tenant can self-onboard; billing and limits are enforced server-side.

---

## 6. Milestones

| Milestone | After | Demo script | Evidence required |
| :--- | :--- | :--- | :--- |
| **M0 Safe release** | Phase 0 | Upload a 20 MB video on a preview, then download it as admin; change a deal on instance A and read it on instance B | CI green, staging persistence proof, go/no-go note |
| **M1 Engine** | Phase 1 | Trigger a job that fails twice then succeeds; approve a queued action; revoke a session | Job/retry/dead-letter trace, audit rows, RBAC matrix |
| **M2 Deals live** | Phase 2 | RFQ → event → qualification → task → approved quote email → reply on the timeline | End-to-end recording, Gmail/Calendar scopes reviewed |
| **M3 Customer live** | Phase 3 | Inbound email becomes a ticket with SLA; CSAT recorded | Ticket/SLA/CSAT screenshots, agent override rate |
| **M4 Ops live** | Phase 4 | Won deal → project → partner assigned → QC evidence → dispatch | Capacity view, QC gate rejection test |
| **M5 Money live** | Phase 5 | Invoice issued, payment reconciled, receivables and margin shown | Stripe webhook log, reconciliation report |
| **M6 Marketing live** | Phase 6 | Draft → approve → publish, with attributed pipeline | Published URL, attribution query result |
| **M7 Intelligence live** | Phase 7 | Call transcribed, insights extracted, KB-grounded draft cited | Transcript/insight output, KB citation check |

### 6.1 Milestone effort and dependencies

Incremental hours are the phase work required to reach that milestone; cumulative hours assume the phases run in order. Calendar weeks assume ~30 productive hours per week for one senior engineer.

| Milestone | Phase(s) | Incremental hours | Cumulative hours | Depends on | Calendar week |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **M0 Safe release** | 0 | 52–74 | 52–74 | Owner Supabase/Resend, D2 | 3 |
| **M1 Engine** | 1 | 96–128 | 148–202 | M0, D3, D4 | 7 |
| **M2 Deals live** | 2 | 88–118 | 236–320 | M1, D5 (Gmail/Calendar) | 11 |
| **M3 Customer live** | 3 | 96–128 | 332–448 | M2, Gmail scopes | 15 |
| **M4 Operations live** | 4 | 104–140 | 436–588 | M2 (deals), M1 (queue) | 20 |
| **M5 Money live** | 5 | 96–132 | 532–720 | M4 (projects), D5 (Stripe/QuickBooks) | 24 |
| **M6 Marketing live** | 6 | 80–108 | 612–828 | M1, knowledge base for drafts (optional) | 28 |
| **M7 Intelligence live** | 7 | 120–160 | 732–988 | M1, D3 (model budget) | 33 |
| **M8 Productization** | 8 (optional) | 72–104 | 804–1,092 | M7, D1 = product | 37 |

```mermaid
gantt
    title Department OS — milestone timeline (one senior engineer)
    dateFormat  YYYY-MM-DD
    axisFormat  %b %d
    section Foundation
    M0 Safe release          :m0, 2026-11-17, 3w
    section Substrate
    M1 Engine                :m1, after m0, 4w
    section Departments
    M2 Deals live            :m2, after m1, 4w
    M3 Customer live         :m3, after m2, 4w
    M4 Operations live       :m4, after m3, 5w
    M5 Money live            :m5, after m4, 5w
    M6 Marketing live        :m6, after m5, 4w
    M7 Intelligence live     :m7, after m6, 5w
    section Optional
    M8 Productization        :m8, after m7, 4w
```

With a second engineer, M3 (Customer), M6 (Marketing) and M7 (Intelligence) can overlap M4–M5 once M1 is signed off, compressing the calendar to roughly 20–24 weeks without changing total hours.

---

## 7. Sequencing and staffing

**Critical path:** Phase 0 → Phase 1 → Phase 2 → Phase 4 (Ops) → Phase 5 (Money). Customer, Marketing, Intelligence and Knowledge Base can be built by a second engineer once Phase 1 lands, because they depend on the substrate rather than on each other.

**Two-engineer split (recommended after M1)**

- Engineer A (backend/platform): queue, agents, integrations, migrations, RBAC.
- Engineer B (frontend/product): department views, feed, approvals UI, metrics, accessibility.
- Shared: schema review, acceptance tests, release.

**Do not parallelise before M1.** Two people inventing two event models is the most likely way this project fails.

---

## 8. First six weeks, concretely

| Week | Focus | Output |
| :--- | :--- | :--- |
| 1 | Phase 0 P0s | Attachment download fixed; signed-upload design agreed; migration applied to staging |
| 2 | Phase 0 P0s + P1 auth | Large uploads working on preview; scrypt + session revocation; credentials rotated |
| 3 | Phase 0 gates + release | CI (typecheck, tests, bundle budget, secret scan); hardened build deployed to preview; go/no-go |
| 4 | Phase 1 events + jobs | `os_events` migration; queue with retries and dead-letter; agent run records |
| 5 | Phase 1 RBAC + approvals | Users/roles, permission helper, approval queue, audit log, System Health tab |
| 6 | Phase 1 realtime + M1 | SSE/Realtime feed with polling fallback; M1 demo and sign-off |

---

## 9. Risks

| Risk | Impact | Mitigation |
| :--- | :--- | :--- |
| Scope creep across nine departments | Nothing ships | Vertical slices only; a department is "done" at its exit criteria, not at a pretty card |
| Agent autonomy causes a bad customer interaction | Reputational | Approval gate on all outbound actions until override rates are measured and low |
| Model cost overrun | Budget | Per-user and per-day caps, cheap models for classification, cache KB retrievals, track cost in `agent_runs` |
| Integration OAuth/vendor review delays | Schedule | Start Gmail/Calendar in Phase 2; treat Stripe/QuickBooks as their own milestone |
| Data migration corrupts existing RFQs | Data loss | Idempotent migrations, staging first, row-count and checksum verification, no destructive column drops |
| Security regression as surface grows | Breach | RBAC helper on every endpoint, audit log, per-endpoint tests, CI gates |
| Vercel function limits (body size, duration) | Broken features | Direct-to-storage uploads, queue-based jobs instead of long handlers, streaming only where supported |
| Single-admin model outgrown | Lockout/audit gaps | Phase 1 RBAC before any second operator is added |
| Documentation drift | Wrong decisions | Each phase updates its own doc; audit reports treated as historical, not authoritative |

---

## 10. Non-goals (deliberately excluded)

- Copying the dashboard artwork as a static mockup. The image is a promo reel; the value is the engine, not the skin.
- Autonomous agents that email customers or change money without human approval.
- A full payroll/tax compliance engine — records and reminders only.
- Mobile apps, custom domains per tenant, and marketplace features before D1 is answered.
- Rebuilding the public marketing site; it stays as the acquisition surface.

---

## 11. Cost outline (order of magnitude)

| Item | Monthly | Notes |
| :--- | :--- | :--- |
| Supabase | $25–$100 | Pro tier plus storage/compute as data grows |
| Vercel | $20–$60 | Pro; function and bandwidth limits |
| Resend | $0–$20 | Domain verification required |
| Model/API usage | $20–$200 | Scales with transcripts and drafting; cap it |
| Error tracking + analytics | $0–$50 | Sentry/PostHog free tiers likely suffice early |
| **Total** | **≈$65–$430** | Before any per-tenant productization |

---

## 12. How we will know it is working

| Metric | Target |
| :--- | :--- |
| RFQ → first human response | < 4 h (from > 24 h today) |
| Event coverage | 100 % of admin mutations produce an audit event |
| Agent override rate (qualification) | Measured weekly; investigate if > 20 % |
| Cold-start data loss | Zero (currently guaranteed loss) |
| Test suite | typecheck + tests + bundle budget green on every PR |
| Department cards with real data | 100 % — no hardcoded figures on any card |

---

## 13. Definition of done (per phase)

A phase is complete only when:

1. Typecheck, tests and build pass in CI, with new tests covering the phase's new paths.
2. Schema changes are migrations, applied to staging first, idempotent, and reviewed.
3. Every mutation writes an `os_events` row and an `audit_log` row.
4. Endpoints enforce RBAC and origin checks; unauthenticated and cross-origin requests are covered by tests.
5. The milestone demo has been run on a Vercel preview against staging data and signed off in writing.
6. Documentation for the phase is updated, including known limits.

---

## Appendix A — Department → phase map

| Image department | Phase | Status today |
| :--- | :--- | :--- |
| Deals | 2 | Slice delivered (agent, events, feed); quotes/tasks/integrations pending |
| Sales | 2–3 | RFQ intake only; no pipeline or sequences |
| Customer | 3 | Not started |
| Operations | 4 | Marketing copy + empty partner registry only |
| Back Office | 5 | Derived analytics tab only |
| Marketing | 6 | Static blog + Launch Center tabs |
| Intelligence | 7 | Not started |
| Knowledge Base | 7 | `docs/*.md` in git, not in-app |
| Integrations (all) | 2, 3, 5 | Resend only |

## Appendix B — Estimated effort by phase

```
Phase 0  ████████                     52–74 h
Phase 1  ██████████████               96–128 h
Phase 2  █████████████                88–118 h
Phase 3  ██████████████               96–128 h
Phase 4  ████████████████            104–140 h
Phase 5  ███████████████             96–132 h
Phase 6  ████████████                 80–108 h
Phase 7  ██████████████████          120–160 h
Phase 8  ███████████                  72–104 h
         ─────────────────────────────────────
         Total                        804–1,092 h
```

Roughly **6–8 months for one senior engineer**, or **4–5 months with two** once the substrate exists. Phase 0 and Phase 1 are the gate: everything after them is repetition of a proven pattern.
