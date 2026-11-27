# SamplingHub — Prompt 34 Independent Verification, PostHog Free-Tier Assessment & Innate OS Fit Review (Prompt 35)

**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Branch inspected:** `fix/samplinghub-prompt34-performance-security`
**HEAD inspected:** `935ab45d7055126be5a4777a55abcb85f6dc69c4`
**Prompt 34 base:** `814ffdfed9922b2680766adb6a36accdf33c995c`
**Audit date:** 11 November 2026
**Mode:** Read-only. No source edit, branch switch, reset, commit, push, merge or deploy. Only this report was created.

---

## Verdict

**B. PROMPT 34 PARTIALLY VERIFIED — SPECIFIED FIXES REQUIRED.**

The implementation is real and largely correct. The Git state is clean and isolated, the CLS fix is genuine and well-evidenced, the responsive image pipeline exists and is correctly generated, the accessibility fixes are present in source, and the build/tests pass. Desktop reproduces at **100/100/100/100** with CLS **0.002** on an independent run.

Three claims in the Prompt 34 report do **not** survive independent checking:

1. **Mobile "100 three times" is false.** The retained artifacts are `[100, 99, 100]` for the three mobile runs, and an independent fourth mobile run measured **98** (TBT 139 ms). The reported *median* of 100 is arithmetically correct, but the narrative "mobile likewise three times" overstates stability.
2. **"Lazy loading now applies to every below-the-fold product/gallery image" is false.** `Gallery.tsx` and `FeaturedProducts.tsx` — 12 homepage images — have no `loading` attribute and load eagerly.
3. **Measurement artifacts are not in the repository.** Raw JSON lives only in a temporary directory, with no committed harness, so the results are not reproducible from the branch.

None of these is a security or architectural regression, which is why the verdict is B rather than C.

---

## 1. Repository and Git verification

| Check | Result |
| :--- | :--- |
| Repository | `digitexhealthdocsvigit/SwatchCraftIndia` (local workspace) |
| Current branch | `fix/samplinghub-prompt34-performance-security` |
| HEAD | `935ab45d7055126be5a4777a55abcb85f6dc69c4` |
| Commit `935ab45` exists | **Yes** (`git cat-file -t` → `commit`) |
| Parent | `814ffdfed9922b2680766adb6a36accdf33c995c` |
| Parent == stated base | **Yes** |
| Branches containing commit | Only `fix/samplinghub-prompt34-performance-security` |
| `main` / `origin/main` | `843dfb7b4a9504dab2d21e6a84032c5fc8d243e3` — untouched |
| Stash entries | 0 |
| Reflog | Clean sequence: checkout from `fix/samplinghub-ard-endpoint-correction`, then the single commit |
| Working tree | 5 modified + 14 untracked paths — all pre-existing Deals/planning work |
| Prompt 34 report | Present, unmodified |

The Prompt 34 commit is **not pushed**; it exists only in this workspace, as expected. No history was rewritten and no destructive Git command was run during this audit.

---

## 2. Prompt 34 commit and changed-file inventory

`935ab45` changes **78 files, +516 / −159**. Its parent is exactly the stated base, so the commit is isolated by construction.

| Category | Contents |
| :--- | :--- |
| Configuration/shell | `index.html`, `index.css`, `vercel.json`, `App.tsx`, `config/mediaAssets.ts`, `scripts/prerender_routes.js`, `public/.well-known/ard.json` |
| Components | 27 public components (image `srcset`, contrast, headings, labels, lazy routes) + `AdminLaunchCenter.tsx` (CTA colour) |
| Assets | 42 new WebP files (56 WebP total, 14 masters) |
| Report | `docs/audits/SAMPLINGHUB_PROMPT34_LIGHTHOUSE_PERFORMANCE_SECURITY_REPORT.md` |

**Isolation checks:**

- No file matching `deal|events|qualify|rfqs|store|submit|supabase|_ts_loader` appears in `git diff 814ffdf 935ab45` — **zero** Deals work was swept into the commit or overwritten.
- The Deals work still exists in the working tree: `api/_lib/dealAgent.ts`, `api/_lib/events.ts`, `supabase/migrations/*.sql` present on disk, untracked/modified exactly as before Prompt 34.
- `package.json` remains modified in the working tree (Deals test scripts) and is **not** in the commit.
- No Prompt 33 audit file was altered.

