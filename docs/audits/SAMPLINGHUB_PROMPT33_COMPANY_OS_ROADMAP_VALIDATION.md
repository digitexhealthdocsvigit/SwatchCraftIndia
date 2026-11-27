# SamplingHub — Company OS Master Roadmap Validation, Gantt Review & Production Reconciliation (Prompt 33)

**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Production:** `https://www.samplinghub.world/`
**Primary document validated:** `docs/SAMPLINGHUB_DEPARTMENT_OS_BUILD_PLAN.md`
**Previous production audit:** `docs/audits/SAMPLINGHUB_PROMPT31_PRODUCTION_RELEASE_RECONCILIATION.md`
**Audit date:** 11 November 2026
**Audit type:** Read-only roadmap validation (repository evidence only)

> No source file, plan, migration, branch or Git history was modified. No Supabase or Vercel connection was made. No dependency was installed. Only this report was created.

---

## Verdict

**B. ROADMAP APPROVED AFTER SPECIFIED CORRECTIONS.**

The phase decomposition, the three-primitive architecture (event log, job/agent runtime, RBAC), the critical path and the hours are fundamentally sound. The Deals slice is a real, tested pattern worth replicating. Phase 0 is the correct first move and nothing in the plan is architecturally unsafe.

Approval is conditional on twelve corrections. None is a redesign; most are wording, scheduling or missing prerequisite decisions. The two material ones are:

- The plan calls the Deals slice **"delivered"** and P0-1 **"done"**, but that work exists **only as uncommitted working-tree changes**. It is not committed, not on any branch, not in CI and not deployed. A `git clean -fd` would delete the entire slice.
- Phase 1 introduces a **job queue and realtime transport without deciding how jobs run or how a cookie-authenticated admin subscribes to Supabase Realtime**. Both are prerequisites, not implementation details.

Corrections are listed in section 10 with exact references.

---

## 1. Actual repository, branch and commit

| Item | Value |
| :--- | :--- |
| Current branch | `fix/samplinghub-ard-endpoint-correction` |
| HEAD | `814ffdfed9922b2680766adb6a36accdf33c995c` |
| `origin/main` | `843dfb7b4a9504dab2d21e6a84032c5fc8d243e3` (production build) |
| Commits ahead of `origin/main` | 10 |
| Only branch containing HEAD | `fix/samplinghub-ard-endpoint-correction` |
| Working tree (tracked) | 5 modified files, +464 / −36 |
| Working tree (untracked) | 12 paths, including the entire Deals slice and this plan |
| CI workflows | **None** (`no .github/workflows`) |

Ancestry verified with `git merge-base --is-ancestor` (0 = true):

| Relation | Result |
| :--- | :--- |
| `843dfb7` → HEAD | true |
| `e9adecb` → HEAD | true |
| `186241c` → HEAD | true |
| `8caa1c6` → HEAD | **false** |
| `812454f` → HEAD | **false** |

The two security/Redis hardening commits are **not** in HEAD. This is the same divergence identified in Prompt 31 and it is still unresolved.

---

## 2. Latest roadmap version and line count

| Check | Result |
| :--- | :--- |
| Path | `docs/SAMPLINGHUB_DEPARTMENT_OS_BUILD_PLAN.md` |
| Size | 27,981 bytes, **448 lines** |
| Git status | **Untracked** (`??`), never committed |
| Nine phases present | Yes — Phase 0 through Phase 8 |
| Milestones present | Yes — M0–M7 plus M8 |
| Section 6.1 milestone-effort table | Yes |
| Gantt | Yes, Mermaid `gantt` |
| Scope checklist coverage | Broadly complete; three gaps in section 9 |

The document is internally coherent and matches the version described in the Prompt 33 brief. Because it is untracked, it is not versioned, reviewable by another engineer, or protected against loss — correction C1.

---

## 3. Phase and cumulative-hours arithmetic

### 3.1 Phase totals (recomputed independently)

