# SamplingHub — Prompt 36 Remediation, Lighthouse Reproducibility & Preview Verification

**Date:** 11 November 2026
**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Mode:** Controlled remediation — **stopped at Phase 0**
**Outcome:** **D — BLOCKED; WORKTREE OR SAFETY CONDITIONS PREVENTED EXECUTION**

---

## Verdict

**D. BLOCKED.**

Prompt 36 Phase 0 requires the work to start from branch `fix/samplinghub-prompt34-performance-security` at HEAD `935ab45`, with the Prompt 35 audit present and the Deals/planning work intact. The workspace no longer matches that state:

- The checked-out branch is **`feat/samplinghub-posthog-free-analytics`** at **`50cadf0`**, not the Prompt 34 branch.
- The working tree is **clean**, so the five modified and fourteen untracked Deals/planning paths are no longer in it.
- That work — including the **Prompt 35 audit itself** — now exists only in **`stash@{0}`**.
- This HEAD already contains a **PostHog implementation**, which Prompts 35 and 36 explicitly exclude, and its `package.json` no longer exposes the `typecheck` or `test` scripts Phase 6 requires.

Phase 0 is explicit: *"If the current HEAD or worktree differs from the expected baseline, STOP and report the discrepancy before editing."* No source file, test, harness or measurement was produced. The only file created is this report.

**Do not drop the stash.** It is currently the only copy of the Deals slice and the Prompt 30/31/33/35 audits.

---

## 1. Verified baseline versus expected

| Item | Prompt 36 expected | Actually found | Match |
| :--- | :--- | :--- | :--- |
| Branch | `fix/samplinghub-prompt34-performance-security` | `feat/samplinghub-posthog-free-analytics` | **No** |
| HEAD | `935ab45` | `50cadf093d44503f0972fb2d23260b8eb94da9b4` | **No** |
| Parent of HEAD | `814ffdf` (i.e. HEAD is the Prompt 34 commit) | `935ab45` | **No** |
| `935ab45` is ancestor of HEAD | — | **Yes** (only Prompt 34 commit below it) | Yes |
| Prompt 34 branch tip | `935ab45` | `935ab45` (branch exists, not checked out) | Yes |
| Working tree | 5 modified + 14 untracked (Deals/planning) | **0 changes** | **No** |
| Reference audit | `docs/audits/SAMPLINGHUB_PROMPT35_…md` present | **Absent from worktree** (inside stash) | **No** |
| `origin/main` | `843dfb7` | `843dfb7` | Yes |
| HEAD on a remote | — | No (`git branch -r --contains HEAD` empty) | Local only |

The checked-out HEAD is a single commit on top of the Prompt 34 commit:

```
50cadf0  feat(analytics): integrate privacy-preserving posthog free product analytics (Prompt 35)
935ab45  perf: cut layout shift and image payload, fix contrast and CSP-broken fonts   ← expected HEAD
814ffdf  fix(ard): correct RFQ endpoint to /api/rfq/submit and remove unverified schema ← expected parent
```

So the Prompt 34 work is present underneath, but the "expected baseline" (that commit as HEAD, with its dirty Deals worktree) is not.

---

## 2. Where the Deals and audit work went

`git stash list`:

```
stash@{0}: On fix/samplinghub-prompt34-performance-security: wip: pre-prompt35-deals-slice
```

The stash's untracked tree contains exactly the paths Prompt 35 preserved:

```
api/_lib/dealAgent.ts
api/_lib/events.ts
api/admin/events.ts
api/admin/qualify.ts
components/DealsActivityFeed.tsx
docs/SAMPLINGHUB_DEALS_VERTICAL_SLICE.md
docs/SAMPLINGHUB_DEPARTMENT_OS_BUILD_PLAN.md
docs/audits/SAMPLINGHUB_PROMPT30_INDEPENDENT_CODE_AUDIT.md
docs/audits/SAMPLINGHUB_PROMPT31_PRODUCTION_RELEASE_RECONCILIATION.md
docs/audits/SAMPLINGHUB_PROMPT33_COMPANY_OS_ROADMAP_VALIDATION.md
docs/audits/SAMPLINGHUB_PROMPT35_INDEPENDENT_VERIFICATION_AND_FREE_TIER_ARCHITECTURE.md
scripts/_ts_loader.mjs
scripts/test_deals_handlers.js
scripts/test_deals_slice.js
supabase/migrations/202611110001_deal_events.sql
```

