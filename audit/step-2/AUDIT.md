# YieldToolkit — Step 2 Self-Audit

**Scope:** Prompt 2 of 8 — Calculator Engine + Hero Tool (SCHD)  
**Audited build:** static `dist/`, 11 Dec 2026  
**Production tool route:** `/schd-dividend-calculator/`

## Verdict

All Step 2 acceptance gates pass. Only the homepage and SCHD calculator are built. Tools 2–15 remain unbuilt and are presented as **Coming soon** / **Soon** on the homepage and in navigation.

## Verification outputs

| Gate | Result | Raw evidence |
|---|---:|---|
| Astro diagnostics | **31 files · 0 errors · 0 warnings · 0 hints** | [`verification.log`](./verification.log) |
| Strict TypeScript | **0 errors** (`npx tsc --noEmit`) | [`verification.log`](./verification.log) |
| Vitest | **2 files · 13/13 tests passed** | [`unit-tests.log`](./unit-tests.log) |
| Static production build | **Passed · exactly 2 HTML routes** | [`verification.log`](./verification.log) |
| Playwright | **12/12 tests passed** | [`playwright.log`](./playwright.log) |
| SCHD axe scans | **5 states · 0 violations** | [`browser-evidence.json`](./browser-evidence.json) |
| Homepage/menu axe scans | **8 states · 0 violations** | [`foundation-browser-evidence.json`](./foundation-browser-evidence.json) |
| Mobile Lighthouse, median of 3 | **100 Performance · 100 Accessibility · 100 Best Practices · 100 SEO** | [`lighthouse-summary.json`](./lighthouse-summary.json), [`HTML report`](./lighthouse-schd-mobile.report.html), [`JSON report`](./lighthouse-schd-mobile.report.json) |

## Lighthouse detail

Lighthouse 13.8.0, mobile emulation, standard `simulate` throttling (4× CPU slowdown, 150ms RTT, 1,638.4Kbps throughput), Chromium headless shell 160.0.8195.19. The matching headless-shell binary avoids full-Chromium UI/WebMCP trace contamination in this Linux container.

| Run | Performance | Accessibility | Best Practices | SEO | TBT | LCP |
|---|---:|---:|---:|---:|---:|---:|
| 1 | 100 | 100 | 100 | 100 | 63ms | 0.91s |
| **2 (saved median)** | **100** | **100** | **100** | **100** | **60ms** | **0.91s** |
| 3 | 100 | 100 | 100 | 100 | 80ms | 0.96s |

Saved median metrics: **FCP 0.9s · LCP 0.9s · Speed Index 0.9s · TBT 60ms · CLS 0**. Six same-origin requests; **0 external requests**.

## Acceptance evidence