**Uncommitted work reported without disturbance:** 5 modified (`api/_lib/store.ts`, `api/admin/rfqs.ts`, `api/rfq/submit.ts`, `components/AdminDashboard.tsx`, `package.json`; +464 / −36) and 14 untracked paths (Deals implementation, migration, five audit/plan documents, test loader and scripts, `supabase/`). Current HEAD and working tree are unchanged from before this audit.

---

## 3. Lighthouse evidence audit

Artifacts inspected in the local temp directory (`.../Temp/lh34/`):

| File set | Runs | Purpose |
| :--- | :--- | :--- |
| `d2-1..3.json` | 3 | Final desktop |
| `m2-1..3.json` | 3 | Final mobile |
| `desktop-1..3`, `mobile-1..3` | 3 + 3 | Intermediate (pre-contrast) |
| `agentic-1`, `agentic-2` | 1 + 1 | Agentic Browsing before/after select fix |
| `v-desktop`, `v-mobile` | 1 + 1 | **Independent runs performed for this audit** |

**Recomputed medians match the report:**

| Metric | Report | Artifacts | Independent re-run |
| :--- | ---: | ---: | ---: |
| Desktop scores | 100/100/100/100 | 100/100/100/100 (×3) | **100/100/100/100** |
| Mobile scores | 100/100/100/100 | 100/100/**99** | **98**/100/100/100 |
| Desktop LCP | 763 ms | 763 / 764 / 762 | 735 ms |
| Mobile LCP | 1,472 ms | 1,459 / 1,472 / 1,489 | 1,435 ms |
| Desktop CLS | 0.002 | 0.002 / 0.002 / 0.002 | **0.002** |
| Mobile CLS | 0 | 0 / 0 / 0 | 0 |
| Desktop bytes | 322,572 B | 322,572 (×3) | 322,572 |
| Mobile bytes | 751,214 B | 751,214 (×3) | 751,214 |

Tooling: Lighthouse **13.6.0**, Headless Chrome **157.0.8103.40**, simulated throttling, `http://localhost:4173/`, fetch times 16:53–17:35 UTC.

**Intermediate set corroborates the before-state:** desktop CLS **0.21** in all three runs with accessibility **87** — the report's intermediate figures are accurate. One intermediate desktop run scored **66** performance (TBT outlier); the report quoted 89 without mentioning that variance.

**What remains unverified:** no production-origin measurement exists, and the report does not claim one. Mobile performance is **98–100** depending on run (TBT variance 56–139 ms), not a stable 100. Treat 100 as the median, not a floor.

**Discrepancy D1 (report accuracy):** "mobile likewise [100] three times" is contradicted by the retained JSON (one 99) and by the independent 98.

**Discrepancy D2 (reproducibility):** no Lighthouse runner script or artifact is committed on the branch; the JSON lives in an ephemeral temp folder. Results cannot be regenerated from a fresh clone.

---

## 4. CLS and image delivery verification

### 4.1 CLS

| Claim | Verified in source? |
| :--- | :--- |
| Fallback moved out of `#root` | **Yes** — `index.html:106` is `<div id="root"></div>`; the fallback opens at `:107` inside `<noscript>` and closes at `:150` |
| Font metric fallback | **Yes** — `index.css:8–14` defines `Inter Fallback` (`size-adjust: 107.12%`, ascent 90.44%, descent 22.43%, line-gap 0%); `:17` uses `'Inter','Inter Fallback',sans-serif` |
| Inline font handler removed | **Yes** — no `onload=` in `index.html`; built HTML has no `on*=` attributes |
| Hero containers | Fixed `aspect-[4/3]` box unchanged |
| Product images | `width`/`height` + aspect containers retained |
| Footer | Static; no new dynamic content |

Measured CLS 0.002 desktop / 0 mobile across five runs total (three retained + one independent). **The CLS improvement from 0.4 to 0.002 is adequately evidenced**, with the caveat that 0.4 is the owner-supplied PSI baseline, not a locally re-measured pre-change build.

Assessment of the `noscript` approach: appropriate. The content is marketing copy already visible in the app, it is excluded from rendering when JS is enabled (so no duplicate visual content), and it is the standard pattern for a client-rendered site that wants raw-HTML content for non-JS crawlers. It does mean FCP now waits for the bundle; measured FCP is 447–477 ms desktop and ~1.44 s mobile, which is acceptable.

### 4.2 Images

