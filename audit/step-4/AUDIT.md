# YieldToolkit — Step 4 Self-Audit

**Scope:** Prompt 4 of 8 — Tools 6–10 (Compound Interest, FIRE, Safe Withdrawal Rate, DCA, Average Cost)  
**Audited artifact:** production static `dist/`; Astro 7.5.1; Node 22.23.4; Playwright 1.66 / Chromium 160; Lighthouse 13.8.0  
**Live surface:** homepage + Tools 1–10 (**10 featured live / 5 Coming soon**); exactly 11 static HTML routes

## Verdict

Step 4 acceptance gates pass. The five new tools are implemented with typed pure engines, SSR result views, lazy client hydration, article/formula/FAQ content, accessible interactive results, and shared design-system components. The six-route Step 3 carry-over and all earlier calculators remain green. Tools 11–15 and the reserved content pages remain outside this step's implementation scope.

## 1. Verification outputs

| Gate | Final result | Authoritative evidence |
|---|---:|---|
| Vitest | **11 files · 60/60 tests passed** | [`static-and-unit-gates.txt`](./static-and-unit-gates.txt) |
| Astro diagnostics | **93 files · 0 errors · 0 warnings · 0 hints** | [`static-and-unit-gates.txt`](./static-and-unit-gates.txt) |
| Strict TypeScript | **0 errors** (`npx tsc --noEmit`) | [`static-and-unit-gates.txt`](./static-and-unit-gates.txt); rechecked before full Playwright run |
| Production build | **Passed · exactly 11 static pages** | [`static-and-unit-gates.txt`](./static-and-unit-gates.txt) |
| Full Playwright run | **29/29 passed**; includes foundation, SCHD, Tools 2–5, and Tools 6–10 | [`playwright-output.txt`](./playwright-output.txt) |
| Responsive layouts | **30/30 Tool 6–10 viewport/theme states passed** at 320 / 768 / 1440px, light and dark | [`tools-6-10-browser-evidence.json`](./tools-6-10-browser-evidence.json), `responsive` |
| axe WCAG A/AA | **26 scans · 0 violations** (5 tools × 4 expanded states, 5 validation states, plus Average Cost dynamic blank row) | [`tools-6-10-browser-evidence.json`](./tools-6-10-browser-evidence.json), `axe` |
| Runtime hygiene | **0 external requests · 0 console problems · 0 failed requests** across 10 monitored browser tests | `network` in [`tools-6-10-browser-evidence.json`](./tools-6-10-browser-evidence.json) |
| Sitemap/scope/link crawl | **11 live sitemap URLs; 23 unique internal targets; 11 valid live targets; 12 intentional reserved 404s; 0 unexpected targets** | [`scope-and-link-crawl.json`](./scope-and-link-crawl.json) |
| Final preview smoke | **11/11 live routes HTTP 200; 320px overflow-free; 5 deferred tools 404; no browser/network errors** | [`live-preview-smoke.json`](./live-preview-smoke.json) |
| Mobile Lighthouse | **3 runs each** for Compound Interest and FIRE; all Accessibility / Best Practices / SEO scores **100**, Performance minimum **94** | [`lighthouse-summary.json`](./lighthouse-summary.json), [`lighthouse.log`](./lighthouse.log) |
| Captures | **30 required full-page Tool 6–10 captures** plus chart/table/validation and carry-over captures; **112 images decoded, dimensioned, and SHA-256 inventoried** | [`screenshot-manifest.json`](./screenshot-manifest.json) |

Commands used for the final static and browser gates:

```bash
npm run test
npm run check
npx tsc --noEmit
npm run build
AUDIT_DIR=audit/step-4 npm run test:e2e -- --trace off
```

The test suite ran serially to stay within the 2 GB browser-audit environment. The axe harness reuses one browser page, switches theme in-page, and waits for lazy calculator hydration before route changes; it does not filter `ERR_ABORTED` or browser failures. The final recorded network arrays are empty.

## 2. Lighthouse

