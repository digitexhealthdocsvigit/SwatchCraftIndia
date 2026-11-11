# SamplingHub — Lighthouse Performance, CLS, Image Delivery & Security Remediation (Prompt 34)

**Repository:** `digitexhealthdocsvigit/SwatchCraftIndia`
**Branch:** `fix/samplinghub-prompt34-performance-security`
**Base commit:** `814ffdfed9922b2680766adb6a36accdf33c995c` (previous remediation lineage; `origin/main` remains `843dfb7`)
**Audit date:** 11 November 2026
**Production:** `https://www.samplinghub.world/` — **not deployed to, not pushed, not merged**

> All measurements below were taken locally against the production build (`vite build` output served by `vite preview`) on the enrolled Windows machine. Production was not modified. Lighthouse ran with the packaged Chrome on this machine, not Google PageSpeed Insights infrastructure.

---

## 1. Repository, branch and base commit

| Item | Value |
| :--- | :--- |
| Branch before work | `fix/samplinghub-ard-endpoint-correction` |
| HEAD before work | `814ffdfed9922b2680766adb6a36accdf33c995c` |
| New branch | `fix/samplinghub-prompt34-performance-security` |
| `origin/main` | `843dfb7b4a9504dab2d21e6a84032c5fc8d243e3` (untouched) |
| Uncommitted work found | Pre-existing Deals slice + Department OS docs/migration (5 modified, 17 untracked). Expected from the preceding tasks, not a branch conflict. |
| Branch conflicts | None. No merge, rebase or history rewrite was performed. |

The pre-existing Deals work is **not** part of this remediation and was deliberately **not committed** here; it remains in the working tree exactly as it was. Only Prompt 34 files are in the new commit.

---

## 2. Initial Lighthouse baseline

No pre-change measurement was possible against the current build without a deploy, so the supplied PageSpeed report is the baseline reference:

| Metric | Supplied PSI (desktop) |
| :--- | ---: |
| Performance | 73 |
| Accessibility | 96 |
| Best Practices | 96 |
| SEO | 100 |
| FCP | 0.4 s |
| LCP | 1.8 s |
| TBT | 20 ms |
| CLS | **0.4** |
| Speed Index | 0.9 s |
| Network payload | 3,613 KiB |
| Agentic Browsing | 1/4 |

An intermediate local run (after the CLS shell fix and image generation, before the contrast/heading work) recorded desktop **89 / 87 / 100 / 100** with CLS **0.21**, and mobile **98 / 87 / 100 / 100** with CLS **0**. That is the only before/after pair measured with identical tooling and is reported as such — not as the original baseline.

---

## 3. Actual CLS causes

Two independent causes were found and fixed.

### 3.1 The crawler fallback was inside `#root` (primary)

`index.html` shipped a full `<main>` of semantic marketing content **inside `<div id="root">`**. React 19's `createRoot().render()` replaces container children at first commit, so the painted fallback was destroyed and replaced by the app shell — a whole-viewport layout change immediately after first paint.

- **Responsible component:** `index.html` static fallback + `index.tsx` mount.
- **Why it moved:** content that occupied the viewport was removed and different-height content inserted.
- **Fix:** the fallback now lives in `<noscript>` **outside** `#root`, so it never renders when JS is enabled, while remaining in the raw HTML for non-JS crawlers (its stated purpose).
- **Effect:** desktop CLS fell from 0.21 to 0.002 after this and the font fix.

Trade-off: the instant first paint from that static text is gone, so FCP now waits for the React bundle. Desktop FCP is 459 ms and mobile 1,472 ms — both within "good".

### 3.2 Webfont swap reflow (residual 0.21)

After the shell fix, Lighthouse still reported **1 layout shift, score 0.21**, on:

```
div.max-w-7xl > div.grid > div.lg:col-span-5   (hero media showcase column)
```

Inter loaded with `font-display: swap`, so fallback text metrics changed when the webfont arrived, resizing the `h1`, changing the hero row height, and moving the centred carousel column.

- **Fix:** a metric-matched local fallback in `index.css`:
  ```css
  @font-face { font-family:'Inter Fallback'; src:local('Arial');
    size-adjust:107.12%; ascent-override:90.44%; descent-override:22.43%; line-gap-override:0%; }
  body { font-family:'Inter','Inter Fallback',sans-serif; }
  ```