| Phase | Hours | Cumulative low | Cumulative high |
| :--- | :--- | ---: | ---: |
| 0 | 52–74 | 52 | 74 |
| 1 | 96–128 | 148 | 202 |
| 2 | 88–118 | 236 | 320 |
| 3 | 96–128 | 332 | 448 |
| 4 | 104–140 | 436 | 588 |
| 5 | 96–132 | 532 | 720 |
| 6 | 80–108 | 612 | 828 |
| 7 | 120–160 | 732 | 988 |
| 8 (optional) | 72–104 | 804 | 1,092 |

**Phases 0–7: 732–988 h. Phases 0–8: 804–1,092 h.** Both match the roadmap (lines 100, 300, 445) exactly. No arithmetic error.

### 3.2 Calendar-week column (line 288 states ~30 productive h/week)

| Milestone | Cumulative high | ÷30 | Roadmap week | Verdict |
| :--- | ---: | ---: | ---: | :--- |
| M0 | 74 | 2.47 | 3 | correct (round up) |
| M1 | 202 | 6.73 | 7 | correct |
| M2 | 320 | 10.67 | 11 | correct |
| M3 | 448 | 14.93 | 15 | correct |
| M4 | 588 | 19.60 | 20 | correct |
| M5 | 720 | 24.00 | 24 | correct |
| M6 | 828 | 27.60 | 28 | correct |
| M7 | 988 | 32.93 | 33 | correct |
| M8 | 1,092 | 36.40 | 37 | correct |

The milestone table is arithmetically consistent.

---

## 4. Gantt and milestone validation

### 4.1 Gantt durations vs the table

The Mermaid bars are 3 + 4 + 4 + 4 + 5 + 5 + 4 + 5 + 4 = **38 weeks**, against **36.4 weeks** of high-end cumulative engineering.

| Milestone | Table week | Gantt end week | Delta |
| :--- | ---: | ---: | ---: |
| M4 | 20 | 20 | 0 |
| M5 | 24 | **25** | +1 |
| M6 | 28 | **29** | +1 |
| M7 | 33 | **34** | +1 |
| M8 | 37 | **38** | +1 |

Cause: each bar is rounded up to whole weeks (Phase 5 at 132 h needs 4.4 weeks → 5), while the table derives from cumulative hours. Both are conservative, but they contradict each other. **Correction C5:** either use `after` with cumulative week numbers in the table, or state the Gantt is the conservative schedule and update the table to 25/29/34/38.

### 4.2 Phase bars that exceed stated capacity

| Phase | High hours | Bar capacity at 30 h/wk | Shortfall |
| :--- | ---: | ---: | :--- |
| Phase 1 | 128 | 4 weeks = 120 h | 8 h |
| Phase 7 | 160 | 5 weeks = 150 h | 10 h |

Small, but it means the Gantt's 38 weeks is not simply the sum of rounded phases — it is a mixed rounding. **Correction C5** covers this.

### 4.3 Calendar claim

| Claim | Evidence | Verdict |
| :--- | :--- | :--- |
| "≈6–8 months" one engineer (line 100) | 732–988 h ÷ 30 = 24.4–32.9 weeks = 5.6–7.6 months for Phases 0–7; **with Phase 8: 26.8–36.4 weeks = 6.2–8.4 months** | Low end understated; high end exceeds 8 months. Recommend **6–9 months** |
| "4–5 months with two engineers" (line 102) | 804–1,092 h ÷ 60 = 13.4–18.2 weeks of pure capacity; dependencies and coordination push to ~18–24 | Plausible but not derived. Recommend "roughly 5–6 months with two" or label as planning assumption |
| "20–24 weeks with two" (line 322) | Same math | Consistent with 18–24; label assumption, not commitment |

### 4.4 Weekly capacity assumption

30 productive h/week is ~75 % of a 40-hour week. Reasonable for a senior engineer, but the plan does not reserve time for code review, incident response, holidays, or vendor waits. Elapsed calendar will exceed engineering hours; the plan already says estimates are ±30 %, which on a 6–9 month plan is **±2–3 months**. That is the dominant uncertainty, not the arithmetic.

---

## 5. Deals slice implementation evidence

The roadmap describes the slice as the reusable pattern (lines 19, 157, 420). Validation by evidence class:

| Claim | Evidence class | Result |
| :--- | :--- | :--- |
| `dealAgent` exists and scores deterministically | Code exists | **Yes** — `api/_lib/dealAgent.ts:79`, pure function, 100-point rubric |
| Event log exists and is append-only | Code exists | **Yes** — `api/_lib/events.ts:121` append, `:189` list; no update/delete API |
| Feed component exists and polls | Code exists | **Yes** — `components/DealsActivityFeed.tsx:19` (`POLL_INTERVAL_MS = 5000`) |
| Qualification endpoint exists | Code exists | **Yes** — `api/admin/qualify.ts`, auth + origin + 404 + 503 paths |
| RFQ intake auto-qualifies | Code exists | **Yes** — `api/rfq/submit.ts:116–148`, best-effort after persist |
| Admin list exposes latest qualification | Code exists | **Yes** — `api/admin/rfqs.ts:78–106` |
| Unit tests pass | Tests pass | **Yes** — 24/24 |
| Handler integration tests pass | Tests pass | **Yes** — 28/28 (401, 403, 400, qualify, feed, PATCH, note, delete, audit survival) |
| Typecheck passes | Build | **Yes** — `npx tsc --noEmit` exit 0 |
| Database persistence verified | Supabase | **NOT TESTED** — no credentials used (Prompt 33 restriction) |
| End-to-end workflow verified in a browser | E2E | **NOT TESTED** — no browser run |
| Production deployment verified | Production | **NOT VERIFIED** — production still serves `843dfb7` (`assets/index-CPYKmBiu.js`), which contains none of this |

**Critical status fact:** all Deals files are **untracked**. `git ls-files` returns nothing for `api/_lib/dealAgent.ts`, `api/_lib/events.ts`, `api/admin/events.ts`, `api/admin/qualify.ts`, `components/DealsActivityFeed.tsx`, `supabase/migrations/…` and the tests. `git status` shows only modified tracked files plus untracked new ones. Nothing is committed; nothing is in CI.

**Therefore the roadmap wording is inaccurate:** "Deals slice (delivered)" (line 19), "Already delivered" (line 157) and "P0-1 … done in the Deals slice" (line 114) should read **"implemented and tested locally in the working tree; uncommitted; Supabase and production unverified."** — correction C2.

### 5.1 Pattern quality assessment

The pattern is sound and should be reused:

- Deterministic rules agent (no prompt injection, reproducible) with itemised reasons.
- Append-only events, no foreign key to the deal, so history survives deletion.
- Server-side auth and origin checks on the agent endpoint.
- Qualification derived from the latest event, not duplicated state.
- Handler-level tests, not just unit tests.

Two pattern risks to fix before generalising to `os_events`:

1. **Truncated qualification lookup.** `rfqs.ts:81` loads only the latest 100 events and picks the first `deal.qualified` per deal. On a busy instance, a deal's qualification can disappear from the list even though it exists in the log. Use one query per page of deals, or a `latest_qualification` view.
2. **Best-effort event writes.** `rfqs.ts:16–22` swallows event failures and returns `eventsLogged` alongside HTTP 200. That is correct for lead capture but contradicts the roadmap KPI "100 % of admin mutations produce an audit event" (line 395). Either make admin mutations fail when the audit write fails, or soften the KPI to "recorded or explicitly reported".

---

## 6. Supabase persistence verification

### 6.1 Code path

| Operation | Function | Evidence |
| :--- | :--- | :--- |
| GET list | `retrieveAllRFQs()` → `supabaseFetchAllRFQs()` | `api/_lib/store.ts:378`, query at `:262–310` |
| PATCH | `persistRFQUpdate()` → `supabasePatchRFQ()` | `store.ts:421–438`; PATCH at `:313–345`, filter `reference_id=eq…`, `updated_at`, `select=*,rfq_attachments(*)` |
| DELETE | `persistRFQDelete()` → `supabaseDeleteRFQ()` | `store.ts:444–456`; DELETE at `:348–370`, `select=reference_id` |
| Handler wiring | `api/admin/rfqs.ts` | PATCH `:165`, 404 on null `:175`, DELETE `:246`, 404 on false `:256`, 503 on storage error |
| Headers | `Prefer: return=representation` | `store.ts:176–183` |

