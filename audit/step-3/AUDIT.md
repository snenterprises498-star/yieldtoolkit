# YieldToolkit — Step 3 Self-Audit

**Scope:** Prompt 3 of 8 — Tools 2–5 (DRIP, Monthly Dividend Income, Portfolio Dividend Yield, Single Stock Dividend)  
**Audited artifact:** production static `dist/`; Node 22.23.4; Astro 7.5.1  
**Live surface:** homepage + Tools 1–5 only (**5 live / 10 Coming soon**)

## Verdict

All Prompt 3 acceptance gates pass. Tools 2–5 use the Step 1–2 Measured Ledger system, pure typed engines, shared controller/view binder, and shared form/result/article/chart primitives. SCHD was migrated to those same primitives and its full regression suite remains green. Tools 6–15 were not built.

## 1. Verification outputs

| Gate | Final result | Authoritative evidence |
|---|---:|---|
| Vitest | **6 files · 34/34 tests passed** | [`static-and-unit-gates.txt`](./static-and-unit-gates.txt) |
| Astro diagnostics | **63 files · 0 errors · 0 warnings · 0 hints** | [`static-and-unit-gates.txt`](./static-and-unit-gates.txt) |
| Strict TypeScript | **0 errors** (`npx tsc --noEmit`) | [`static-and-unit-gates.txt`](./static-and-unit-gates.txt); rechecked before final browser run |
| Production build | **Passed · 0 errors · exactly 6 static HTML pages** | [`static-and-unit-gates.txt`](./static-and-unit-gates.txt) |
| Full Playwright run | **20/20 passed in 1.7 min** | [`playwright-full.txt`](./playwright-full.txt) |
| Foundation carry-over | **6/6 passed** | Tests 1–6 in `playwright-full.txt`; [`foundation-browser-evidence.json`](./foundation-browser-evidence.json) |
| SCHD carry-over | **6/6 passed** | Tests 7–12 in `playwright-full.txt`; [`schd-browser-evidence.json`](./schd-browser-evidence.json) |
| Tools 2–5 browser suite | **8/8 passed** | Tests 13–20 in `playwright-full.txt`; [`tools-2-5-browser-evidence.json`](./tools-2-5-browser-evidence.json) |
| axe WCAG A/AA | **20 Step 3 scans · 0 violations**; **33 scans total** including SCHD and homepage/menus | Step 3 and carry-over browser evidence JSON |
| Responsive presentation | **24/24 Tool 2–5 viewport/theme states passed** | `responsive` in Step 3 browser evidence; [`screenshot-manifest.json`](./screenshot-manifest.json) |
| Mobile Lighthouse, 3 runs/route | **DRIP 100/100/100/100 · Monthly Income 100/100/100/100** on every run | [`lighthouse-summary.json`](./lighthouse-summary.json), [`lighthouse.log`](./lighthouse.log) |
| Live-link and scope crawl | **13/13 live internal targets valid · 10/10 deferred tools 404 · 0 orphan live tools** | [`scope-and-link-crawl.json`](./scope-and-link-crawl.json) |
| Restored Astro preview | **6/6 routes 200 · live recalc pass · 6-URL sitemap · 10 deferred tools 404** | [`live-preview-smoke.json`](./live-preview-smoke.json) |

Final browser command:

```bash
AUDIT_DIR=audit/step-3 npm run test:e2e -- --trace off
```

`--trace off` avoids writing full traces for tests that pass in the 2 GB audit container; Playwright failure screenshots remain enabled. Assertions, browser engine, and production build are unchanged.

## 2. Lighthouse scores

**Method:** Lighthouse 13.8.0, mobile emulation, standard `simulate` throttling, Playwright Chromium **headless shell 160.0.8195.19**, gzip static `dist/` server. Three runs per required route; every run scored 100 in all four categories, so the middle-TBT run is saved as the representative report.

| Route | Saved run | Performance | Accessibility | Best Practices | SEO | FCP / LCP / SI | TBT | CLS | Requests |
|---|---:|---:|---:|---:|---:|---|---:|---:|---:|
| `/drip-calculator/` | 3 | **100** | **100** | **100** | **100** | 0.9s / 0.9s / 0.9s | 70ms | **0** | 11 same-origin; 0 external |
| `/monthly-dividend-income-calculator/` | 3 | **100** | **100** | **100** | **100** | 0.9s / 0.9s / 0.9s | 30ms | **0** | 8 same-origin; 0 external |