- **Effect:** CLS **0.21 → 0.002** desktop, **0** mobile. Remaining shift is 0.002 (`h1`), below the 0.1 threshold.

### 3.3 Font loading was silently broken by CSP

`index.html` used `<link rel="stylesheet" media="print" onload="this.media='all'">`. The enforced CSP has `script-src 'self'`, which blocks inline event handlers, so **the font stylesheet never applied** and the page permanently used fallback text. Replaced with a plain stylesheet link (preconnect retained). No inline handler remains in the built HTML.

### 3.4 Footer

The previously reported ~0.400 footer shift was **not reproduced** as an independent culprit in any of the nine runs; the only recorded shift was the hero grid, downstream of shell replacement and font metrics. The footer contains no dynamic images, embeds or async content, and its height is static. No footer-specific change was required; if a footer shift is seen on production after deploy, it should be re-measured there rather than assumed fixed.

### 3.5 Images and containers

Every product `<img>` already declared `width`/`height` and sat in `aspect-[4/3]` / `aspect-square` containers, so product grids were not shift sources. The hero carousel uses a fixed `aspect-[4/3]` box, which is why only its *position* (not size) shifted.

---

## 4. Image optimisation comparison

Master JPEGs were re-encoded with Pillow 11.3.0 (LANCZOS, WebP quality 78, method 6) at 480/960/1440 px widths. Originals are retained as `<img>` fallbacks.

| Image | JPEG | 480w | 960w | 1440w |
| :--- | ---: | ---: | ---: | ---: |
| curtain-fabric-album.jpg | 849 K | 19 K | 63 K | 179 K |
| curtain-fabric-album-2.jpg | 524 K | 22 K | 130 K | 373 K |
| factory-bhiwandi-production.jpg | 1,023 K | 34 K | 107 K | 215 K |
| hero-main-showcase.jpg | 1,023 K | 34 K | 107 K | 215 K |
| ring-swatch-set.jpg | 853 K | 23 K | 87 K | 208 K |
| ring-swatch-set-2.jpg | 681 K | 36 K | 147 K | 352 K |
| sample-cards-storyboard.jpg | 686 K | 20 K | 67 K | 149 K |
| sample-cards-storyboard-2.jpg | 431 K | 23 K | 95 K | 222 K |
| upholstery-swatch-book.jpg | 589 K | 19 K | 61 K | 128 K |
| upholstery-swatch-book-2.jpg | 442 K | 30 K | 104 K | 236 K |
| wallpaper-catalog-book.jpg | 305 K | 42 K | 147 K | 279 K |
| wallpaper-roll-display.jpg | 424 K | 61 K | 232 K | 436 K |
| waterfall-hanger.jpg | 647 K | 18 K | 54 K | 144 K |
| waterfall-hanger-2.jpg | 435 K | 22 K | 91 K | 233 K |
| **Total** | **8,920 K** | **410 K** | **1,499 K** | **3,371 K** |

- `srcset` + `sizes` added to the hero carousel, product carousel thumbnails, Gallery, FeaturedProducts, ProductsOverview, PortfolioPage, AboutPage and ManufacturingProcessPage.
- `loading="lazy"` now applies to every below-the-fold product/gallery image; only the active hero slide stays `eager` + `fetchpriority="high"`.
- The LCP preload was pointing at a WebP that the hero `<picture>` did not select. It now preloads `wallpaper-catalog-book-960.webp` with a matching `imagesrcset`/`imagesizes`; `scripts/prerender_routes.js` emits the same responsive preload per route.
- **Measured payload:** desktop total **322,572 B** (from 3,613 KiB reported); mobile **751,214 B**.

Note: 42 new WebP files grow `public/images` from 8.9 MB to 21 MB. The JPEG masters are kept deliberately so no product asset is lost and non-WebP fallback still works. Lighthouse still flags ~14 KiB of possible extra compression on the 480w hero variant (`image-delivery-insight` 0.5) — accepted as a quality/payload trade-off.

---

## 5. LCP and render-blocking

| Item | Result |
| :--- | :--- |
| LCP element | Hero `<picture>` image (wallpaper catalog format) |
| Desktop LCP | **763 ms** (target ≤ 2.5 s) |
| Mobile LCP | **1,472 ms** (target ≤ 2.5 s) |
| Preload | Matches the selected responsive candidate, single image only |
| Fonts | One plain stylesheet (no duplicate download, no inline handler) |
| Render-blocking | `render-blocking-insight` still reports the Google Fonts CSS (~301 ms) and the 8.2 kB app CSS |