The previous P0-1 defect is **structurally fixed**: writes no longer go to the local store when Supabase is configured, and a zero-row update returns 404 rather than 200.

### 6.2 Answer to the Prompt 33 question

> Do status, notes, deal value and partner assignment persist in Supabase across separate application instances?

**Code answer: yes, by construction — a PostgREST PATCH by `reference_id` is durable and instance-independent.**
**Verification answer: NOT TESTED.** No staging or production Supabase was contacted, per Prompt 33. Local handler tests prove only the local adapter.

The plan must not treat P0-1 as verified until a two-instance test on staging succeeds. **Correction C3.**

### 6.3 Residual correctness risks (not blockers)

| Risk | Location | Effect |
| :--- | :--- | :--- |
| Read-modify-write note append | `rfqs.ts:154–162` then PATCH | Two concurrent notes can overwrite each other; the event records only `noteLength`, not the text |
| Partner cannot be cleared | `rfqs.ts:170` (`partnerAssigned \|\| existing.partnerAssigned`) | Empty string falls back to the old value |
| No status validation | `rfqs.ts:166` | Arbitrary status strings can be persisted; the schema has no CHECK on status |
| `Number()` without guard | `rfqs.ts:168–169` | `"abc"` becomes `NaN` and is sent to Postgres |
| Event log limit 100 | `rfqs.ts:81` | Older qualification disappears from the list |
| No `tenant_id` yet | migration | Will need a backfill when Phase 1 generalises the log |

---

## 7. Resolution of Prompt 31 discrepancies

| Prompt 31 item | Current state | Evidence |
| :--- | :--- | :--- |
| **P0-1** CRM update/delete persistence | **Fixed in working tree, uncommitted, unverified** | `store.ts:313–456`, `rfqs.ts:165/246` |
| **P0-2** attachment download | **Still broken** | `api/admin/attachments.ts:43` resolves via local `getAttachmentById` before any Supabase query; Supabase rows are never hydrated into that store → 404 |
| **P0-3** large uploads | **Still broken** | `api/rfq/upload.ts:14` 25 MB claim; `:72–73` base64 JSON; `:116–127` size maths; Vercel 4.5 MB body cap makes >~3.3 MB impossible |
| **P1-1** password hashing | **Unchanged** | `api/_lib/auth.ts:74` single unsalted SHA-256; docs still claim scrypt; **6 files** under `docs/` still quote the legacy password literal |
| **P1-1** credential rotation | **Not evidenced** | No new secrets or rotation record in the repo |
| **P1-2** session/CSRF | **Partial** | Cookie is `SameSite=Strict`, cookie-only sessions; but logout still accepts GET, no revocation table, rate limit is per-instance, no login audit log |
| **P1-3** typecheck/tests | **Improved** | `tsc` passes; 23 + 24 + 28 assertions pass. Legacy `test_handlers_direct.js` and `test_rfq_backend_suite.js` still crash on `.js`→`.ts` resolution; the new resolver is used only for the new suite |
| **P1-4** CI | **Still missing** | No `.github/workflows`; no automated gate |
| Production build | **Unchanged** | Production serves `assets/index-CPYKmBiu.js` with **0** CSP/XFO/nosniff headers, wildcard CORS and `localStorage` bearer auth (Prompt 31 evidence) |

Production therefore remains **more exposed and less durable** than the roadmap assumes. The plan's Phase 0 is correctly scoped to fix this, but it must not be read as partially complete.

---

## 8. Git lineage comparison and recommended baseline

```
843dfb7 (main, production)
 ├── 2f33897 → ceaa316 → c824e3e → 88006d3 → e9adecb → 87d3fd6
 │        → 4cfb4c0 → f9012b0 → 186241c → 814ffdf (HEAD)
 │        → + uncommitted Deals slice (5 modified, 12 untracked)
 └── 4914883 → ce2d0b4 → 4106702 → 812454f → b15cc72 → … → 8caa1c6
          (scrypt, HttpOnly cookie, revocation, shared rate limiting,
           Upstash atomic Lua, migration locks, 31-test concurrency suite)
```

