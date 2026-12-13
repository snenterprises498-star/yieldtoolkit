# YieldToolkit

Static Astro site for [yieldtoolkit.com](https://yieldtoolkit.com): 16 browser-only dividend and investing calculators, seven editorial/trust pages, and a complete homepage. English, USD by default, light/dark themes, self-hosted fonts, and no runtime backend or external APIs.

> **Project status:** Step 8 recorded the original 15-calculator, 23-URL baseline and its QA evidence. The current source adds a 16th browser-only tool at `/dividend-calculator/`, with a 24-URL sitemap, five binding formula cases, and a 1,400–1,700-word guide. This addition is locally implemented and is not deployed until separately pushed. No analytics or ad-serving code is active; verification and publisher IDs remain explicit launch placeholders.

## Live calculator routes

| # | Tool | Route |
|---:|---|---|
| 1 | SCHD Dividend Calculator | `/schd-dividend-calculator/` |
| 2 | DRIP Calculator | `/drip-calculator/` |
| 3 | Monthly Dividend Income Calculator | `/monthly-dividend-income-calculator/` |
| 4 | Portfolio Dividend Yield Calculator | `/portfolio-dividend-yield-calculator/` |
| 5 | Single Stock Dividend Calculator | `/single-stock-dividend-calculator/` |
| 6 | Compound Interest Calculator | `/compound-interest-calculator/` |
| 7 | FIRE Calculator | `/fire-calculator/` |
| 8 | Safe Withdrawal Rate Calculator | `/safe-withdrawal-rate-calculator/` |
| 9 | DCA Calculator | `/dca-calculator/` |
| 10 | Average Cost Calculator | `/average-cost-calculator/` |
| 11 | Dividend Nest Egg Calculator | `/dividend-nest-egg-calculator/` |
| 12 | 401(k) Calculator | `/401k-calculator/` |
| 13 | Real Return Calculator | `/real-return-calculator/` |
| 14 | Dividend Growth Calculator | `/dividend-growth-calculator/` |
| 15 | Capital Gains Calculator | `/capital-gains-calculator/` |
| 16 | Dividend Calculator | `/dividend-calculator/` |

## Stack

- **Astro 7** (`output: 'static'`) + strict **TypeScript**
- Pure, typed calculator engines tested with **Vitest**
- Shared controller, view-model binder, form/result/article primitives, and lazy per-route client initializers
- **Newsreader Variable** + **Inter Variable**, self-hosted through Fontsource
- Inline SVG icons, wordmark, illustrations, and dependency-free responsive growth charts
- Native HTML disclosures + small TypeScript enhancements (no UI framework runtime)
- **Playwright + axe-core** browser audits and **Lighthouse 13**

See [`design.md`](./design.md) for all three design directions, the selected **Measured Ledger** system, component contracts, tokens, and accessibility rules.

## Requirements

- Node.js **22.23.4+** (`.nvmrc` pins `22.23.4`)
- npm 10+

```bash
nvm use        # if using nvm
npm ci
npx playwright install chromium
```

## Commands

```bash
npm run dev       # local dev server on 0.0.0.0:4321
npm run check     # Astro diagnostics
npx tsc --noEmit  # strict TypeScript check for source, tests, and config
npm run test      # Vitest unit tests for calculator/chart engines
npm run build     # production static site in dist/
npm run preview -- --port 4321  # serve dist/ on 0.0.0.0:4321
npm run test:e2e  # Playwright + axe audits (reuses preview on :4321 or starts it)
```

Astro telemetry is disabled in npm scripts. Playwright always tests the production build rather than the dev server. On memory-constrained containers, `npm run test:e2e -- --trace off` avoids recording traces that would be discarded for passing tests; failure screenshots remain enabled.

## Calculator architecture and static defaults

Pure engines and tests live in `src/lib/calculators/`. Each `*-view.ts` maps engine output to display strings, conditional rows, copy text, and optional chart data. `src/scripts/view-calculator.ts` binds that contract to SSR markup through the shared `ToolFormController`; `tool-page.ts` lazy-loads only the active tool’s initializer.

All assumptions are static educational illustrations marked `data last updated Dec 2026`. No quote, ticker, distribution, analytics, or advertising API is called.

| Tool | Default model | Verified default output |
|---|---|---|
| **SCHD** | 100 shares, $34.50 price, $1.12 annual DPS, 5% price growth, 0% DPS growth, 10 years, DRIP on | $112/year now; 129.3840 shares and $7,270.98 with DRIP; $5,619.69 shares + $1,120 cash without DRIP |
| **DRIP** | 100 shares (or $2,500 investment mode), $25 price, $1 annual DPS, 5% price growth, 10 years | 137.3246 shares; $5,592.18 DRIP vs $5,072.24 shares + cash; $519.94 extra value |
| **Monthly Income** | $500/month target at 4%; reverse mode starts at $150,000 | $150,000 required; reverse mode gives $500/month and $6,000/year |
| **Portfolio Yield** | $1,200 annual dividends, $30,000 value, optional $35,000 cost and months held | 4.00% current yield; $100/month; 3.43% yield on cost; plain-English 3–4% benchmark context |
| **Single Stock** | $50 price, $2 annual DPS, $10,000 investment, auto quarterly DPS | 200 shares; 4.00% yield; $400/year, $100/quarter, $33.33/month average; **$40/year per $1,000** |
| **Compound Interest** | $10,000 initial, $0 monthly contribution, 7% annual return, 10 years, monthly compounding | **$20,096.61** projected value. Optional $500/month scenario: $106,639.02 projected value; $70,000 contributions; $36,639.02 growth |
| **FIRE** | $40,000 annual spending, $100,000 invested, $2,500/month savings, 7% return, 4% withdrawal rate | $1,000,000 target; **171 months (14y 3m)**; $1,000,499.54 at crossing |
| **Safe Withdrawal Rate** | $1,000,000 portfolio, 4% initial withdrawal, 2.5% inflation, 6% return, 30 years | $40,000 first-year withdrawal; projected final balance **$2,710,310.63** |
| **DCA** | $0 starting balance, $500/month, 7% annual return, 20 years, monthly deposits at period end | **$260,463.33** projected value; $120,000 invested; $140,463.33 growth |
| **Average Cost** | 10 shares at $50 plus 5 shares at $60; current price $55 | 15 shares; $800 cost basis; **$53.3333/share** average; $25.00 unrealized gain |
| **Dividend Nest Egg** | $500,000 portfolio at 4% yield; income mode defaults to $500/month | **$20,000/year** or $1,666.67/month; $500/month goal needs $150,000 at 4% |
| **401(k)** | $50,000 current balance, $80,000 salary, 10% employee contribution, 5% match, 7% growth, 20 years | **$685,430.13** projected; static annual-limit note directs users to verify against IRS.gov for current year |
| **Real Return** | 8% nominal return, 3% inflation, $100,000 starting value | **4.8544%** Fisher-adjusted real return; $160,644.30 in today’s purchasing power and $215,892.50 nominal value |
| **Dividend Growth** | $1.12 DPS, 4% starting yield, 5% annual dividend growth, 10 years | $200.57 annual income for 100 shares; $2.0057 future DPS; $1,476.25 cumulative payouts |
| **Capital Gains** | $30 buy, $45 sell, 100 shares, 2 years | **$1,500 gain**, 50.00% total return, 22.4745% CAGR (price-only, before costs/taxes) |

DRIP conventions are shared with SCHD: each quarter reinvests the **current** share count’s dividend at that quarter’s price; new fractional shares earn dividends from the next quarter; price growth compounds annually; no-DRIP payouts accumulate as non-interest-bearing cash. Tool 2’s comparison chart and table include both share value and cash in the no-DRIP curve.

## Mobile Lighthouse audit

Serve the production `dist/` build, then run Lighthouse with mobile defaults and simulated throttling:

```bash
mkdir -p audit/step-3
npx lighthouse http://127.0.0.1:4321/drip-calculator/ \
  --only-categories=performance,accessibility,best-practices,seo \
  --throttling-method=simulate \
  --output=html --output=json \
  --output-path=./audit/step-3/lighthouse-drip-mobile \
  --chrome-flags="--headless --no-sandbox --disable-dev-shm-usage"
```

In Linux containers using Playwright’s Chromium 160+, point `CHROME_PATH` to Playwright’s **chrome-headless-shell** binary rather than full Chromium so browser UI processes do not contaminate the CPU-idle trace:

```bash
export CHROME_PATH="$(find "$HOME/.cache/ms-playwright" -type f -name chrome-headless-shell | head -1)"
```

Audit evidence is preserved by step:

- [`audit/step-1/`](./audit/step-1/) — foundation, navigation, homepage, and design-system evidence
- [`audit/step-2/`](./audit/step-2/) — SCHD engine and hero-tool evidence
- [`audit/step-3/`](./audit/step-3/) — Tools 2–5 unit/build/browser logs, 57 verified captures, link/scope crawl, and mobile Lighthouse reports
- [`audit/step-4/`](./audit/step-4/) — Tools 6–10 acceptance audit, unit/full-browser gates, responsive captures, scope/smoke crawl, and mobile Lighthouse reports for Compound Interest and FIRE
- [`audit/step-5/`](./audit/step-5/) — Tools 11–15 responsive/theme screenshots (30 full-page captures), browser and axe evidence, `summary.json`, route smoke JSON, combined Playwright output, and mobile Lighthouse reports (401(k): Performance 98, Accessibility 100, SEO 100; Capital Gains: Performance 96, Accessibility 100, SEO 100). Full combined browser run recorded one 180-second axe timeout under cumulative load; the complete Tools 6–10 suite was rerun separately and passed 9/9.
- [`audit/step-6/`](./audit/step-6/) — all 23 routes and 529 internal links smoke-checked; all 15 calculator article counts; 48 requested homepage/content-page captures; 32 axe scans; zero external requests, console problems, or failed requests; final 42/42 Playwright run; Lighthouse JSON reports for About and the SCHD guide; see [`summary.md`](./audit/step-6/summary.md).
- [`audit/step-7/`](./audit/step-7/) — SEO metadata audit for all 23 canonical routes, structured-data parsing and visible-FAQ parity, sitemap/robots/ads.txt checks, reserved-ad slot captures, route/404 smoke, runtime network evidence, three Lighthouse audits, and the 46-case E2E coverage record; see [`summary.md`](./audit/step-7/summary.md).
- [`audit/step-8/`](./audit/step-8/) — final QA sprint: independent formula cross-checks, 75-case all-tool edge sweep, 23×6 responsive sweep, 1,622 internal-link occurrences / 23 route targets, final mobile/desktop Lighthouse JSON, bundle/page-weight metrics, rendered content review, and checklist evidence; see [`QA-REPORT.md`](./QA-REPORT.md).

## Launch checklist (replace after domain purchase / approval)

| Placeholder or action | Replace with / do |
|---|---|
| Google Search Console | Replace `REPLACE-WITH-GSC-TOKEN` in the shared head with the verified domain token. |
| Bing Webmaster Tools | Replace `REPLACE-WITH-BING-TOKEN` in the shared head with the verified domain token. |
| AdSense publisher ID and monetization | Replace `REPLACE-WITH-ADSENSE-PUBLISHER-ID` in `public/ads.txt` and the sample `pub-0000000000000000` publisher ID with the approved account value. Apply only after the site has compliant traffic and AdSense approval; review policy/privacy requirements before enabling any ad code. |
| GA4 | After approval and privacy-policy update, replace the GA4 head comment with the approved `gtag.js` implementation. No GA4 script/request is active now. |
| Contact email | Confirm `hello@yieldtoolkit.com`; if changed, replace it in the Contact route and its `REPLACE-AFTER-DOMAIN-PURCHASE` code comment. |
| Domain purchase and Cloudflare DNS / Pages | Purchase the domain, then point it to Cloudflare Pages. Configure apex and `www` records/redirect and verify TLS. Create a least-privilege Cloudflare API token only if DNS automation needs one; store it in the provider secret store (never commit it). Confirm the canonical host, sitemap, and robots URLs. |

## Cloudflare Pages deployment

1. Connect the repository in **Cloudflare Pages → Create a project**.
2. Framework preset: **Astro** (or None with the settings below).
3. Build command: **`npm run build`**
4. Build output directory: **`dist`**
5. Root directory: repository root.
6. Set environment variable **`NODE_VERSION=22.23.4`** for Production and Preview.

No server functions, environment secrets, or build-time data API are required. `public/_headers` supplies conservative security and immutable hashed-asset caching headers on Cloudflare Pages.

## Project structure

```text
src/
  components/     Shell, ToolLayout primitives, fields, results, article, GrowthChart
  data/site.ts    Source of truth for all 16 tools, live status, guides, and URLs
  layouts/        BaseLayout and reusable ToolLayout
  lib/            Pure calculator/chart engines, views, parsing, validation, formatting
  pages/          Homepage + Tools 1–16 + seven content routes + branded 404 (24 canonical URLs)
  scripts/        Theme, generic controller/view binder, lazy initializers, SVG hydration
  styles/         Primitive/semantic tokens, global rules, shared tool/article styles
public/           Favicons, web manifest, 1200×630 OG card, sitemap.xml, robots.txt, ads.txt, Cloudflare headers
tests/            Foundation + Tools 1–16 unit and Playwright/axe browser audits
audit/            Step-scoped logs, JSON evidence, screenshots, and Lighthouse reports
```

## SEO and privacy implementation notes

- `BaseLayout.astro` owns canonical URLs, metadata, verification placeholders, Open Graph/Twitter tags, and safe JSON-LD serialization. Structured data is generated from the same FAQ data rendered on tool and FAQ pages.
- `public/sitemap.xml` is the canonical 24-URL sitemap; all page URLs use trailing slashes, matching canonical links and internal navigation.
- `AdSlot.astro` reserves normal-flow layout space only. It contains no ad-serving script or network request. Dashed labels appear only in development preview; production retains the reserved dimensions.
- Replace only the explicit launch placeholders in the launch checklist. Do not activate analytics or advertising until account approval, privacy disclosures, and any required user controls are ready.
- Reuse the existing `ToolLayout`, form/result primitives, `ToolArticle`, `GrowthChart`, and calculator engines; use semantic design tokens and keep all calculations in-browser.