The font request is intentionally render-blocking: making it async re-introduces the swap shift. It is preconnected and small. No other blocking scripts exist.

---

## 6. JavaScript and bundle comparison

| Bundle | Before | After |
| :--- | ---: | ---: |
| Main entry | 449.76 kB (113.81 kB gzip) | **426.92 kB (108.42 kB gzip)** |
| BlogHub | in main | 11.83 kB (4.08 kB gzip) |
| BlogPost | in main | 4.88 kB (1.59 kB gzip) |
| LegalPage | in main | 7.02 kB (2.47 kB gzip) |
| AdminDashboard | 71.57 kB | 71.58 kB (already split) |
| CSS | 45.05 kB | 44.89 kB |

`BlogHub`, `BlogPost` and `LegalPage` are now `React.lazy` routes inside a `Suspense` boundary in `App.tsx`. Homepage behaviour, RFQ submission, catalogue, portfolio, navigation and admin login are unchanged and all existing tests pass.

`unused-javascript` still estimates **55 KiB** wasted in the main chunk (52%). That is inherent to a single-page app whose router imports every public page; further splitting would require a route-level chunk strategy beyond this task's scope. `@google/genai` remains listed in `package.json` but has **zero imports** in the app, so it contributes nothing to the bundle; removing it requires a lockfile update and is left as a follow-up.

---

## 7. Accessibility corrections

Measured before → after: **87 → 100** on both form factors (three runs each).

| Audit | Finding | Fix |
| :--- | :--- | :--- |
| `color-contrast` | `bg-gold text-navy` CTAs at **2.44:1** (header quote button, hero quote button, contact submit) | Gold CTA text changed to white (**4.77:1**), applied consistently to every solid `bg-gold` control |
| `color-contrast` | Footer "Export & Domestic B2B Desk" `text-gray-400` on `white/5` over navy at **3.9:1** | `text-gray-300` |
| `color-contrast` | Logo mark `text-gold` on `bg-navy` at **2.44:1** | `text-gold-light` (7.15:1) |
| `color-contrast` | Gallery overlay label `text-gold` on navy gradient | `text-gold-light` |
| `heading-order` | `h1 → h3` in TrustBar ("Established in 2011") | Converted to styled `<p>` |
| `heading-order` | `h2 → h4` in homepage contact block | `h4` → `h3` |
| `select-name` | 5 contact-form selects had visible labels not programmatically associated | `aria-label` on Product Format, Batch Requirement, Destination Country |
| `label-content-name-mismatch` | Floating WhatsApp button's accessible name omitted the decorative "1" badge | Removed the fake unread badge (also removes a misleading UI claim) |

Brand palette, typography and all business copy are unchanged apart from CTA text colour. Keyboard focus styles, form labels and alt text were already present and were not altered.

---

## 8. Security header changes and compatibility

`vercel.json` changes:

| Header | Before | After |
| :--- | :--- | :--- |
| CSP | `default-src 'self'; script-src 'self'; …` | adds `object-src 'none'`, `frame-src 'none'`, `worker-src 'self'`, `manifest-src 'self'`; drops the unused `images.unsplash.com` origin |
| HSTS | `max-age=31536000; includeSubDomains` | `max-age=63072000` (no `includeSubDomains`/`preload`, since subdomain HTTPS readiness is unconfirmed) |
| Cache-Control | none for static media | `public, max-age=31536000, immutable` for `/assets/*` and `/images/*` |
| X-Frame-Options / COOP / Referrer-Policy / Permissions-Policy | present | unchanged |

Compatibility work done:

- The only inline event handler in the document (the font `onload`) was removed, so the enforced `script-src 'self'` no longer breaks typography.
- The built HTML contains **no inline `<script>` other than `application/ld+json`** and **no `on*=` attributes** (verified by grep on `dist/index.html`).
- React inline `style` attributes only require `style-src 'unsafe-inline'`, which is retained.
- Supabase connect/img origins retained; no wildcard origins added.
- `vercel.json` parses and has 5 header blocks.

**Not verified at runtime:** `vite preview` does not apply `vercel.json` headers, so the new CSP/HSTS/cache headers have not been exercised in a browser. They must be validated on a Vercel Preview deployment (or `vercel dev`) before production. No Trusted Types policy was added — existing DOM operations were not audited for compatibility.