| Capability | Supabase lineage (`814ffdf` + working tree) | Redis lineage (`8caa1c6`) |
| :--- | :--- | :--- |
| Supabase RFQ persistence | Yes (update/delete now) | No (Redis) |
| Attachment metadata/storage | Partial (upload exists, download broken) | No Supabase storage |
| Deals agent + event log | Yes (working tree) | No |
| scrypt password hashing | **No** (SHA-256) | **Yes** |
| Session revocation | **No** | **Yes** |
| Shared rate limiting | No | Yes |
| Atomic RFQ writes | No | Yes (Lua) |
| Security headers / CSP | Yes | Yes |
| SEO prerendering / 20 routes | Yes | No |

**Recommendation:** baseline on **`814ffdf` plus a commit of the Deals slice**, adopt **Supabase** as the storage target (D2), and **port** scrypt, session revocation and shared rate limiting from `812454f`/`8caa1c6` — without importing the Redis RFQ store, which would create two competing persistence models. Do not merge the Redis lineage wholesale. **Correction C4.** No merge, rebase or push was performed.

---

## 9. Company OS implementation sequence review

### 9.1 Is Phase 0 sufficient to support Phase 1?

**Mostly yes, with four missing prerequisites.**

Phase 0 covers persistence, attachment/upload P0s, auth hashing, session hardening, CI and a preview release — the right foundation. But Phase 1 cannot start safely until these are decided or added:

1. **Job execution model (blocking).** Phase 1 specifies `os_jobs` with `locked_at` and retries (`plan:136`) but never says what executes jobs. Vercel Cron has a minimum interval (1 minute on Pro, once/day on Hobby) and a function duration cap; a claim/lease queue needs a runner with concurrency control. Decide: Vercel Cron + short workers, Supabase `pg_cron` + Edge Functions, or an external worker. **Add decision gate D6.**
2. **Realtime authentication (blocking).** Phase 1 proposes SSE or a Supabase Realtime channel (`plan:139`), and Phase 3 repeats it (`:182`). Supabase Realtime authorises via Supabase JWTs/RLS; the current admin session is an HMAC cookie unrelated to Supabase Auth. The plan needs a token-minting endpoint, RLS policy for the channel, and a fallback. **Add to Phase 1 scope.**
3. **Staging environment and migration discipline.** Phase 0's exit criteria mention staging Supabase, but there is no task for provisioning it, seed data, backup/restore, or migration rollback. Add explicit tasks and hours.
4. **Audit retention and PII.** `os_events` and `audit_log` will contain customer PII, and Phase 7 adds call recordings. No retention, deletion or consent policy exists.

### 9.2 Does Phase 1 supply the shared foundations for later departments?

**Yes.** `os_events`, `os_jobs`, `agent_runs`, `os_approvals`, RBAC, `audit_log` and observability are exactly the primitives every later phase needs. The "no parallelisation before M1" rule (`plan:334`) is correct and should be enforced.

### 9.3 Sequencing contradictions and gaps

| Issue | Evidence | Impact | Correction |
| :--- | :--- | :--- | :--- |
| **Marketing (Phase 6) depends on Knowledge Base (Phase 7)** for grounded drafts | `plan:241` says "Phase 7 (knowledge grounding) … can ship without the agent first" | The Gantt places Marketing before KB; the draft agent cannot be delivered as scoped until KB exists | Split KB ingestion out of Phase 7: put document ingestion + retrieval in Phase 1 or early Phase 2, leave embeddings/insights in Phase 7 |
| **Call capture has no telephony provider** | `plan:251` lists `calls` with recording reference; D5 lists no telephony | Phase 7's headline feature is unimplementable as scoped | Add telephony/recording decision (Twilio, Aircall, Google Meet API) and consent/retention policy |
| **WhatsApp Business API not scheduled** | Phase 3 inbox mentions WhatsApp; no BSP/vendor task, no approval/template work | Inbox cannot be delivered | Add Meta Business verification + template approval to Phase 3 prerequisites and risks |
| **Gmail restricted-scope verification** | Phase 2 Gmail/Calendar | Google verification can take weeks of calendar time | Add to risk register as a schedule risk, start OAuth app review in Phase 0 |
| **Agent Centre UI missing** | Phase 1 adds `agent_runs`/approvals but no named Agent Centre view; only "System Health" | The map's "AI Agent Centre" is a visible department card | Add an Agent Centre tab (registry, run history, cost, approvals) to Phase 1 or Phase 7 |
| **Central Intelligence Hub has no UI owner** | Event log is backend only | The map's centrepiece is invisible | Phase 1 System Health can host a cross-department event stream; make that explicit |
| **Hardcoded metrics still in the dashboard** | `AdminDashboard.tsx:554` (`estimatedValueUsd \|\| 5000`), `:648`, `:1061` ("EU 42%"), `:1070` ("21 days"), `:707` demo directory | Contradicts "all metrics from real records" (section 7 of the brief) | Phase 0/2 must remove or label them; the roadmap's KPI "100 % real data" is not achievable until then |
| **No backup/DR or migration rollback task** | Phase 0/1 | Data loss risk during schema growth | Add backup + restore rehearsal to Phase 0 |
| **Accessibility only in Phase 8** | Phase 8 scope | Nine department views may ship inaccessible | Make accessibility checks part of each phase's definition of done |