Reports:

- DRIP: [`HTML`](./lighthouse-drip-calculator-mobile.report.html) · [`JSON`](./lighthouse-drip-calculator-mobile.report.json)
- Monthly Income: [`HTML`](./lighthouse-monthly-dividend-income-calculator-mobile.report.html) · [`JSON`](./lighthouse-monthly-dividend-income-calculator-mobile.report.json)

Across the three runs, DRIP TBT was 30 / 70 / 70ms and Monthly Income TBT was 0 / 50 / 30ms. Every run had 0.9s LCP and 0 CLS.

## 3. Acceptance audit

### Engines and exact arithmetic

| Tool | Required behavior | Verified result |
|---|---|---|
| **2 — DRIP** | Shares or $2,500-at-$25 investment mode; always compare DRIP/no-DRIP | Default modes produce the identical projection: **137.3246 shares · $5,592.18 DRIP · $5,072.24 no-DRIP including $1,000 cash · $519.94 advantage** |
| | Locked quarterly convention | Fixed-price `100sh / $25 / $1 DPS / 0% / 1y` → **104.060401 shares ±1e-6 · $2,601.51 ±$0.01**; each quarter uses current shares and current quarter price |
| | No-DRIP baseline | **$100.00 cash + $2,500.00 stock = $2,600.00**; DRIP extra value **$1.51** |
| | Defensive cases | 0% growth + $0 DPS stays exactly $2,500 with no fake growth; zero shares/investment returns finite zero trees; negative/empty active fields rejected; inactive mode field ignored; DPS 0 follows pure price growth |
| | Dual SVG comparison | Year 0–10 solid DRIP and dashed no-DRIP curves plus 11-row native table; no-DRIP includes shares + cash; no NaN/Infinity path data |
| **3 — Monthly Income** | Mode A formula `target × 12 ÷ (yield / 100)` | **$500 @ 4% = $150,000**; **$1,000 @ 6% = $200,000** |
| | Mode B reverse math | Default **$150,000 @ 4% = $500/month · $1,500/quarter · $6,000/year**; browser $200,000 @ 4% = $666.67/month · $8,000/year |
| | Yield guard | `0` shows exact inline **`Yield must be greater than 0`** and retains the last valid result |
| **4 — Portfolio Yield** | Current yield + cash flow | `$1,200 ÷ $30,000` → **4.00% · $100.00/month · $300.00/quarter average** |
| | Optional yield on cost | `$1,200 ÷ $35,000` → **3.428571% raw / 3.43% display** (within ±0.01); clearing cost hides YoC rows |
| | Optional months held | Entering 6 shows **$200/month period average** and **8.00% annualized pace** without changing the primary annual yield; default SSR hides all three period rows |
| | Benchmark and guards | Default reads **“at the top of the 3–4% common benchmark range”**; 2% reads below; 8% reads above; zero current value or supplied cost shows friendly inline errors |
| **5 — Single Stock** | Confirmed arithmetic | `$50 price / $2 annual DPS / $10,000` → **200 shares · 4.00% yield · $400/year · $100/quarter · $33.33/month average · $40/year per $1,000** |
| | Derived payout | Read-only quarterly DPS is always `annual DPS ÷ 4`: **$0.50** default, updating to **$1.00** at $4 annual DPS |
| | Live edit + guards | `$25 price / $4 DPS / $10,000` → **$1,600/year · $160/year per $1,000**; price 0 shows `Price must be greater than 0`; investment 0 safely returns $0 and 0 shares |

Unit-test allocation: **DRIP 7 · Monthly Income 5 · Portfolio Yield 5 · Single Stock 4 · SCHD carry-over 11 · chart carry-over 2 = 34**.

### Shared interaction contract