| Claim | Verified |
| :--- | :--- |
| 480/960/1440 variants | **Yes** — all 14 masters × 3 widths present, zero missing, zero wrong-width files |
| `srcset` | **Yes** — `responsiveSrcSet()` used in 7 components; 8 `sizes` variants present (hero 460px, card 400px, manufacturing 800px, thumb 120px) |
| JPEG fallbacks | **Yes** — every `<picture>` retains the master JPEG `<img src>` |
| LCP preload | **Yes** — `wallpaper-catalog-book-960.webp` with matching `imagesrcset`/`imagesizes`; prerenderer emits the same shape per route |
| Sizes | 56 WebP, **42 new**; directory **20.6 MB** (report said 21 MB — accurate rounding) |
| Payload | 322,572 B desktop / 751,214 B mobile, reproduced exactly |

**Discrepancy D3:** `loading="lazy"` is **not** on every below-fold image. `Gallery.tsx` (6 images) and `FeaturedProducts.tsx` (6 images) — both homepage, below the fold — omit `loading` entirely and therefore load eagerly. The 4 `<img>` tags without a loading attribute are those two plus `AdminLaunchCenter.tsx` and `VideoPhotoRFQ.tsx` (admin/RFQ, not public marketing). The report's "every below-the-fold product/gallery image" claim is false for 12 homepage images.

**Storage/deployment concern:** 20.6 MB of images is acceptable for Vercel's static asset model (no per-file cost, served from the CDN, immutable caching now configured). It is not acceptable as a long-term repository pattern without an image pipeline step, because every future master multiplies into four files. Recommend keeping the generator as a documented script at the next image change.

---

## 5. Accessibility verification

Lighthouse accessibility is **100** on all four post-fix runs (three desktop, three mobile) and **100** on the independent desktop/mobile runs. That is consistent with the source changes, which were inspected individually:

| Claimed fix | Verified in source |
| :--- | :--- |
| Gold CTAs no longer navy-on-gold | **Yes** — `text-white` on solid `bg-gold`; contrast **4.77:1** (white #FFFFFF on #8B6F47) |
| Logo mark | **Yes** — `text-gold-light` on navy = **7.15:1** |
| Footer office label | **Yes** — `text-gray-300` on the white/5 panel over navy |
| TrustBar `h1 → h3` skip | **Yes** — now a styled `<p>` (`TrustBar.tsx:53`) |
| Contact `h2 → h4` skip | **Yes** — `h4` converted to `h3` (0 `<h4>` remain in `App.tsx`) |
| Select names | **Yes** — 5 `aria-label`s (Product Format ×2, Batch Requirement ×2, Destination Country) |
| WhatsApp name mismatch | **Yes** — decorative "1" badge removed entirely; no `bg-red-`/`animate-bounce` remains |

Not accepted on score alone: keyboard focus styles (`focus:ring-*`, `focus:outline-none` with rings), form labels and alt text were re-read and remain present. No dedicated keyboard-only or screen-reader run was performed — that remains **NOT TESTED** and is the correct next accessibility step after deployment. Numeric 100 does not prove full WCAG conformance.

---

## 6. Security header verification

`vercel.json` was read and parsed. Declared policy:

| Header | Value |
| :--- | :--- |
| CSP | `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src 'self' https://fonts.gstatic.com data:; img-src 'self' data: blob: https://*.supabase.co; media-src 'self' blob:; connect-src 'self' https://*.supabase.co; object-src 'none'; frame-src 'none'; worker-src 'self'; manifest-src 'self'; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://wa.me;` |
| HSTS | `max-age=63072000` (no `includeSubDomains`, no `preload`) |
| COOP | `same-origin-allow-popups` |
| Framing | `X-Frame-Options: DENY` + `frame-ancestors 'none'` |
| MIME | `X-Content-Type-Options: nosniff` |
| Referrer | `strict-origin-when-cross-origin` |
| Permissions | `camera=(self), microphone=(self), geolocation=(), interest-cohort=()` |
| Cache | `/assets/*` and `/images/*` → `public, max-age=31536000, immutable` |
| Trusted Types | **Not enabled** (correctly not attempted without auditing DOM sinks) |

Compatibility evidence: built HTML contains no inline `<script>` except `application/ld+json` and no inline event handlers, so `script-src 'self'` is compatible with the shipped document; `style-src 'unsafe-inline'` is still required by React inline styles and Tailwind output.

**Runtime status: NOT VERIFIED.** `vite preview` does not apply `vercel.json` headers. Production was re-checked during this audit and still serves the old build (`assets/index-CPYKmBiu.js`) with only **1** of the four audited security headers present (HSTS). No header in this table has ever been served by Vercel for this branch. The Prompt 34 report states this correctly; it must not be read as deployed hardening.

---

## 7. ARD and llms.txt verification

`public/.well-known/ard.json` was parsed and validated independently:

| Entry | URN format | Exactly one location | Type | Queries |
| :--- | :--- | :--- | :--- | ---: |
| Site Summary (llms.txt) | valid `urn:air:samplinghub:site:llms-txt` | yes (`url`) | `text/markdown` | 3 |
| Product Format Catalogue | valid | yes | `text/html` | 3 |
| Quotation & Specification Guide | valid | yes | `text/html` | 2 |
| RFQ & Contact Desk | valid | yes | `text/html` | 2 |

Schema requirements from Chrome's ARD v0.91 documentation are met: `entries` array, `identifier`/`displayName`/`type` on every entry, domain-anchored URNs, exactly one of `url`/`data`, no bogus `collections`. `specVersion` is permitted and ignored.

`public/llms.txt` has exactly one H1 (`# SamplingHub — OEM Fabric Sampling Solutions`), a blockquote summary, and 17 Markdown links.

Lighthouse results confirm the files are served and valid: `llms-txt` **1**, `ard-schema` **0.9**, `agent-accessibility-tree` **1**, category **0.98** (up from 0.25).

**Remaining ARD warnings:** `text/markdown` and `text/html` are not ARD "standard discovery" media types, so two best-practice warnings persist. This is a deliberate accuracy choice: the linked resources are HTML pages, and claiming an agent-skill media type would misdescribe them. One point of 1.0 is therefore forfeited deliberately, not accidentally. Discovery is also advertised via `<link rel="ard">` in the head; no `Agentmap:` directive was added to `robots.txt`.

---

## 8. Unresolved production risks

1. **Production is still `843dfb7`** (`index-CPYKmBiu.js`, HSTS only, no CSP/XFO/nosniff). None of Prompt 34's work is live.
2. **Headers unverified at runtime** — only a Vercel Preview can confirm CSP/HSTS/cache behaviour, including whether Supabase and Google Fonts origins work under the tightened policy.
3. **Production-origin Lighthouse unmeasured** — no CDN, TLS or edge-compression effects are reflected in localhost scores.
4. **Pre-existing P0s remain** (Prompt 31/33): `/tmp`-only RFQ persistence on the deployed build, attachment download and large-upload defects, and the historical credential exposure. Prompt 34 did not touch these and did not claim to.
5. **Deals slice is still uncommitted** — 464 inserted lines plus untracked implementation and migration, one `git clean` from loss.
6. **20.6 MB image directory** grows four files per master; no build-time image step exists.
7. **No CI** — the 196 passing assertions are manual, and no Lighthouse budget is enforced.

---

## 9. PostHog free-tier assessment

### 9.1 Verified limits (official documentation, checked 11 Nov 2026)

| Item | Verified value | Source |
| :--- | :--- | :--- |
| AI Observability free allowance | **100,000 events/month**, shared with evaluations | posthog.com/ai-observability/pricing |
| Credit card | **Not required** to start | posthog.com/pricing, /ai-observability |
| Retention | **30 days** for the large `$ai_` properties (`$ai_input`, `$ai_output`, etc.); the trimmed event copy persists under normal plan retention (free plan: 1 year for events, 1 project) | posthog.com/docs/ai-observability/data-retention |
| Above allowance, free plan | **Additional events are permanently dropped**; no charge is possible without a card | posthog.com/pricing FAQ |
| Above allowance, pay-as-you-go | $0.000350/event (100k–150k), falling to $0.000060/event at 50M+ | posthog.com/ai-observability/pricing |
| Event model | Every LLM call becomes a generation carrying inputs/outputs, tool calls, token counts, latency and auto-computed cost | posthog.com/docs/ai-observability/start-here |

The planning allowance of 100k events and no credit card is **confirmed**. The 30-day claim needs precision: it applies to the *large properties* of `$ai_` events, not the entire event record. That matters for privacy design — prompt/response text is the part deleted at 30 days.

### 9.2 Free-tier-only design (no card, no paid plan)

**Instrumentation.** Use the manual-capture path with `posthog-node` from the server only (Workers-compatible `fetch` transport), never a browser SDK. Emit one `$ai_generation` event per model call plus one `$ai_trace` per agent run:

- `$ai_model`, `$ai_provider` (e.g. `gemini-2.5-flash`, `openai`)
- `$ai_latency` (ms, wall clock around the provider call)
- `$ai_input_tokens`, `$ai_output_tokens` (when the provider returns usage)
- `$ai_total_cost_usd` computed locally from a static price table — or omit and let PostHog compute from model pricing
- `$ai_trace_id`, `$ai_span_id`, `$ai_parent_id` for the agent/job hierarchy
- `$ai_is_error`, `$ai_error` (error class only, never provider payloads)
- Agent name, job type, attempt number, prompt template version, model config hash

**What must never be sent:** RFQ names, emails, phone numbers, company names, addresses, fabric specifications, pricing, quoted values, attachment contents, full prompt or completion text, API keys, Supabase identifiers, or free-text notes. Send a salted hash of the deal reference (rotating monthly) if correlation is needed, plus coarse enums (`stage=qualified`, `agent=deal-qualifier`).

**Never treat PostHog as infrastructure.** It observes; it does not route models, run agents, queue jobs, store events, gate approvals or persist deals. Those stay in the Bell24h-OS provider manager, the job queue, Supabase and the approval layer.

**Hard free-tier guard (required before any capture ships):**

1. **Budget:** cap at **5,000 AI events/month** (5% of the allowance), leaving 95% headroom for retries and eval rows.
2. **Pre-flight counter:** increment `ai_usage_counters(period, count)` in Supabase *before* enqueueing a capture; if `count >= 5000`, skip tracing entirely and increment a `dropped` counter.
3. **Sampling:** 100% of errors, 10% of successful generations — errors are rare and informative; successes are the volume driver.
4. **Hard kill switch:** `POSTHOG_AI_TRACE=off` disables all emission; default **off** until the owner enables it.
5. **Circuit breaker:** 2-second timeout, fire-and-forget after the response is sent (`waitUntil`/`after`), disable for 10 minutes after two consecutive failures.
6. **No blocking:** the provider call and the RFQ/admin response must complete even if PostHog is slow, down, rate-limited or over quota.
7. **Monthly reconciliation:** compare PostHog's ingested count with the local counter on the 1st; alert at 80% of the 5,000 cap.
8. **No card on the account** — the only reliable guarantee that a guard bug cannot create a bill.

**Provider cost estimate** can be tracked locally with a static price table and stored in Supabase alongside `agent_runs`; PostHog is a convenience dashboard, not the accounting source of truth.

**Verdict on PostHog:** **Suitable as optional, non-critical AI telemetry at zero cost**, provided the guard ships first and the default is off. It is not suitable as a dependency of customer-facing flows, and its 30-day large-property retention means it cannot be the audit record (Supabase `agent_runs`/`os_events` remain that).

---

## 10. Innate OS suitability decision

| Check | Result |
| :--- | :--- |
| Repository | `innate-inc/innate-os` — "lightweight agentic operating system for general-purpose robots" |
| Licence | **Apache-2.0** (verified in README/repo metadata) |
| Stack | ROS 2 Humble, Zenoh DDS, Python, MuJoCo simulator, NVIDIA Jetson Orin Nano, MARS mobile manipulator |
| Scope | Skills, continuous perception, spatial memory, VLA/VLN models, physical hardware drivers |

**Decision: keep it outside the SamplingHub architecture. Do not integrate, clone or vendor it.**

Reasons:

- It solves embodied control (motors, LiDAR, arm IK, camera frames), none of which exists in a sampling-book CRM.
- Its runtime assumptions (ROS 2, Jetson, on-robot agent loop) are incompatible with Vercel serverless and Supabase.
- Adopting it would add a large Python/C++ operational surface for zero business capability, violating the zero-cost and zero-dependency constraints.
- Its agent loop calls a hosted vision-language model, which would introduce a paid provider dependency the Company OS does not need.

**Reusable concepts only (design inspiration, no code):**

1. **Skills as typed, cancellable units** — maps cleanly onto the planned `os_jobs`/agent tool registry, including the "cancel must not unwind mid-action" discipline.
2. **Simulator-first testing** — the equivalent for us is a seeded staging Supabase plus recorded model fixtures, letting agents be exercised without live data.
3. **Scored task suites** — its simulator scores tasks from world state, not self-report. Our agent evaluations should score from persisted `agent_runs` outcomes, never from the model's own claim.
4. **Hot-reloadable workspace** — useful precedent for versioned prompt/skill files rather than inline strings.

---

## 11. Future Company OS monitoring architecture

```
Company OS agents (deal qualifier, marketing drafter, KB answerer)
        │  emit structured run record (no PII)
        ▼
Bell24h-OS AI Provider Manager  ──► provider call (existing, unchanged)
        │                                  │
        │ usage + latency + tokens         │ response
        ▼                                  ▼
Redaction + Free-Tier Guard (Supabase counter, 5k/month, sampling, kill switch)
        │  fire-and-forget, 2s timeout, never blocks
        ▼
PostHog AI Observability (free plan, no card, 100k allowance, 30-day large props)
        ▼
Company OS monitoring summary (weekly digest: cost, latency, error rate, eval pass rate)
```

**Sent:** agent name, run id (hashed), model/provider, latency, token counts, estimated cost, attempt number, error class, boolean success, eval score, prompt-template version.
**Never sent:** RFQ identity, contact details, company names, specifications, prices, message bodies, attachment contents, credentials.
**Source of truth:** Supabase `agent_runs` + `os_events`; PostHog is a disposable dashboard. Losing PostHog loses trends, not records.
**Failure behaviour:** tracing is best-effort; if the guard trips, the provider call still runs, the RFQ still saves, and the approval still records.

---

## 12. Zero-cost compliance checklist

| Requirement | Status |
| :--- | :--- |
| No recurring software subscription | **Pass** — PostHog free plan, no card |
| No mandatory paid APIs | **Pass** — tracing optional; provider calls unchanged |
| No mandatory paid hosting/infrastructure | **Pass** — no new service; Supabase counter uses existing DB |
| No paid PostHog plan | **Pass** — free plan only; above-allowance events dropped, not billed |
| No payment card | **Required by policy** — account must stay card-free |
| No self-hosted PostHog | **Pass** — rejected (hosting cost) |
| No unredacted RFQ data | **Required** — metadata-only schema above |
| Hard usage guard | **Required before enabling** — 5,000/month cap, sampling, kill switch |
| Observability not on the critical path | **Required** — async, timeout, breaker |
| Provider requests survive PostHog outage/quota | **Required** — fire-and-forget only |

The plan is compliant **only if the guard is implemented first**. Enabling capture without the counter would leave the free tier safe financially (no card, events dropped) but could silently lose telemetry mid-month and, worse, tempt a card being added later.

---

## 13. Final recommended next task

**Task:** Close the two verified gaps before requesting Preview approval.

1. Add `loading="lazy"` and `decoding="async"` to the 12 homepage images in `Gallery.tsx` and `FeaturedProducts.tsx` (keep the active hero image eager/high-priority).
2. Correct the Prompt 34 report's mobile claim to "median 100 across runs of 100/100/99; independent run 98", and record desktop's 66-performance outlier in the intermediate set.
3. Commit a small Lighthouse harness (`scripts/lighthouse_audit.mjs`) that builds, serves `dist`, runs 3 desktop + 3 mobile, writes JSON under `docs/audits/artifacts/`, and prints medians — so results are reproducible from the branch.
4. Re-run 3+3, then deploy to a **Vercel Preview** (owner-approved) and verify CSP/HSTS/cache headers and origin Lighthouse there.

**Estimated effort:** 2–4 hours. **Acceptance:** 3+3 artifacts committed; desktop and mobile medians 100 with CLS ≤ 0.01; zero eager below-fold gallery/product images; headers observed on the Preview response; no production deploy.

---

## Appendix — audit actions

| Action | Result |
| :--- | :--- |
| Branch switched | No |
| Source files edited | No |
| Prompt 34 report edited | No |
| Commits created | No |
| Push/merge/deploy | No |
| Production Supabase contacted | No |
| Dependencies installed | No |
| `npx tsc --noEmit` | exit 0 |
| `npm test` | 23 + 24 + 28 passed, 0 failed |
| SEO/content suite | 121 passed, 0 failed |
| Independent Lighthouse | desktop 100/100/100/100, CLS 0.002; mobile 98/100/100/100, CLS 0 |
| Files created by this audit | this report only |