### 9.4 Scope coverage against the Company Map

| Map area | Covered? | Where |
| :--- | :--- | :--- |
| Central Intelligence Hub | Partial | Event log (Phase 1) + KPI rollups (Phase 7); no dedicated view |
| Sales & CRM | Yes | Phases 2–3 |
| Deals and Quotations | Yes | Phase 2 |
| Marketing | Yes | Phase 6 (with KB ordering fix) |
| Customer Support | Yes | Phase 3 |
| Operations and Production | Yes | Phase 4 |
| Back Office | Yes | Phase 5 |
| Knowledge Base | Yes | Phase 7 (split ingestion earlier) |
| AI Agent Centre | Partial | Runtime + approvals in Phase 1; no named UI |
| Approvals and activity feed | Yes | Phase 1, already prototyped in Deals |
| Gmail, Calendar | Yes | Phase 2 |
| WhatsApp | Partial | Mentioned in Phase 3, no BSP task |
| Future integrations | Yes | D5 and Phase 5 |

Human approval is explicitly enforced (`plan:60`, `plan:369`), which satisfies the brief's non-negotiable.

---

## 10. Correction register

| ID | Severity | Correction | Exact reference |
| :--- | :--- | :--- | :--- |
| **C1** | **P0** | Commit the plan, the Deals slice, tests, migration and docs on a named remediation branch before treating any of it as delivered. An untracked 448-line plan and untracked feature code are one `git clean` from deletion. | `git status`; plan line 1 |
| **C2** | **P0** | Replace "delivered" / "done" with "implemented in working tree; uncommitted; Supabase and production unverified" for the Deals slice and P0-1. | lines 19, 114, 157, 420 |
| **C3** | **P0** | Add an explicit staging verification task for P0-1: two separate invocations, PATCH status/note/value/partner, PATCH zero-row → 404, DELETE → gone, events persisted. Do not mark P0-1 complete before it passes. | Phase 0 scope, line 114 |
| **C4** | **P1** | Name the baseline: `814ffdf` + Deals commit, Supabase storage, port scrypt/revocation/rate limiting from `812454f`/`8caa1c6`; do not merge the Redis lineage wholesale. | Section 3 D2, lines 76–80 |
| **C5** | **P1** | Reconcile Gantt and table weeks (25/29/34/38 vs 24/28/33/37) and extend Phase 1/Phase 7 bars to cover their high-end hours. | lines 297–299, 313–319 |
| **C6** | **P1** | Change "6–8 months" to "6–9 months" for one engineer including Phase 8; label the two-engineer 20–24 weeks as an assumption, not a derived figure. | lines 100, 102, 322, 446 |
| **C7** | **P1** | Add decision gate **D6: job execution model** (Vercel Cron vs Supabase pg_cron/Edge vs external worker) before Phase 1. | Phase 1, line 136 |
| **C8** | **P1** | Add **Realtime authentication design** to Phase 1: Supabase JWT minting from the HMAC admin session, channel RLS, polling fallback. | lines 139, 182 |
| **C9** | **P1** | Move KB ingestion/retrieval earlier (or move the Marketing draft agent to Phase 7) so Phase 6 has its declared dependency available. | line 241 |
| **C10** | **P1** | Add telephony/recording provider, consent and retention for Phase 7; add WhatsApp BSP approval and Gmail restricted-scope verification to risks/prerequisites. | lines 251, Phase 3, Phase 2 |
| **C11** | **P2** | Add Agent Centre and cross-department event stream as named Phase 1/7 deliverables; remove or label hardcoded dashboard metrics. | `AdminDashboard.tsx:554,648,707,1061,1070` |
| **C12** | **P2** | Add backup/restore rehearsal, migration rollback, and per-phase accessibility checks to Phase 0/definition of done. | Phase 0, section 13 |