| Requirement | Evidence across Tools 2–5 |
|---|---|
| ~150ms instant recalculation | Each tool kept its old primary value synchronously with `aria-busy=true`, then updated after the 150ms debounce. Observed waits including polling: **DRIP 186ms · Monthly 181ms · Portfolio 181ms · Single Stock 184ms**. |
| Touched, friendly validation + last valid | Invalid edits expose inline `role=alert` text, `aria-invalid=true`, and a polite last-valid status while preserving the prior valid primary output and copy snapshot. Empty and malformed values never render NaN/Infinity. |
| Reset | All four restore every default, clear errors/mode state/derived values, restore the exact SSR primary result, and focus the first editable input. |
| Copy + fallback | Native Clipboard API text verified on every route with results, canonical URL, and exact `Educational only — not investment advice.` All four also pass selection-based fallback with Clipboard API absent and remove the temporary textarea. |
| Reuse, not per-tool duplication | Four thin lazy initializers call `initializeViewCalculator`; SCHD and Tools 2–5 share `ToolForm`, `NumberField`, `ToggleField`, `ResultCard`, `MetricSection`, `ResultBreakdown`, `ToolArticle`, `GrowthChart`, controller, parsing/validation/format utilities, and `tool.css`. |

### Self-audit fixes made before final gates

1. **Optional-row SSR/CSS:** visual review found author `display:flex` rules overriding the HTML `hidden` attribute. Added a global `[hidden] { display:none !important; }` guard and SSR `visibility` support in `ResultBreakdown`, so unused Portfolio period/YoC rows are absent visually and from the accessibility tree before and after hydration.
2. **Reset → Copy hit-target shift:** browser instrumentation proved that blurring the Reset-focused input ran a redundant render between `mousedown` and `mouseup`; hiding the Reset status moved Copy by 58px and cancelled the click. The shared controller now re-renders on blur only when a debounced recalculation is pending. Native Copy after Reset passes on all tools, and SCHD regression stays green.
3. **Copy timer race:** an in-flight older reset timer is now cleared before asynchronous clipboard work begins.
4. **Audit-harness determinism:** theme audits wait for `networkidle` before and after reload so lazy same-origin chunks are never aborted mid-navigation; long capture/axe loops have explicit resource-appropriate timeouts.

### SEO, content, privacy, and cluster graph

| Route | Exact document title | Words | FAQs | Required related links |
|---|---|---:|---:|---|
| `/drip-calculator/` | `DRIP Calculator — Dividend Reinvestment Growth \| YieldToolkit` | **598** | 5 | SCHD + home |
| `/monthly-dividend-income-calculator/` | `Monthly Dividend Income Calculator — Find Your Number \| YieldToolkit` | **639** | 5 | Portfolio Yield + Single Stock + home |
| `/portfolio-dividend-yield-calculator/` | `Portfolio Dividend Yield Calculator (Free Online) \| YieldToolkit` | **644** | 5 | Monthly Income + Single Stock + home |
| `/single-stock-dividend-calculator/` | `Single Stock Dividend Calculator — Yield & Income \| YieldToolkit` | **610** | 5 | Monthly Income + Portfolio Yield + home |

- Each page has **exactly one matching H1**, a unique meta description/canonical, genuine 400–800-word English editorial content, real formulas, a default worked-example ledger, and **5 plain-HTML `<details>` FAQs** with visible summaries.
- Every page contains visible static-data wording and literal `<!-- data last updated Dec 2026 -->`; there are no runtime market-data calls.
- Every page carries exact **`Educational only — not investment advice`**.
- **2↔1** is bidirectional; **3↔4↔5** are fully cross-linked. All related links return 200. Every live tool has 18–19 inbound links across the homepage, shell, and cluster; none is orphaned.
- XML sitemap contains exactly `/` and Tools 1–5. The homepage shows **5 live / 10 Coming soon**, with Single Stock live and featured.
- Step 1’s planned directory intentionally retains 17 hrefs for deferred tools/content pages; those are separate from the live cluster, absent from the XML sitemap, and verified 404 until their assigned prompts.
- All six built pages have **0 JSON-LD blocks**; structured data remains deferred to Step 7.
- Eight monitored Step 3 browser tests plus the preview/link crawls recorded **0 external requests · 0 failed requests · 0 console warnings/errors · 0 page errors**. Fonts/assets are same-origin; no accounts, uploads, analytics, ad scripts, or APIs.

### Responsive, chart, and accessibility checks