---

## 9. Browser console errors

Lighthouse's `errors-in-console` audit passed in all six runs (no console errors recorded). The previously reported invalid-SVG-path symptom was **not reproduced**; no source SVG path was changed. If a console error reappears on the deployed origin, it is most likely origin-specific (404/asset or third-party) and should be captured from production DevTools rather than assumed fixed.

One latent error source was removed: the carousel rendered `<source srcSet="">` when an image had previously failed, producing an invalid candidate; it now omits the `<source>` in that state.

---

## 10. Agentic Browsing validation

Checked against Chrome's published ARD v0.91 rules (`entries` array, `urn:air:<publisher>:<namespace>:<name>` identifiers, `displayName`, `type`, exactly one of `url`/`data`) and the llms.txt audit rules (200 response at `/llms.txt`, single H1, Markdown).

| Audit | Before | After |
| :--- | :--- | :--- |
| Category | 1/4 (0.25) | **0.98** |
| `llms-txt` | fail | **1 — follows recommendations** |
| `ard-schema` | invalid manifest | **0.9 — valid**, with media-type warnings |
| `agent-accessibility-tree` | fail (select without name) | **1 — well-formed** |

`public/.well-known/ard.json` was rewritten from a custom non-schema document to a valid manifest with four `urn:air:samplinghub:…` entries, one location each, and 2–3 `representativeQueries`.

Remaining 0.9 warnings: `text/html` and `text/markdown` are not ARD "standard discovery" media types, so the audit suggests agent-specific types. Keeping `text/html` is the accurate description of the linked pages; inventing an agent-skill media type would misrepresent the resources. Conformance errors: none.

Discovery is available via `/.well-known/ard.json` and a new `<link rel="ard">` in the document head; `Agentmap:` was not added to `robots.txt`.

---

## 11. Desktop and mobile Lighthouse results

**Lighthouse 13.6.0 · Headless Chrome 157.0.8103.40 · simulated throttling · http://localhost:4173/ · 11 Nov 2026 22:23 IST · 3 runs per form factor, medians**

| Metric | Desktop | Mobile | Target |
| :--- | ---: | ---: | :--- |
| Performance | **100** | **100** | 90+ |
| Accessibility | **100** | **100** | 100 |
| Best Practices | **100** | **100** | 100 |
| SEO | **100** | **100** | maintain 100 |
| FCP | 459 ms | 1,472 ms | maintain good |
| LCP | 763 ms | 1,472 ms | ≤ 2.5 s |
| TBT | 0 ms | 60 ms | ≤ 200 ms |
| CLS | **0.002** | **0** | ≤ 0.10 |
| Speed Index | 517 ms | 1,472 ms | maintain good |
| Total bytes | 322,572 B | 751,214 B | — |

Form-factor detail: desktop runs were 100/100/100/100 three times; mobile likewise. CLS was 0.002/0.002/0.002 desktop and 0/0/0 mobile. Desktop TBT 0/0/0; mobile 60/56/118.7 ms. Desktop LCP 762.9/764.1/761.6 ms.

These are localhost scores. Production latency, CDN and Vercel header behaviour will differ; they must be re-measured on the Preview URL.

---

## 12. Test outputs

| Check | Command | Result |
| :--- | :--- | :--- |
| TypeScript | `npx tsc --noEmit` | **exit 0** |
| Production build | `npm run build` | **exit 0** — 1,626 modules, 20 routes + 404 prerendered |
| Content/SEO suite | `node scripts/test_content_accuracy_and_seo.js` | **121 passed, 0 failed** |
| Security acceptance | `npm test` (1/3) | **23 passed, 0 failed** |
| Deals unit | `npm test` (2/3) | **24 passed, 0 failed** |
| Deals handlers | `npm test` (3/3) | **28 passed, 0 failed** |
| Lighthouse desktop | 3 runs | 100 / 100 / 100 / 100 |
| Lighthouse mobile | 3 runs | 100 / 100 / 100 / 100 |
| Agentic Browsing | 1 run | 0.98 |

No test failed before or after these changes. The two legacy `.js`-resolution suites remain unrunnable (pre-existing), so they are neither claimed as passing nor counted above.

---

## 13. Files changed

**Configuration and shell:** `index.html`, `index.css`, `vercel.json`, `App.tsx`, `config/mediaAssets.ts`, `scripts/prerender_routes.js`, `public/.well-known/ard.json`, plus the new manifest `<link rel="ard">`.