| Requirement | Verified result | Evidence |
|---|---|---|
| Typed, pure, documented engine + shared utilities | `schd.ts` has no DOM/runtime API dependency; JSDoc formulas; shared `parse.ts`, `validation.ts`, `format.ts`; pure chart geometry in `chart.ts` | Unit tests + `src/lib/` |
| Current default income | **$112.00/year · $28.00/quarter · $9.33/month display** (raw monthly 9.333333…, tested within ±$0.01 of 9.3333) | `schd.test.ts`, browser default SSR |
| Corrected fixed-price quarterly DRIP | **104.060401 shares · $2,601.51**; each quarter uses current shares | Unit + browser UI (`104.0604`, `$2,601.51`, `$101.51` dividends) |
| Corrected default non-DRIP share value | **$5,619.69**; plus **$1,120.00** cash = **$6,739.69** including cash | Unit + SSR/worked example |
| Complete default DRIP example | **129.3840 shares · $7,270.98 portfolio · $1,286.70 reinvested · $144.91 final annual income** | Result card + worked example ledger |
| 6% dividend growth case | Year-10 DPS **$2.00575** (within ±$0.01 of $2.005); final annual income **$200.57** | `schd.test.ts` |
| Defensive edge handling | Zero shares return finite zero outputs; negatives and fractional years rejected; empty/malformed strings produce readable errors; pasted `$1,000.50`, `5%`, `.75` supported; all formatters sanitize non-finite values | `schd.test.ts`, `chart.test.ts` |
| Extreme `1e9` shares | Finite result tree; **$1,120,000,000.00** annual income and **$72,709,766,570.30** primary value; no NaN/Infinity or page overflow | Unit + 320px browser test |
| ~150ms auto-recalculation | Controller delay is 150ms; immediate snapshot retained `$7,270.98` with `aria-busy=true`, then updated (observed wait 197ms including test polling); 200 shares → `$14,541.95` | `browser-evidence.json` |
| DRIP switch | Instant mode update; fixed-price comparison switches primary `$2,601.51` ↔ `$2,500.00`; comparison rows/chart always retain both modes | Playwright interaction test |
| Touched-field validation + last-valid retention | `-5` shows “Enter a number greater than 0.”; empty shows “Enter the number of SCHD shares.”; invalid edits retain `$7,270.98` and announce last-valid status | Browser test + validation screenshot |
| Reset | Clears errors/timers, restores all seven defaults including DRIP ON, restores `$7,270.98`, and focuses first input | `browser-evidence.json` |
| Copy + fallback | Async clipboard verified (659-character summary with results, URL, and exact disclaimer); legacy fallback succeeds when Clipboard API is absent and removes temporary textarea | Playwright tests 9–10 |
| Reusable components | `ToolLayout`, accessible `NumberField`, generic `ResultCard`, `GrowthChart`, and typed `attachToolController` are tool-agnostic | `src/components/`, `src/layouts/`, `src/scripts/` |
| Dual-curve chart + table | Dependency-free inline SVG; Year 0–10 = 11 table rows; solid/dashed encoding; exact endpoints `$7,270.98` / `$5,619.69`; responsive at 320/768/1440 in light/dark | 6 chart screenshots + browser geometry assertions |
| Chart contrast | Light: **7.96:1 / 5.64:1**; dark: **8.92:1 / 8.62:1** (both exceed 3:1 non-text contrast) | `responsiveAndCharts` in browser evidence |
| Static data note + no API | Literal `<!-- data last updated Dec 2026 -->` plus visible static-defaults note; zero quote/API requests | Built HTML + network monitor |
| SEO and content | Exact title **SCHD Dividend Calculator — Free DRIP Tool \| YieldToolkit**; canonical URL; one keyword H1; meta description; **553 lower-article words**; complete default example; **5 visible native-HTML FAQs**; exact disclaimer | Playwright content test |
| Homepage links / step discipline | SCHD live in hero and directory; **1 live + 14 Coming soon**; desktop/mobile menus show live/Soon; only `/index.html` and `/schd-dividend-calculator/index.html` built; JSON-LD absent until Step 7 | Foundation discipline test + homepage/menu captures |
| Theme + foundation carry-over | System default, OS-follow until manual choice, `localStorage` persistence, self-hosted Fontsource Latin WOFF2, full navigation/footer contracts | Foundation Playwright tests 1–5 |
| Responsive + touch targets | SCHD at **320 / 768 / 1440** in both themes and homepage through 1920: document width equals viewport, no overflowing elements, **0 targets below 44px** | Both browser evidence JSON files |
| Runtime network / console hygiene | **0 external requests · 0 failed requests · 0 console warnings/errors · 0 page errors**; no ad scripts | Both browser suites + Lighthouse |
| Restored live preview | Port **4321** serves `/` and SCHD with 200; `/drip-calculator/` returns 404; live recalculation and two-URL sitemap verified | [`live-preview-smoke.json`](./live-preview-smoke.json) |

## Screenshot inventory

All paths below are relative to `audit/step-2/`.

### Homepage and navigation

1. `homepage-1440-light.png` — desktop homepage with SCHD live and 14 Coming soon entries.
2. `homepage-320-light.png` — 320px homepage.
3. `tools-dropdown-1440.png` — desktop Tools menu live/Soon states.
4. `mobile-menu-320.png` — open mobile navigation live/Soon states.

### Full SCHD pages

5. `schd-320-light-full.png`
6. `schd-320-dark-full.png`
7. `schd-768-light-full.png`
8. `schd-768-dark-full.png`
9. `schd-1440-light-full.png`
10. `schd-1440-dark-full.png`

### Chart close-ups

11. `schd-chart-320-light.png`
12. `schd-chart-320-dark.png`
13. `schd-chart-768-light.png`
14. `schd-chart-768-dark.png`
15. `schd-chart-1440-light.png`
16. `schd-chart-1440-dark.png`

### Validation state

17. `schd-validation-320-light.png` — negative share input, accessible error border, and inline message.