**Method:** Lighthouse 13.8.0, mobile emulation and Lighthouse's default simulated mobile throttling, Playwright `chrome-headless-shell` 160.0.8195.19, production static preview at `127.0.0.1:4321`. Three runs per route; the median Performance run is saved as the representative standalone report.

| Route | Representative run | Performance | Accessibility | Best Practices | SEO | FCP / LCP / SI | TBT | CLS | Requests |
|---|---:|---:|---:|---:|---:|---|---:|---:|---:|
| `/compound-interest-calculator/` | 1 (median; tied) | **96** | **100** | **100** | **100** | 0.9s / 0.9s / 0.9s | 210ms | **0** | 10 same-origin; 0 external |
| `/fire-calculator/` | 2 (median) | **100** | **100** | **100** | **100** | 0.9s / 0.9s / 0.9s | 80ms | **0** | 10 same-origin; 0 external |

All three Compound runs scored 94–96 Performance; all three FIRE runs scored 96–100. These are the actual three-run results, not a best-run-only claim.

Reports:

- Compound Interest: [`HTML`](./lighthouse-compound-interest-calculator-mobile.report.html) · [`JSON`](./lighthouse-compound-interest-calculator-mobile.report.json)
- FIRE: [`HTML`](./lighthouse-fire-calculator-mobile.report.html) · [`JSON`](./lighthouse-fire-calculator-mobile.report.json)
- Full three-run metrics: [`lighthouse-summary.json`](./lighthouse-summary.json)

## 3. Acceptance audit

### Engine behavior and key anchors

| Tool | Verified exact behavior |
|---|---|
| **6 — Compound Interest** | Default **$20,096.61**; annual compounding **$19,671.51**; $500/month for 10 years gives **$106,639.02** from **$70,000 contributions + $36,639.02 interest**; quarterly plus $500/month gives **$105,867.17** with **$1,500 per period**. Zero-return result **$70,000**; zero years **$10,000**. Frequency conversion, debounce, Reset, Copy, input guards, and finite outputs verified. |
| **7 — FIRE** | **$1,000,000** target; **10.00%** progress; reaches target in **171 months (14y 3m)** at **$1,000,499.54**. Principal + deposits **$527,500**, modeled growth **$472,999.54**. First milestone months: **25% 43 / 50% 97 / 75% 138 / 100% 171**. Already funded returns `0 months — FIRE achieved`; zero-return case **360 months**; unreachable case safely reports `Not reached within 100 years`. |
| **8 — Safe Withdrawal Rate** | Default first-year withdrawal **$40,000/year ($3,333.33/month)**; Year 2 **$41,000**; Year 30 withdrawal **$81,856.30**; final balance **$2,710,310.63**; `Corpus lasts 30 years ✓`; schedule has exactly **30 rows**. At 100% withdrawal rate: Year 1 ends **$70,000**, depletion is reported in Year 2, and final balance is **$0**. |
| **9 — DCA** | Default **$260,463.33** on **$120,000 invested**, gains **$140,463.33**. $100/month for 10 years: **$17,308.48**. Weekly 1-year with $1,000 start: **$27,985.32** on **$27,000**; biweekly 1-year: **$13,447.07** on **$13,000**. Zero-return default duration: **$121,000**; zero years: **$1,000**. |
| **10 — Average Cost** | Default lots total **15 shares / $800 cost / $53.3333 per share ($53.33 display)**. At $55, exact unrealized gain is **$25 / 3.125%**, formatted **3.13%**. Adding a 7-share $40 lot yields **$49.0909**; removing the 5-share $60 lot leaves non-contiguous keys and **17 shares / $780 / $45.8824**. One-lot blank-price state hides all market-value rows; at $50, default loss is **-$50 / -6.25%**. |

All five engines have finite-safe guards and typed validation. Unit suite allocation: **Compound 6 · FIRE 5 · SWR 5 · DCA 5 · Average Cost 5 · carry-over/chart tests 34 = 60**.

### Shared interaction, data, and content contracts