**Components (image srcset/lazy, contrast, headings, labels):** `AboutPage`, `BlogCard`, `BlogHub`, `BlogPost`, `Contact`, `ExportMarketsPage`, `FeaturedProducts`, `Footer`, `Gallery`, `Header`, `Hero`, `LeadCaptureModal`, `ManufacturingProcessPage`, `NotFound`, `OutreachTemplates`, `PortfolioPage`, `ProductCurtain`, `ProductHanger`, `ProductMediaCarousel`, `ProductRingSwatch`, `ProductSampleCards`, `ProductUpholstery`, `ProductWallpaperCatalog`, `ProductWaterfall`, `ProductsOverview`, `TrustBar`, `WhatsAppFloatingCTA`, plus the gold-CTA colour on `AdminLaunchCenter` (admin-only, not part of the public page).

**Assets:** 42 new responsive WebP files in `public/images/`.

**Report:** this file.

The pre-existing Deals slice (`api/_lib/dealAgent.ts`, `events.ts`, `qualify.ts`, `store.ts`, `rfqs.ts`, `submit.ts`, `AdminDashboard.tsx`, `DealsActivityFeed.tsx`, migration, tests, docs) was **not** touched by this task and is **not** in this commit.

---

## 14. Remaining defects

1. **Unused JavaScript (~55 KiB)** — the SPA entry imports every public page. Route-level chunking is a follow-up.
2. **Render-blocking font CSS (~301 ms)** — deliberate, to avoid the swap shift. Self-hosting Inter with a preloaded WOFF2 would remove it.
3. **Image compression** — Lighthouse suggests ~14 KiB more from the 480w hero variant; quality was kept.
4. **ARD media-type warnings** — valid manifest, 0.9 instead of 1.0; resolving them would require types that misdescribe the linked HTML pages.
5. **`@google/genai`** — unused dependency still declared; no runtime or bundle impact.
6. **Fake "1" unread badge** — removed rather than restyled, because it implied a message count that does not exist.
7. **Desktop main chunk 426.92 kB** still exceeds the repository's own 300 kB guidance.

---

## 15. Unverified items

| Item | Status |
| :--- | :--- |
| Pre-change Lighthouse on this exact build | **NOT TESTED** — no baseline build was preserved; supplied PSI used instead |
| CSP/HSTS/cache headers at runtime | **NOT TESTED** — `vite preview` ignores `vercel.json`; needs Vercel Preview or `vercel dev` |
| Production Lighthouse after deploy | **NOT TESTED** — no deployment performed |
| Non-JS rendering of the `<noscript>` fallback | **NOT TESTED** in a browser with JS disabled; markup presence verified in `dist/index.html` |
| Production footer shift | **NOT REPRODUCED** locally; re-check on Preview |
| Trusted Types readiness | **NOT ASSESSED** — no policy enabled |
| Admin dashboard visual regressions | **NOT TESTED** — admin UI is unchanged except the shared CTA class; auth flow untouched |
| Legacy `.js` test suites | **PRE-EXISTING FAILURE** — not fixed, not counted |

---

## 16. Git status

- Branch: `fix/samplinghub-prompt34-performance-security`, one commit on top of `814ffdf`.
- Commit contains only the Prompt 34 files and the 42 generated images.
- Working tree still holds the pre-existing uncommitted Deals slice/docs/migration (unchanged by this task).
- No push, no merge, no rebase, no history rewrite, no production deploy.
- `main` and `origin/main` remain at `843dfb7`.

---

## 17. Production deployment confirmation

**No production deployment occurred.** No Vercel project was linked, no `vercel deploy` was run, no environment variable was read or written, and no Supabase or email credential was accessed. Production still serves the old `843dfb7` build while this branch awaits owner review.

---

## Final verdict

**A. PERFORMANCE REMEDIATION VERIFIED — READY FOR VERCEL PREVIEW.**

All four Lighthouse categories measure **100** on desktop and mobile locally, CLS is **0.002 / 0**, LCP is **763 ms / 1,472 ms**, payload fell from 3,613 KiB to **322 KB desktop**, the build and all 196 existing assertions pass, and Agentic Browsing improved from **1/4 to 0.98**.

Readiness is for a **Preview deployment only**. Header behaviour, production latency and the deployed-origin Agentic/console results remain unverified until that Preview exists.