The stash also carries the tracked modifications to `api/_lib/store.ts`, `api/admin/rfqs.ts`, `api/rfq/submit.ts`, `components/AdminDashboard.tsx` and `package.json`.

**Preservation status: not lost, but fragile.** A single `git stash drop`, or a `git clean` run by another session, destroys the only copy. This is now the most urgent repository risk — more urgent than Prompt 36's three findings.

**Safe recovery (for the owner, not performed here):**

```bash
git checkout fix/samplinghub-prompt34-performance-security   # worktree is clean, so this is safe
git stash apply stash@{0}                                    # apply, do NOT pop, until verified
git status                                                   # confirm 5 modified + 14 untracked restored
```

If conflicts occur, resolve them in the worktree; keep `stash@{0}` until the restored files are committed on a dedicated branch.

---

## 3. Scope conflict on the current HEAD

`50cadf0` adds a PostHog product-analytics implementation:

| File | Change |
| :--- | :--- |
| `package.json` / `package-lock.json` | adds `posthog-js ^1.447.12`; **drops the `typecheck` and `test` scripts** |
| `utils/analytics.ts` | 226-line client analytics module |
| `App.tsx`, `hooks/useRFQ.ts`, `components/LegalPage.tsx`, `components/LeadCaptureModal.tsx`, `components/WhatsAppFloatingCTA.tsx` | instrumentation hooks |
| `vercel.json` | CSP `connect-src` now allows `https://us.i.posthog.com` |
| `scripts/test_posthog_analytics.js`, `docs/SAMPLINGHUB_POSTHOG_FREE_ANALYTICS_INTEGRATION.md` | test + doc |

Prompts 35 and 36 both state PostHog must **not** be implemented in this task and remains optional/default-off. The working tree now implements it, on a branch named for it. That is a product decision that belongs to the owner, not to this remediation, and it changes the very CSP this task is meant to verify.

Also note the `package.json` regression: the Prompt 34 branch's `typecheck` and `test` scripts are gone from this HEAD, so `npm test` cannot run here without first restoring the stash or re-adding the scripts.

---

## 4. State of the three Prompt 35 findings on this HEAD

| Finding | Current state | Remediated? |
| :--- | :--- | :--- |
| 12 eager homepage images | `Gallery.tsx` (6) and `FeaturedProducts.tsx` (6) still have only `decoding="async"`; **no `loading` attribute** | **No** |
| Mobile Lighthouse claim overstated | No new measurements attempted; no harness exists | **No** |
| Measurements not reproducible | `docs/performance` absent; no runner, no artifacts | **No** |

Twelve-image inventory (unchanged, all eager):

| # | Component | Image (from `STUDIO_MEDIA`) | Position | Current attributes |
| ---: | :--- | :--- | :--- | :--- |
| 1 | Gallery | `wallpaperCatalogBook` | Below fold (gallery section) | width/height, onError, decoding=async, **no loading** |
| 2 | Gallery | `upholsteryBookPrimary` | Below fold | same |
| 3 | Gallery | `waterfallHangerPrimary` | Below fold | same |
| 4 | Gallery | `curtainAlbumPrimary` | Below fold | same |
| 5 | Gallery | `ringSwatchPrimary` | Below fold | same |
| 6 | Gallery | `sampleCardsPrimary` | Below fold | same |
| 7 | FeaturedProducts | `wallpaperCatalogBook` | Below fold (product grid) | width/height, onError, decoding=async, **no loading** |
| 8 | FeaturedProducts | `upholsteryBookPrimary` | Below fold | same |
| 9 | FeaturedProducts | `waterfallHangerPrimary` | Below fold | same |
| 10 | FeaturedProducts | `curtainAlbumPrimary` | Below fold | same |
| 11 | FeaturedProducts | `ringSwatchPrimary` | Below fold | same |
| 12 | FeaturedProducts | `sampleCardsPrimary` | Below fold | same |