- Each tool recalculates on the shared debounce, preserves the previous valid result during inline errors, and has verified Reset and complete plain-language Copy behavior.
- All five use the shared `ToolFormController`, view-model binder, form/result/article/chart primitives, typed parsing and validation, and route-specific lazy initialization. Calculator content remains server-rendered and available before client hydration.
- Average Cost purchase lots add, remove, validate, and retain stable non-contiguous keys safely. Clipboard fallback was tested with the async Clipboard API unavailable; its temporary selection textarea is removed on all five routes.
- Each new page has a unique title and matching H1, **5 native FAQ disclosures**, **702–743 article words**, a worked default/example, formula explanation, related links, educational notice where applicable, and static-data date wording. Exact page title/H1/content word counts and inbound cluster links are recorded in `contentAndCluster` in the browser evidence.
- The cross-tool graph is reciprocal: Compound ↔ DCA, FIRE ↔ Safe Withdrawal, and Average Cost ↔ Single Stock. Tools 1–5 cluster links remain intact.
- Homepage contains **10 featured live tools and 5 Coming soon**. Sitemap has exactly **11 URLs** (home + Tools 1–10); all ten calculator routes are reachable from the homepage.

### Responsive, chart, and accessibility review

- Every Tool 6–10 route was tested at **320 / 768 / 1440px**, in both light and dark themes. All 30 combinations passed page overflow, visible-element bounds, and target-size checks; the 320px Average Cost ledger/formula wrap is verified in the final capture set.
- Five pages × two widths (320 and 1440) × two themes, expanded FAQs and chart tables = **20 axe scans**; five dark mobile invalid-field states plus Average Cost's added blank lot = **6 more scans**. Total: **26 scans / 0 WCAG A/AA violations**.
- Chart geometry and contrast, expanded schedule tables, inline validation, dynamic lot errors, and full-page images are included in the browser evidence and captures.

### Link, scope, privacy, and static-output audit

- The production output contains exactly **11 HTML routes**. The sitemap lists `/` and Tools 1–10 only.
- All **11 live routes return 200** and hydrate their calculator. All live pages passed a 320px smoke check with no horizontal overflow.
- Tools 11–15 remain deferred and each returns **404**: Dividend Nest Egg, 401(k), Real Return, Dividend Growth, and Capital Gains. The seven reserved footer/content destinations (About, Contact, Privacy Policy, Terms & Disclaimer, FAQ, and two Guides) also remain intentionally unbuilt in this step. These are recorded as reserved/expected 404s, not broken live calculator links.
- Across 23 unique internal anchor targets, **11 live destinations return 200**, 12 planned destinations return their expected 404, and there are **0 unexpected targets**. No external runtime requests, browser console problems, page errors, or failed requests were observed.
- The calculator assumptions are static browser-side illustrations; no account, upload, analytics, advertisement, quote, or distribution API was introduced. Structured data remains deferred to Step 7.

Machine-readable crawl and preview proof: [`scope-and-link-crawl.json`](./scope-and-link-crawl.json) · [`live-preview-smoke.json`](./live-preview-smoke.json).

## 4. Screenshot inventory

All files are relative to `audit/step-4/`; exact byte sizes, dimensions, formats, and SHA-256 hashes are stored in [`screenshot-manifest.json`](./screenshot-manifest.json). All **112 PNG/JPEG captures** in the directory were decoded successfully.

The 30 required full-page captures are six per tool: `{tool}-{320,768,1440}-{light,dark}-full.jpg`, for `compound-interest`, `fire`, `safe-withdrawal`, `dca`, and `average-cost`. Supporting artifacts include four mobile/chart captures per charted tool (320 and 1440 light/dark), Safe Withdrawal schedule-table captures, Average Cost's three-lot close-up, and one mobile inline-validation capture per route plus its dynamic blank-lot state. Carry-over homepage, SCHD, DRIP, Monthly Income, Portfolio Yield, and Single Stock captures were also regenerated by the complete browser run.

## 5. Live preview and handoff

The production preview is running at `0.0.0.0:4321` (`npm run preview -- --port 4321`) and serves the rebuilt static output. Final smoke evidence checks all 11 routes, 5 deferred-tool 404s, 11 sitemap entries, mobile layout, and browser/network hygiene. The task is complete for Step 4; Tools 11–15 remain untouched pending their assigned prompt.