- Tools 2–5 at **320 / 768 / 1440px**, light and dark: `scrollWidth === innerWidth`, no visible overflowing elements (closed disclosures excluded correctly), **0 interactive targets below 44×44px**, including after opening every FAQ and DRIP’s data table.
- DRIP chart contrast: **7.96:1 / 5.64:1 light** and **8.92:1 / 8.62:1 dark**, both series above 3:1 non-text contrast; solid/dashed encoding does not rely on color alone.
- Step 3 axe coverage: each tool at 320 and 1440 in both themes with all disclosures open (**16 scans**) plus each tool’s invalid state at 320 (**4 scans**) = **20 scans, 0 violations**. Lighthouse Accessibility independently scored **100** on both required routes.
- All 57 saved PNG/JPEG captures were decoded and verified. The required 24 full-page images have exact viewport widths, distinct light/dark pixel means, byte sizes, dimensions, and SHA-256 hashes in [`screenshot-manifest.json`](./screenshot-manifest.json).

### Proof Tools 6–15 remain untouched

Exactly six HTML files exist in `dist/`, exactly six route source files exist under `src/pages/`, and only Tools 1–5 have `live: true`. None of the following has a source or `dist` route directory; every URL returns **404** in both the static audit server and restored Astro preview:

1. `/compound-interest-calculator/`
2. `/fire-calculator/`
3. `/safe-withdrawal-rate-calculator/`
4. `/dca-calculator/`
5. `/average-cost-calculator/`
6. `/dividend-nest-egg-calculator/`
7. `/401k-calculator/`
8. `/real-return-calculator/`
9. `/dividend-growth-calculator/`
10. `/capital-gains-calculator/`

Machine-readable proof: [`scope-and-link-crawl.json`](./scope-and-link-crawl.json) and [`live-preview-smoke.json`](./live-preview-smoke.json).

## 4. Screenshot inventory

Paths are relative to `audit/step-3/`. Dimensions and SHA-256 hashes are in `screenshot-manifest.json`.

### Required 24 full-page Tool 2–5 captures

**DRIP**
1. `drip-320-light-full.jpg`
2. `drip-320-dark-full.jpg`
3. `drip-768-light-full.jpg`
4. `drip-768-dark-full.jpg`
5. `drip-1440-light-full.jpg`
6. `drip-1440-dark-full.jpg`

**Monthly Income**
7. `monthly-income-320-light-full.jpg`
8. `monthly-income-320-dark-full.jpg`
9. `monthly-income-768-light-full.jpg`
10. `monthly-income-768-dark-full.jpg`
11. `monthly-income-1440-light-full.jpg`
12. `monthly-income-1440-dark-full.jpg`

**Portfolio Yield**
13. `portfolio-yield-320-light-full.jpg`
14. `portfolio-yield-320-dark-full.jpg`
15. `portfolio-yield-768-light-full.jpg`
16. `portfolio-yield-768-dark-full.jpg`
17. `portfolio-yield-1440-light-full.jpg`
18. `portfolio-yield-1440-dark-full.jpg`

**Single Stock**
19. `single-stock-320-light-full.jpg`
20. `single-stock-320-dark-full.jpg`
21. `single-stock-768-light-full.jpg`
22. `single-stock-768-dark-full.jpg`
23. `single-stock-1440-light-full.jpg`
24. `single-stock-1440-dark-full.jpg`

### Supporting Step 3 close-ups

- DRIP charts: `drip-chart-{320,768,1440}-{light,dark}.png` (6)
- Mobile validation: `drip-validation-320.png`, `monthly-income-validation-320.png`, `portfolio-yield-validation-320.png`, `single-stock-validation-320.png` (4)

### Carry-over regression captures

The same final full-browser run also regenerated 23 homepage/navigation/SCHD captures in this directory (8 homepage viewport/theme images, 2 navigation images, 6 SCHD full pages, 6 SCHD charts, and 1 SCHD validation image). Prior Step 1–2 authoritative evidence remains preserved in `audit/step-1/` and `audit/step-2/`.

## 5. Live preview

The final production preview is running with:

```bash
npm run preview -- --port 4321
```

It accepts the Arena preview host and serves all six routes on `0.0.0.0:4321`. Final preview smoke verified live recalculation on Tools 2–5, 320px non-overflow, exact homepage live/soon counts, six sitemap entries, ten deferred 404s, and zero runtime/network hygiene problems.