Both sections sit well below the hero on every supported viewport, so all twelve are legitimately lazy candidates; the hero carousel image (LCP) is separate and must stay eager/high-priority. No above-the-fold exception applies.

---

## 5. Work performed

| Phase | Status |
| :--- | :--- |
| 0 — pre-flight safety check | **Completed** — block detected |
| 1 — fix 12 homepage images | **Not started** (would edit source on an unapproved baseline) |
| 2 — Lighthouse reproducibility harness | **Not started** |
| 3 — report corrections | This report only; Prompt 34/35 reports were not modified |
| 4 — Preview header verification | **Not started**; no Preview exists, so runtime status is **NOT TESTED** |
| 5 — PostHog / Innate OS boundaries | Respected: no SDK, key, event, table or instrumentation added by this task. Note that the checked-out HEAD already contains PostHog work authored elsewhere. |
| 6 — testing | **Not run**: `npm test` / `typecheck` scripts are absent on this HEAD, and running the suite against a branch outside the approved baseline would not verify the deliverable |

No file was edited, no test weakened, no branch switched, no stash applied or dropped, no dependency installed, no build produced, no Lighthouse run performed.

---

## 6. Security header status

| Header | Configured in `vercel.json` | Runtime verified |
| :--- | :--- | :--- |
| Content-Security-Policy | Yes (now also allows `https://us.i.posthog.com` in `connect-src`) | **NOT TESTED** |
| Strict-Transport-Security | Yes (`max-age=63072000`) | **NOT TESTED** |
| X-Content-Type-Options | Yes (`nosniff`) | **NOT TESTED** |
| X-Frame-Options + `frame-ancestors 'none'` | Yes | **NOT TESTED** |
| Referrer-Policy | Yes (`strict-origin-when-cross-origin`) | **NOT TESTED** |
| Permissions-Policy | Yes | **NOT TESTED** |

No Vercel Preview deployment was created or requested, and `vite preview` remains insufficient proof. **No header may be described as runtime-verified.** The new PostHog origin in `connect-src` must be part of any Preview verification, because it changes the policy this task would otherwise be checking.

---

## 7. Remaining blockers

1. **Baseline mismatch** — checked-out branch and HEAD differ from the Prompt 36 contract.
2. **Fragile stash** — Deals slice, migration and Prompt 30/31/33/35 audits exist only in `stash@{0}`.
3. **Scope conflict** — PostHog is already implemented on HEAD, contrary to Prompt 35's architecture decision and Prompt 36 Phase 5.
4. **Missing test entry points** — `package.json` on HEAD has no `typecheck`/`test` scripts; Phase 6 cannot be satisfied here.
5. **No Preview** — runtime header verification cannot proceed without an owner-approved deployment.

---

## 8. Recommended resolution (owner decision required)

**Option A — preferred:** return to the approved baseline, then run Prompt 36 unchanged.

```bash
git checkout fix/samplinghub-prompt34-performance-security
git stash apply stash@{0}     # keep stash until verified
```

Then commit the Deals slice and the Prompt 30/31/33/35 audits on a dedicated branch so this situation cannot recur, and only afterwards run Prompt 36 there.

**Option B:** keep the PostHog branch and treat Prompt 36 as a follow-on to it. That requires an explicit owner decision, because Prompt 36's CSP verification would then include the PostHog origin and the task boundary ("do not implement PostHog") has already been crossed.

**Estimated effort once unblocked:** 1 h to reconcile the branch and protect the stash, then **3–4 h** for the 12-image fix, the committed harness with 3 desktop + 3 mobile runs, and the report. Preview deployment and header verification depend on owner approval.

---

## 9. Final confirmation

- Branch: `feat/samplinghub-posthog-free-analytics` (unchanged)
- HEAD: `50cadf093d44503f0972fb2d23260b8eb94da9b4` (unchanged)
- Working tree: clean, plus this new report
- `origin/main`: `843dfb7b4a9504dab2d21e6a84032c5fc8d243e3` (unchanged)
- Stash: `stash@{0}` **preserved**, not applied, not dropped
- No commit, push, merge, rebase, reset, clean or deployment
- No production Supabase access, no secrets or environment variables touched
- No PostHog or Innate OS code added by this task