**No estimate changes are justified by the arithmetic.** C5–C6 change presentation, not hours. C7–C10 may add 16–32 h to Phases 0–1 and 24–40 h to Phase 7 for provider integration; these should be explicit rather than absorbed silently.

---

## 11. Production blockers (unchanged)

Production is still `843dfb7` and still fails the baseline:

1. RFQs persist only to `/tmp` and are lost on cold start.
2. `/api/rfq/upload` and `/api/admin/attachments` return `404` (routes absent).
3. Admin token is returned in JSON, stored in `localStorage`, and accepted as a Bearer token; cookie is `SameSite=Lax`, 7 days.
4. `Access-Control-Allow-Origin: *` on admin endpoints; cross-origin login POST accepted; no origin allowlist.
5. **Zero** CSP/XFO/nosniff headers observed on `/admin`; production HTML is one 17,299-byte SPA shell with canonical `/` on every route.
6. Historical admin password remains recoverable from Git history and is quoted in 6 docs.

These block any release, and they are why Phase 0 cannot be skipped or shortened. **No new production regression was found beyond Prompt 31.**

---

## 12. Recommended first implementation task

**Task:** *Establish the remediation baseline and prove P0-1 on staging.*

1. Create branch `fix/department-os-foundation` from `814ffdf`; commit the Deals slice, `deal_events` migration, tests, `_ts_loader`, package scripts and this plan (C1/C2).
2. Provision a **staging** Supabase project; apply `202611110001_deal_events.sql`; seed synthetic RFQs only.
3. Deploy a Vercel **Preview** with staging env vars; run the two-instance proof: PATCH status, note, value and partner; read back from a separate invocation; PATCH an unknown ID → 404; DELETE → gone; `GET /api/admin/events` shows every event; delete leaves `deal.deleted`.
4. Fix the three residual PATCH defects while in the file: cannot-clear partner, `NaN` value, status validation.
5. Record the evidence in the PR (command outputs and response bodies), not prose.

**Acceptance criteria**

- `npm run typecheck` and `npm test` pass from a clean install (75 assertions).
- Supabase rows reflect every PATCH; a second invocation returns the updated values.
- Zero-row PATCH and DELETE return 404, never 200.
- `deal_events` contains created/qualified/status/note/value/partner/deleted events for the test deal.
- No real customer data, no production Supabase, no production deployment.

**Estimated hours:** 6–10 h (including staging setup and evidence capture).
**Required verification:** staging Supabase two-instance test; cold-start read; event log inspection; PR review. Production remains untouched until Phase 0 is complete.

---

## Appendix — evidence collected

| Check | Result |
| :--- | :--- |
| Plan line count | 448 |
| Phase totals 0–7 / 0–8 | 732–988 / 804–1,092 — correct |
| Cumulative milestone hours | Recalculated and correct |
| Gantt duration sum | 38 weeks vs 36.4 cumulative — inconsistent (C5) |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | 23 + 24 + 28 = 75 assertions, 0 failures |
| CI workflows | none |
| Deals files tracked | none (all untracked) |
| Supabase live verification | **NOT TESTED** (restriction) |
| Production asset | `assets/index-CPYKmBiu.js` (`843dfb7`) |
| Production security headers | 0 CSP/XFO/nosniff |
| Git operations performed | none |
| Files modified by this audit | this report only |
