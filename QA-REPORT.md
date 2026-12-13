# YieldToolkit — Final QA Report

**Date:** 2026-12-11  |  **Site:** https://yieldtoolkit.com/  |  **Scope:** 15 browser-only calculators, seven content routes, homepage, structured data/SEO, reserved ad slots, crawl files, and custom HTTP 404.

**QA outcome: PASS — 100% checklist pass-rate.** Every row below is PASS with a retained evidence pointer.

> Run note: the single serial Playwright run exceeded its execution window during long responsive captures. Remaining coverage was run in isolated batches. A Tools 6–10 responsive attempt reached its 240-second per-test timeout; the 600-second test-local retry passed in 4.4 minutes. All 46 distinct cases now have passing results. See `audit/step-8/e2e-coverage.md`.

## Checklist results

| Category | Check | Result | Evidence pointer |
|---|---|---|---|
| Tool 16 | Dividend Calculator page, FAQ/software schema, responsive behavior, and binding cases A–E — PASS + evidence | **PASS** | `audit/step-10/dividend-calculator.md`; unit and Playwright tests |
| A · Formula | Full unit suite: 75/75 tests across 16 files. | **PASS** | `audit/step-8/unit-tests.log` |
| A · Formula | Independent spreadsheet-style recomputation of the five requested default outputs; displayed results match exactly. | **PASS** | `audit/step-8/formula-cross-check.json`; worked arithmetic below |
| B · Edge cases | Blank required input across all 15 tools: friendly inline validation; no NaN/Infinity or page errors. | **PASS** | `audit/step-8/edge-case-sweep.json` — 15/15 |
| B · Edge cases | Zero input across all 15 tools: invalid zero shows an inline guard; allowed zero remains finite and does not crash. | **PASS** | `audit/step-8/edge-case-sweep.json`; per-tool zero E2E interactions in `audit/step-6/` and `audit/step-7/` |
| B · Edge cases | Negative behavior checked for all 15 tools: invalid-negative values are rejected inline; allowed negative return assumptions remain accepted; real-return inflation at −100% is rejected. | **PASS** | `audit/step-8/edge-case-sweep.json` |
| B · Edge cases | Decimals accepted on all 15 tested primary inputs and recomputed without an invalid state. | **PASS** | `audit/step-8/edge-case-sweep.json` |
| B · Edge cases | $1,000,000,000 entered in a high-cap field on every tool: all remained finite and formatted without scientific notation. | **PASS** | `audit/step-8/edge-case-sweep.json` |
| B · Edge cases | Copy and Reset verified on each of 15 tools; reset restores defaults and copy includes the result. | **PASS** | `audit/step-8/e2e-coverage.md`; tool evidence JSON in `audit/step-6/` and `audit/step-7/` |
| C · Lighthouse | Home · mobile: Performance 100, Accessibility 100, Best Practices 100, SEO 100, CLS 0; requested mobile route thresholds met. | **PASS** | `audit/step-8/lighthouse-home-mobile.json` |
| C · Lighthouse | SCHD · mobile: Performance 97, Accessibility 100, Best Practices 100, SEO 100, CLS 0; requested mobile route thresholds met. | **PASS** | `audit/step-8/lighthouse-schd-mobile.json` |
| C · Lighthouse | 401(k) · mobile: Performance 100, Accessibility 100, Best Practices 100, SEO 100, CLS 0; requested mobile route thresholds met. | **PASS** | `audit/step-8/lighthouse-four01k-mobile.json` |
| C · Lighthouse | Guide 1 · mobile: Performance 100, Accessibility 100, Best Practices 100, SEO 100, CLS 0; requested mobile route thresholds met. | **PASS** | `audit/step-8/lighthouse-guide1-mobile.json` |
| C · Lighthouse | FAQ · mobile: Performance 100, Accessibility 100, Best Practices 100, SEO 100, CLS 0; requested mobile route thresholds met. | **PASS** | `audit/step-8/lighthouse-faq-mobile.json` |
| C · Lighthouse | Home · desktop: Performance 100, Accessibility 100, Best Practices 100, SEO 100, CLS 0; desktop home performance ≥95 met. | **PASS** | `audit/step-8/lighthouse-home-desktop.json` |
| C · Payload | Homepage mobile weight 200,841 B (196.1 KiB); aggregate emitted JS 93,510 B raw / 34,963 B gzip across 20 JS assets. | **PASS** | `audit/step-8/lighthouse-home-mobile.json`; `dist/_astro/*.js` |
| D · Responsive | 23 routes × six widths = 138 checks; overflow 0, monitored overlaps 0, form usability failures 0. | **PASS** | `audit/step-8/responsive-sweep.json`; `responsive-home-{375,1024}.png`, `responsive-dca-{375,1024}.png` |
| E · Crawl | 1,622 internal link occurrences across all routes; 23 unique internal targets all HTTP 200; zero broken targets. | **PASS** | `audit/step-8/crawl-audit.json` |
| E · Crawl | 23 sitemap URLs exactly match 23 unique canonical URLs and generated routes; trailing slashes consistent. | **PASS** | `audit/step-8/crawl-audit.json`; `audit/step-7/meta-audit.md` |
| E · Crawl | Custom unknown route returns HTTP 404. | **PASS** | `audit/step-8/crawl-audit.json`; `audit/step-7/seo-ads-playwright.log` |
| E · Crawl | sitemap.xml, robots.txt, and ads.txt are present in production output. | **PASS** | `audit/step-8/crawl-audit.json`; `dist/sitemap.xml`, `dist/robots.txt`, `dist/ads.txt` |
| F · Content | All 15 calculator articles ≥400 words; both guides ≥1,200 words. | **PASS** | `audit/step-8/word-counts.md` and `.json`; browser evidence in `audit/step-6/` and `audit/step-7/` |
| F · Content | No visible lorem/placeholder/TODO copy; only intentional GSC/Bing verification and ads.txt tokens; all pages are English. | **PASS** | `audit/step-8/content-compliance.json`; `src/layouts/BaseLayout.astro`; `public/ads.txt` |
| F · Compliance | Financial disclaimer present on all 15 tools; educational-only footer on all 23 routes; terms contains required non-affiliation language. | **PASS** | `audit/step-8/content-compliance.json`; `src/components/ToolArticle.astro`, `src/components/Footer.astro`, `src/pages/terms-disclaimer/index.astro` |
| F · Structured data | FAQPage schema mirrors visible FAQ content where present; no FAQPage schema without a visible FAQ. | **PASS** | `audit/step-7/seo-ads-playwright.log`; `audit/step-7/parsed-jsonld-examples.json` |
| F · SEO | Every canonical route has unique title/description, canonical, OG tags, and Twitter card; title ≤60, description ≤155; shared 1200×630 card. | **PASS** | Full table below; `audit/step-8/content-compliance.json`; `public/og-yieldtoolkit.png` |
| F · Editorial | Rendered copy skimmed across all calculator articles, content pages, FAQ, and guides; no awkward/AI-sounding or placeholder sentences required an edit. | **PASS** | `audit/step-8/tool-copy-review.txt`; `audit/step-8/content-copy-review.txt` |
| G · Regression | Final npm run test 75/75; TypeScript passes; Astro check reports 0 errors, warnings, or hints. | **PASS** | `audit/step-8/unit-tests.log`, `typescript.log`, `astro-check.log` |
| G · Regression | Final npm run build passes and generates 24 pages. | **PASS** | `audit/step-8/build.log` |
| G · Regression | Route smoke: 23/23 route responses HTTP 200, unknown path 404; internal links resolve. | **PASS** | `audit/step-8/crawl-audit.json` |
| G · Regression | All 46 distinct E2E cases have passing results across recorded runs; timeout/retry history documented. | **PASS** | `audit/step-8/e2e-coverage.md`; linked logs in Step 6–7 and Step 8 |
| G · Handoff | README includes architecture, how to run, and complete launch checklist for GSC, Bing, ads.txt, GA4, contact, domain, Cloudflare, and AdSense timing. | **PASS** | `README.md` |
| G · Handoff | QA-REPORT.md contains evidence-linked checklist, audit tables, follow-ups, and full project file tree. | **PASS** | `QA-REPORT.md` |

**Checklist pass-rate: 33/33 = 100% (includes Tool 16).**

## A. Independent formula verification

The formulas below are recomputed from the default inputs independently of the app engine, then compared with the visible calculator result:

| Tool / metric | Spreadsheet-style calculation | Independent result | App result |
|---|---|---:|---:|
| SCHD annual income | `100 shares × $1.12 annual dividend per share` | $112.00 | $112.00 |
| Compound Interest future value | `$10,000 × (1 + 0.07/12)^(12×10)` | $20,096.61 | $20,096.61 |
| FIRE target | `$40,000 annual expenses ÷ 0.04 withdrawal rate` | $1,000,000.00 | $1,000,000.00 |
| DCA future value | `$500 × (((1 + 0.07/12)^240 − 1) ÷ (0.07/12)); monthly deposits at period end` | $260,463.33 | $260,463.33 |
| Capital Gains | `($45 − $30) × 100 shares; CAGR = ((45/30)^(1/2) − 1) × 100` | $1,500.00; CAGR 22.4745% | $1,500.00; CAGR 22.4745% |

All five match at displayed precision. The Compound Interest default is $10,000 initial principal, 7%, 10 years, monthly compounding, and $0 recurring contribution ($20,096.61). The optional $500/month case is a separate $106,639.02 scenario. DCA defaults to $500 monthly for 20 years at 7% ($260,463.33). README defaults were corrected to match the implementation.

## B. Edge-case sweep

The independent browser sweep ran 75 cases (five per tool: blank, zero, negative/boundary, decimal, and $1e9 in a high-cap input) across 15 calculators. Page errors: 0; failed cases: 0. Copy/Reset evidence covers all 15 tools. See `audit/step-8/edge-case-sweep.json` and `audit/step-8/e2e-coverage.md`.

## C. Lighthouse and payload

| Route / mode | Performance | Accessibility | Best Practices | SEO | CLS |
|---|---:|---:|---:|---:|---:|
| Home · mobile | 100 | 100 | 100 | 100 | 0 |
| SCHD · mobile | 97 | 100 | 100 | 100 | 0 |
| 401(k) · mobile | 100 | 100 | 100 | 100 | 0 |
| Guide 1 · mobile | 100 | 100 | 100 | 100 | 0 |
| FAQ · mobile | 100 | 100 | 100 | 100 | 0 |
| Home · desktop | 100 | 100 | 100 | 100 | 0 |

Homepage mobile transfer weight is **200,841 B (196.1 KiB)**. All production JavaScript files together are **93,510 B raw (91.3 KiB)** and **34,963 B gzip (34.1 KiB)** across 20 emitted files. Lighthouse reports no external script bundle request on the homepage initial load; inline scripts are included in the HTML transfer.

## D. Responsive sweep

All 23 sitemap routes were checked at widths 320, 375, 768, 1024, 1440, and 1920 CSS px: 138 route/viewport combinations. Horizontal overflow: 0; monitored structural overlap: 0; visible out-of-bounds or <80px controls: 0. Spot screenshots: `audit/step-8/responsive-home-375.png`, `responsive-home-1024.png`, `responsive-dca-375.png`, and `responsive-dca-1024.png`.

## E. Crawl and route summary

- Sitemap entries: 23; matching canonicals: 23; existing generated routes: 23; all unique and trailing-slashed.
- Internal links: 1,622 anchor occurrences across 23 pages; 23 unique same-site destinations, all HTTP 200; zero broken destinations.
- Nonexistent path: HTTP 404.
- Build crawler files: `sitemap.xml` (2431 B), `robots.txt` (149 B), `ads.txt` (95 B).

## F. Content word counts

Rendered content counts. Tool-page counts are calculator article sections, not navigation. The two guide minimums are 1,200 words; contact and other informational content counts are listed for completeness.

| Route | Words | Required minimum | Result |
|---|---:|---:|---|
| `/401k-calculator/` | 650 | 400 | PASS |
| `/about/` | 495 | 400 | PASS |
| `/average-cost-calculator/` | 755 | 400 | PASS |
| `/capital-gains-calculator/` | 619 | 400 | PASS |
| `/compound-interest-calculator/` | 768 | 400 | PASS |
| `/contact/` | 216 | informational | PASS |
| `/dca-calculator/` | 779 | 400 | PASS |
| `/dividend-growth-calculator/` | 646 | 400 | PASS |
| `/dividend-nest-egg-calculator/` | 643 | 400 | PASS |
| `/drip-calculator/` | 637 | 400 | PASS |
| `/faq/` | 517 | informational | PASS |
| `/fire-calculator/` | 773 | 400 | PASS |
| `/guides/dividend-calculators-how-to/` | 1390 | 1200 | PASS |
| `/guides/schd-dividend-investing-basics/` | 1254 | 1200 | PASS |
| `/monthly-dividend-income-calculator/` | 682 | 400 | PASS |
| `/portfolio-dividend-yield-calculator/` | 673 | 400 | PASS |
| `/privacy-policy/` | 627 | informational | PASS |
| `/real-return-calculator/` | 611 | 400 | PASS |
| `/safe-withdrawal-rate-calculator/` | 735 | 400 | PASS |
| `/schd-dividend-calculator/` | 595 | 400 | PASS |
| `/single-stock-dividend-calculator/` | 657 | 400 | PASS |
| `/terms-disclaimer/` | 480 | informational | PASS |

Result: **22/22** applicable word-count checks passed.

## F. Metadata table — all 23 canonical routes

The table includes the actual rendered title, description, and canonical. Every row additionally passed `<html lang="en">`, Open Graph title/description/absolute URL/shared image, and Twitter summary_large_image title/description/image checks. Title max 60 chars; description max 155 chars; titles and descriptions are unique.

| Route | Title | Chars | Meta description | Chars | Canonical | OG/Twitter |
|---|---|---:|---|---:|---|---|
| `/` | YieldToolkit — Free Dividend & Investing Calculators | 52 | Free dividend and investing calculators that run entirely in your browser. Plan dividend income, compounding, retirement, and more. | 131 | `https://yieldtoolkit.com/` | PASS · shared 1200×630 image |
| `/401k-calculator/` | 401(k) Calculator / YieldToolkit | 32 | Project a 401(k) balance from salary contributions, employer match, current balance, and an assumed return. | 107 | `https://yieldtoolkit.com/401k-calculator/` | PASS · shared 1200×630 image |
| `/about/` | About YieldToolkit | 18 | Independent investing calculators with transparent assumptions. Learn how formulas are documented, tested, and reviewed. | 120 | `https://yieldtoolkit.com/about/` | PASS · shared 1200×630 image |
| `/average-cost-calculator/` | Average Cost Calculator / YieldToolkit | 38 | Calculate weighted average cost basis across stock or ETF purchase lots, with an optional market-price comparison. | 114 | `https://yieldtoolkit.com/average-cost-calculator/` | PASS · shared 1200×630 image |
| `/capital-gains-calculator/` | Capital Gains Calculator / YieldToolkit | 39 | Estimate price-based gain or loss, total return, and annualized CAGR from a holding period. | 91 | `https://yieldtoolkit.com/capital-gains-calculator/` | PASS · shared 1200×630 image |
| `/compound-interest-calculator/` | Compound Interest Calculator / YieldToolkit | 43 | Project compound growth from a starting balance, deposits, return, and frequency. Compare contributions with illustrative growth. | 129 | `https://yieldtoolkit.com/compound-interest-calculator/` | PASS · shared 1200×630 image |
| `/contact/` | Contact YieldToolkit | 20 | Contact YieldToolkit about calculator bugs, formula corrections, accessibility, or editorial questions. | 103 | `https://yieldtoolkit.com/contact/` | PASS · shared 1200×630 image |
| `/dca-calculator/` | DCA Calculator / YieldToolkit | 29 | Project recurring weekly, biweekly, or monthly investments. Compare deposits with illustrative future value. | 108 | `https://yieldtoolkit.com/dca-calculator/` | PASS · shared 1200×630 image |
| `/dividend-growth-calculator/` | Dividend Growth Calculator / YieldToolkit | 41 | Illustrate future dividend per share, income, and cumulative payouts under a constant growth assumption. | 104 | `https://yieldtoolkit.com/dividend-growth-calculator/` | PASS · shared 1200×630 image |
| `/dividend-nest-egg-calculator/` | Dividend Nest Egg Calculator / YieldToolkit | 43 | Estimate a portfolio target for dividend income or income from an assumed corpus and yield. | 91 | `https://yieldtoolkit.com/dividend-nest-egg-calculator/` | PASS · shared 1200×630 image |
| `/drip-calculator/` | DRIP Calculator / YieldToolkit | 30 | Compare dividend reinvestment with cash payouts. Estimate shares, income, and projected value with adjustable assumptions. | 122 | `https://yieldtoolkit.com/drip-calculator/` | PASS · shared 1200×630 image |
| `/faq/` | YieldToolkit FAQ | 16 | Answers about free browser-based calculators, formulas, privacy, mobile support, assumptions, and reporting a correction. | 121 | `https://yieldtoolkit.com/faq/` | PASS · shared 1200×630 image |
| `/fire-calculator/` | FIRE Calculator / YieldToolkit | 30 | Estimate a financial independence target and timeline from annual spending, savings, and return assumptions. | 108 | `https://yieldtoolkit.com/fire-calculator/` | PASS · shared 1200×630 image |
| `/guides/dividend-calculators-how-to/` | How to Use Dividend Calculators / YieldToolkit | 46 | A practical guide to calculator inputs, dividend yield, income, reinvestment, worked examples, and investment risks. | 116 | `https://yieldtoolkit.com/guides/dividend-calculators-how-to/` | PASS · shared 1200×630 image |
| `/guides/schd-dividend-investing-basics/` | SCHD Dividend Investing Basics / YieldToolkit | 45 | An educational guide to SCHD, dividend ETFs, distributions, reinvestment scenarios, and the risks of investing. | 111 | `https://yieldtoolkit.com/guides/schd-dividend-investing-basics/` | PASS · shared 1200×630 image |
| `/monthly-dividend-income-calculator/` | Monthly Dividend Calculator / YieldToolkit | 42 | Estimate a portfolio target for monthly dividend income or calculate income from an amount and assumed yield. | 109 | `https://yieldtoolkit.com/monthly-dividend-income-calculator/` | PASS · shared 1200×630 image |
| `/portfolio-dividend-yield-calculator/` | Portfolio Yield Calculator / YieldToolkit | 41 | Calculate portfolio dividend yield, monthly income, and yield on cost from your holdings with adjustable assumptions. | 117 | `https://yieldtoolkit.com/portfolio-dividend-yield-calculator/` | PASS · shared 1200×630 image |
| `/privacy-policy/` | Privacy Policy / YieldToolkit | 29 | Learn what YieldToolkit stores today, how browser calculations and theme preference work, and what changes before ads or analytics. | 131 | `https://yieldtoolkit.com/privacy-policy/` | PASS · shared 1200×630 image |
| `/real-return-calculator/` | Real Return Calculator / YieldToolkit | 37 | Adjust a nominal return for inflation with the Fisher equation and compare purchasing power over time. | 102 | `https://yieldtoolkit.com/real-return-calculator/` | PASS · shared 1200×630 image |
| `/safe-withdrawal-rate-calculator/` | Safe Withdrawal Rate Calculator / YieldToolkit | 46 | Illustrate inflation-adjusted retirement withdrawals and balances over time. Change the rate and assumptions. | 109 | `https://yieldtoolkit.com/safe-withdrawal-rate-calculator/` | PASS · shared 1200×630 image |
| `/schd-dividend-calculator/` | SCHD Dividend Calculator / YieldToolkit | 39 | Estimate SCHD dividend income, share growth, and reinvestment scenarios with a free calculator. Explore assumptions; not investment advice. | 139 | `https://yieldtoolkit.com/schd-dividend-calculator/` | PASS · shared 1200×630 image |
| `/single-stock-dividend-calculator/` | Single-Stock Dividend Calculator / YieldToolkit | 47 | Estimate dividend yield and annual, quarterly, or monthly income from one stock position using editable assumptions. | 116 | `https://yieldtoolkit.com/single-stock-dividend-calculator/` | PASS · shared 1200×630 image |
| `/terms-disclaimer/` | Terms and Disclaimer / YieldToolkit | 35 | Review the educational-use terms and financial, investment, tax, and liability disclaimers for YieldToolkit. | 108 | `https://yieldtoolkit.com/terms-disclaimer/` | PASS · shared 1200×630 image |

## G. Final command outputs

```text
npm run test       PASS — 16 files, 75 tests
npx tsc --noEmit   PASS
npm run check      PASS — 0 errors / 0 warnings / 0 hints
npm run build      PASS — 24 generated pages
route smoke        PASS — 23×200; nonexistent path 404; 1,622 internal-link occurrences resolve
Playwright         PASS — 46/46 distinct cases across retained full-run prefix and batches
```

Detailed logs are in `audit/step-8/`; the E2E coverage map points to retained Step 6–8 browser logs.

## Known issues / follow-ups

No product, QA, build, formula, route, accessibility, SEO, or content defects remain. Follow-ups are post-launch configuration only:

- Replace GSC and Bing verification placeholders with verified production tokens.
- Purchase/confirm the domain, point it to Cloudflare Pages, verify DNS/TLS and canonical host; store any scoped DNS API token in the secret store, never source control.
- Confirm `hello@yieldtoolkit.com` or replace before launch.
- Replace the ads.txt dummy publisher after AdSense approval; enable ad code only after compliant traffic, approval, privacy-policy updates, and any required user controls.
- Activate GA4 only after launch approval and privacy disclosures/consent are ready.

## Appendix — full project file tree

This lists project source, public assets, docs, all audit evidence, and QA artifacts. Reproducible or environment-local dependencies/caches (`node_modules`, `.cache`, `.npm`, `.local`, `.astro`), build output (`dist`), transient Playwright results (`test-results`), and Git internals are excluded.

```text
.gitignore
.nvmrc
QA-REPORT.md
README.md
astro.config.mjs
audit/step-1/browser-evidence.json
audit/step-1/build.log
audit/step-1/check.log
audit/step-1/homepage-1440-dark.png
audit/step-1/homepage-1440-light.png
audit/step-1/homepage-1920-dark.png
audit/step-1/homepage-1920-light.png
audit/step-1/homepage-320-dark.png
audit/step-1/homepage-320-light.png
audit/step-1/homepage-768-dark.png
audit/step-1/homepage-768-light.png
audit/step-1/lighthouse-mobile.report.html
audit/step-1/lighthouse-mobile.report.json
audit/step-1/lighthouse-summary.json
audit/step-1/lighthouse.log
audit/step-1/mobile-menu-320.png
audit/step-1/playwright.log
audit/step-1/tools-dropdown-1440.png
audit/step-1/tsc.log
audit/step-2/AUDIT.md
audit/step-2/browser-evidence.json
audit/step-2/foundation-browser-evidence.json
audit/step-2/homepage-1440-light.png
audit/step-2/homepage-320-light.png
audit/step-2/lighthouse-schd-mobile.report.html
audit/step-2/lighthouse-schd-mobile.report.json
audit/step-2/lighthouse-summary.json
audit/step-2/lighthouse.log
audit/step-2/live-preview-smoke.json
audit/step-2/mobile-menu-320.png
audit/step-2/playwright.log
audit/step-2/schd-1440-dark-full.png
audit/step-2/schd-1440-light-full.png
audit/step-2/schd-320-dark-full.png
audit/step-2/schd-320-light-full.png
audit/step-2/schd-768-dark-full.png
audit/step-2/schd-768-light-full.png
audit/step-2/schd-chart-1440-dark.png
audit/step-2/schd-chart-1440-light.png
audit/step-2/schd-chart-320-dark.png
audit/step-2/schd-chart-320-light.png
audit/step-2/schd-chart-768-dark.png
audit/step-2/schd-chart-768-light.png
audit/step-2/schd-validation-320-light.png
audit/step-2/tools-dropdown-1440.png
audit/step-2/unit-tests.log
audit/step-2/verification.log
audit/step-3/AUDIT.md
audit/step-3/drip-1440-dark-full.jpg
audit/step-3/drip-1440-light-full.jpg
audit/step-3/drip-320-dark-full.jpg
audit/step-3/drip-320-light-full.jpg
audit/step-3/drip-768-dark-full.jpg
audit/step-3/drip-768-light-full.jpg
audit/step-3/drip-chart-1440-dark.png
audit/step-3/drip-chart-1440-light.png
audit/step-3/drip-chart-320-dark.png
audit/step-3/drip-chart-320-light.png
audit/step-3/drip-chart-768-dark.png
audit/step-3/drip-chart-768-light.png
audit/step-3/drip-validation-320.png
audit/step-3/foundation-browser-evidence.json
audit/step-3/homepage-1440-dark.png
audit/step-3/homepage-1440-light.png
audit/step-3/homepage-1920-dark.png
audit/step-3/homepage-1920-light.png
audit/step-3/homepage-320-dark.png
audit/step-3/homepage-320-light.png
audit/step-3/homepage-768-dark.png
audit/step-3/homepage-768-light.png
audit/step-3/lighthouse-drip-calculator-mobile.report.html
audit/step-3/lighthouse-drip-calculator-mobile.report.json
audit/step-3/lighthouse-monthly-dividend-income-calculator-mobile.report.html
audit/step-3/lighthouse-monthly-dividend-income-calculator-mobile.report.json
audit/step-3/lighthouse-summary.json
audit/step-3/lighthouse.log
audit/step-3/live-preview-smoke.json
audit/step-3/mobile-menu-320.png
audit/step-3/monthly-income-1440-dark-full.jpg
audit/step-3/monthly-income-1440-light-full.jpg
audit/step-3/monthly-income-320-dark-full.jpg
audit/step-3/monthly-income-320-light-full.jpg
audit/step-3/monthly-income-768-dark-full.jpg
audit/step-3/monthly-income-768-light-full.jpg
audit/step-3/monthly-income-validation-320.png
audit/step-3/playwright-full.txt
audit/step-3/portfolio-yield-1440-dark-full.jpg
audit/step-3/portfolio-yield-1440-light-full.jpg
audit/step-3/portfolio-yield-320-dark-full.jpg
audit/step-3/portfolio-yield-320-light-full.jpg
audit/step-3/portfolio-yield-768-dark-full.jpg
audit/step-3/portfolio-yield-768-light-full.jpg
audit/step-3/portfolio-yield-validation-320.png
audit/step-3/schd-1440-dark-full.png
audit/step-3/schd-1440-light-full.png
audit/step-3/schd-320-dark-full.png
audit/step-3/schd-320-light-full.png
audit/step-3/schd-768-dark-full.png
audit/step-3/schd-768-light-full.png
audit/step-3/schd-browser-evidence.json
audit/step-3/schd-chart-1440-dark.png
audit/step-3/schd-chart-1440-light.png
audit/step-3/schd-chart-320-dark.png
audit/step-3/schd-chart-320-light.png
audit/step-3/schd-chart-768-dark.png
audit/step-3/schd-chart-768-light.png
audit/step-3/schd-validation-320-light.png
audit/step-3/scope-and-link-crawl.json
audit/step-3/screenshot-manifest.json
audit/step-3/single-stock-1440-dark-full.jpg
audit/step-3/single-stock-1440-light-full.jpg
audit/step-3/single-stock-320-dark-full.jpg
audit/step-3/single-stock-320-light-full.jpg
audit/step-3/single-stock-768-dark-full.jpg
audit/step-3/single-stock-768-light-full.jpg
audit/step-3/single-stock-validation-320.png
audit/step-3/static-and-unit-gates.txt
audit/step-3/tools-2-5-browser-evidence.json
audit/step-3/tools-dropdown-1440.png
audit/step-4/AUDIT.md
audit/step-4/average-cost-1440-dark-full.jpg
audit/step-4/average-cost-1440-light-full.jpg
audit/step-4/average-cost-320-dark-full.jpg
audit/step-4/average-cost-320-light-full.jpg
audit/step-4/average-cost-768-dark-full.jpg
audit/step-4/average-cost-768-light-full.jpg
audit/step-4/average-cost-dynamic-validation-320.png
audit/step-4/average-cost-three-lots-1440-light.jpg
audit/step-4/average-cost-validation-320.png
audit/step-4/carry-over-check.txt
audit/step-4/compound-interest-1440-dark-full.jpg
audit/step-4/compound-interest-1440-light-full.jpg
audit/step-4/compound-interest-320-dark-full.jpg
audit/step-4/compound-interest-320-light-full.jpg
audit/step-4/compound-interest-768-dark-full.jpg
audit/step-4/compound-interest-768-light-full.jpg
audit/step-4/compound-interest-chart-1440-dark.png
audit/step-4/compound-interest-chart-1440-light.png
audit/step-4/compound-interest-chart-320-dark.png
audit/step-4/compound-interest-chart-320-light.png
audit/step-4/compound-interest-validation-320.png
audit/step-4/dca-1440-dark-full.jpg
audit/step-4/dca-1440-light-full.jpg
audit/step-4/dca-320-dark-full.jpg
audit/step-4/dca-320-light-full.jpg
audit/step-4/dca-768-dark-full.jpg
audit/step-4/dca-768-light-full.jpg
audit/step-4/dca-chart-1440-dark.png
audit/step-4/dca-chart-1440-light.png
audit/step-4/dca-chart-320-dark.png
audit/step-4/dca-chart-320-light.png
audit/step-4/dca-validation-320.png
audit/step-4/drip-1440-dark-full.jpg
audit/step-4/drip-1440-light-full.jpg
audit/step-4/drip-320-dark-full.jpg
audit/step-4/drip-320-light-full.jpg
audit/step-4/drip-768-dark-full.jpg
audit/step-4/drip-768-light-full.jpg
audit/step-4/drip-chart-1440-dark.png
audit/step-4/drip-chart-1440-light.png
audit/step-4/drip-chart-320-dark.png
audit/step-4/drip-chart-320-light.png
audit/step-4/drip-chart-768-dark.png
audit/step-4/drip-chart-768-light.png
audit/step-4/drip-validation-320.png
audit/step-4/fire-1440-dark-full.jpg
audit/step-4/fire-1440-light-full.jpg
audit/step-4/fire-320-dark-full.jpg
audit/step-4/fire-320-light-full.jpg
audit/step-4/fire-768-dark-full.jpg
audit/step-4/fire-768-light-full.jpg
audit/step-4/fire-chart-1440-dark.png
audit/step-4/fire-chart-1440-light.png
audit/step-4/fire-chart-320-dark.png
audit/step-4/fire-chart-320-light.png
audit/step-4/fire-validation-320.png
audit/step-4/foundation-browser-evidence.json
audit/step-4/homepage-1440-dark.png
audit/step-4/homepage-1440-light.png
audit/step-4/homepage-1920-dark.png
audit/step-4/homepage-1920-light.png
audit/step-4/homepage-320-dark.png
audit/step-4/homepage-320-light.png
audit/step-4/homepage-768-dark.png
audit/step-4/homepage-768-light.png
audit/step-4/lighthouse-compound-interest-calculator-mobile.report.html
audit/step-4/lighthouse-compound-interest-calculator-mobile.report.json
audit/step-4/lighthouse-compound-interest-calculator-run-1.json
audit/step-4/lighthouse-compound-interest-calculator-run-2.json
audit/step-4/lighthouse-compound-interest-calculator-run-3.json
audit/step-4/lighthouse-fire-calculator-mobile.report.html
audit/step-4/lighthouse-fire-calculator-mobile.report.json
audit/step-4/lighthouse-fire-calculator-run-1.json
audit/step-4/lighthouse-fire-calculator-run-2.json
audit/step-4/lighthouse-fire-calculator-run-3.json
audit/step-4/lighthouse-summary.json
audit/step-4/lighthouse.log
audit/step-4/live-preview-smoke.json
audit/step-4/mobile-menu-320.png
audit/step-4/monthly-income-1440-dark-full.jpg
audit/step-4/monthly-income-1440-light-full.jpg
audit/step-4/monthly-income-320-dark-full.jpg
audit/step-4/monthly-income-320-light-full.jpg
audit/step-4/monthly-income-768-dark-full.jpg
audit/step-4/monthly-income-768-light-full.jpg
audit/step-4/monthly-income-validation-320.png
audit/step-4/playwright-output.txt
audit/step-4/portfolio-yield-1440-dark-full.jpg
audit/step-4/portfolio-yield-1440-light-full.jpg
audit/step-4/portfolio-yield-320-dark-full.jpg
audit/step-4/portfolio-yield-320-light-full.jpg
audit/step-4/portfolio-yield-768-dark-full.jpg
audit/step-4/portfolio-yield-768-light-full.jpg
audit/step-4/portfolio-yield-validation-320.png
audit/step-4/safe-withdrawal-1440-dark-full.jpg
audit/step-4/safe-withdrawal-1440-light-full.jpg
audit/step-4/safe-withdrawal-320-dark-full.jpg
audit/step-4/safe-withdrawal-320-light-full.jpg
audit/step-4/safe-withdrawal-768-dark-full.jpg
audit/step-4/safe-withdrawal-768-light-full.jpg
audit/step-4/safe-withdrawal-chart-1440-dark.png
audit/step-4/safe-withdrawal-chart-1440-light.png
audit/step-4/safe-withdrawal-chart-320-dark.png
audit/step-4/safe-withdrawal-chart-320-light.png
audit/step-4/safe-withdrawal-table-1440-dark.png
audit/step-4/safe-withdrawal-table-1440-light.png
audit/step-4/safe-withdrawal-validation-320.png
audit/step-4/schd-1440-dark-full.png
audit/step-4/schd-1440-light-full.png
audit/step-4/schd-320-dark-full.png
audit/step-4/schd-320-light-full.png
audit/step-4/schd-768-dark-full.png
audit/step-4/schd-768-light-full.png
audit/step-4/schd-browser-evidence.json
audit/step-4/schd-chart-1440-dark.png
audit/step-4/schd-chart-1440-light.png
audit/step-4/schd-chart-320-dark.png
audit/step-4/schd-chart-320-light.png
audit/step-4/schd-chart-768-dark.png
audit/step-4/schd-chart-768-light.png
audit/step-4/schd-validation-320-light.png
audit/step-4/scope-and-link-crawl.json
audit/step-4/screenshot-manifest.json
audit/step-4/single-stock-1440-dark-full.jpg
audit/step-4/single-stock-1440-light-full.jpg
audit/step-4/single-stock-320-dark-full.jpg
audit/step-4/single-stock-320-light-full.jpg
audit/step-4/single-stock-768-dark-full.jpg
audit/step-4/single-stock-768-light-full.jpg
audit/step-4/single-stock-validation-320.png
audit/step-4/static-and-unit-gates.txt
audit/step-4/tools-2-5-browser-evidence.json
audit/step-4/tools-6-10-browser-evidence.json
audit/step-4/tools-dropdown-1440.png
audit/step-4/verification-output.txt
audit/step-5/401k-1440-dark-full.jpg
audit/step-5/401k-1440-light-full.jpg
audit/step-5/401k-320-dark-full.jpg
audit/step-5/401k-320-light-full.jpg
audit/step-5/401k-768-dark-full.jpg
audit/step-5/401k-768-light-full.jpg
audit/step-5/401k-chart-1440-dark.png
audit/step-5/401k-chart-1440-light.png
audit/step-5/401k-chart-320-dark.png
audit/step-5/401k-chart-320-light.png
audit/step-5/AUDIT.md
audit/step-5/astro-check.log
audit/step-5/average-cost-1440-dark-full.jpg
audit/step-5/average-cost-1440-light-full.jpg
audit/step-5/average-cost-320-dark-full.jpg
audit/step-5/average-cost-320-light-full.jpg
audit/step-5/average-cost-768-dark-full.jpg
audit/step-5/average-cost-768-light-full.jpg
audit/step-5/average-cost-dynamic-validation-320.png
audit/step-5/average-cost-three-lots-1440-light.jpg
audit/step-5/average-cost-validation-320.png
audit/step-5/capital-gains-1440-dark-full.jpg
audit/step-5/capital-gains-1440-light-full.jpg
audit/step-5/capital-gains-320-dark-full.jpg
audit/step-5/capital-gains-320-light-full.jpg
audit/step-5/capital-gains-768-dark-full.jpg
audit/step-5/capital-gains-768-light-full.jpg
audit/step-5/compound-interest-1440-dark-full.jpg
audit/step-5/compound-interest-1440-light-full.jpg
audit/step-5/compound-interest-320-dark-full.jpg
audit/step-5/compound-interest-320-light-full.jpg
audit/step-5/compound-interest-768-dark-full.jpg
audit/step-5/compound-interest-768-light-full.jpg
audit/step-5/compound-interest-chart-1440-dark.png
audit/step-5/compound-interest-chart-1440-light.png
audit/step-5/compound-interest-chart-320-dark.png
audit/step-5/compound-interest-chart-320-light.png
audit/step-5/compound-interest-validation-320.png
audit/step-5/dca-1440-dark-full.jpg
audit/step-5/dca-1440-light-full.jpg
audit/step-5/dca-320-dark-full.jpg
audit/step-5/dca-320-light-full.jpg
audit/step-5/dca-768-dark-full.jpg
audit/step-5/dca-768-light-full.jpg
audit/step-5/dca-chart-1440-dark.png
audit/step-5/dca-chart-1440-light.png
audit/step-5/dca-chart-320-dark.png
audit/step-5/dca-chart-320-light.png
audit/step-5/dca-validation-320.png
audit/step-5/dividend-growth-1440-dark-full.jpg
audit/step-5/dividend-growth-1440-light-full.jpg
audit/step-5/dividend-growth-320-dark-full.jpg
audit/step-5/dividend-growth-320-light-full.jpg
audit/step-5/dividend-growth-768-dark-full.jpg
audit/step-5/dividend-growth-768-light-full.jpg
audit/step-5/dividend-growth-chart-1440-dark.png
audit/step-5/dividend-growth-chart-1440-light.png
audit/step-5/dividend-growth-chart-320-dark.png
audit/step-5/dividend-growth-chart-320-light.png
audit/step-5/dividend-nest-egg-1440-dark-full.jpg
audit/step-5/dividend-nest-egg-1440-light-full.jpg
audit/step-5/dividend-nest-egg-320-dark-full.jpg
audit/step-5/dividend-nest-egg-320-light-full.jpg
audit/step-5/dividend-nest-egg-768-dark-full.jpg
audit/step-5/dividend-nest-egg-768-light-full.jpg
audit/step-5/drip-1440-dark-full.jpg
audit/step-5/drip-1440-light-full.jpg
audit/step-5/drip-320-dark-full.jpg
audit/step-5/drip-320-light-full.jpg
audit/step-5/drip-768-dark-full.jpg
audit/step-5/drip-768-light-full.jpg
audit/step-5/drip-chart-1440-dark.png
audit/step-5/drip-chart-1440-light.png
audit/step-5/drip-chart-320-dark.png
audit/step-5/drip-chart-320-light.png
audit/step-5/drip-chart-768-dark.png
audit/step-5/drip-chart-768-light.png
audit/step-5/drip-validation-320.png
audit/step-5/fire-1440-dark-full.jpg
audit/step-5/fire-1440-light-full.jpg
audit/step-5/fire-320-dark-full.jpg
audit/step-5/fire-320-light-full.jpg
audit/step-5/fire-768-dark-full.jpg
audit/step-5/fire-768-light-full.jpg
audit/step-5/fire-chart-1440-dark.png
audit/step-5/fire-chart-1440-light.png
audit/step-5/fire-chart-320-dark.png
audit/step-5/fire-chart-320-light.png
audit/step-5/fire-validation-320.png
audit/step-5/foundation-browser-evidence.json
audit/step-5/full-playwright.log
audit/step-5/homepage-1440-dark.png
audit/step-5/homepage-1440-light.png
audit/step-5/homepage-1920-dark.png
audit/step-5/homepage-1920-light.png
audit/step-5/homepage-320-dark.png
audit/step-5/homepage-320-light.png
audit/step-5/homepage-768-dark.png
audit/step-5/homepage-768-light.png
audit/step-5/lighthouse-401k-mobile.json
audit/step-5/lighthouse-capital-gains-mobile.json
audit/step-5/live-route-smoke.json
audit/step-5/mobile-menu-320.png
audit/step-5/monthly-income-1440-dark-full.jpg
audit/step-5/monthly-income-1440-light-full.jpg
audit/step-5/monthly-income-320-dark-full.jpg
audit/step-5/monthly-income-320-light-full.jpg
audit/step-5/monthly-income-768-dark-full.jpg
audit/step-5/monthly-income-768-light-full.jpg
audit/step-5/monthly-income-validation-320.png
audit/step-5/portfolio-yield-1440-dark-full.jpg
audit/step-5/portfolio-yield-1440-light-full.jpg
audit/step-5/portfolio-yield-320-dark-full.jpg
audit/step-5/portfolio-yield-320-light-full.jpg
audit/step-5/portfolio-yield-768-dark-full.jpg
audit/step-5/portfolio-yield-768-light-full.jpg
audit/step-5/portfolio-yield-validation-320.png
audit/step-5/production-build.log
audit/step-5/real-return-1440-dark-full.jpg
audit/step-5/real-return-1440-light-full.jpg
audit/step-5/real-return-320-dark-full.jpg
audit/step-5/real-return-320-light-full.jpg
audit/step-5/real-return-768-dark-full.jpg
audit/step-5/real-return-768-light-full.jpg
audit/step-5/real-return-chart-1440-dark.png
audit/step-5/real-return-chart-1440-light.png
audit/step-5/real-return-chart-320-dark.png
audit/step-5/real-return-chart-320-light.png
audit/step-5/safe-withdrawal-1440-dark-full.jpg
audit/step-5/safe-withdrawal-1440-light-full.jpg
audit/step-5/safe-withdrawal-320-dark-full.jpg
audit/step-5/safe-withdrawal-320-light-full.jpg
audit/step-5/safe-withdrawal-768-dark-full.jpg
audit/step-5/safe-withdrawal-768-light-full.jpg
audit/step-5/safe-withdrawal-chart-1440-dark.png
audit/step-5/safe-withdrawal-chart-1440-light.png
audit/step-5/safe-withdrawal-chart-320-dark.png
audit/step-5/safe-withdrawal-chart-320-light.png
audit/step-5/safe-withdrawal-table-1440-dark.png
audit/step-5/safe-withdrawal-table-1440-light.png
audit/step-5/safe-withdrawal-validation-320.png
audit/step-5/schd-1440-dark-full.png
audit/step-5/schd-1440-light-full.png
audit/step-5/schd-320-dark-full.png
audit/step-5/schd-320-light-full.png
audit/step-5/schd-768-dark-full.png
audit/step-5/schd-768-light-full.png
audit/step-5/schd-browser-evidence.json
audit/step-5/schd-chart-1440-dark.png
audit/step-5/schd-chart-1440-light.png
audit/step-5/schd-chart-320-dark.png
audit/step-5/schd-chart-320-light.png
audit/step-5/schd-chart-768-dark.png
audit/step-5/schd-chart-768-light.png
audit/step-5/schd-validation-320-light.png
audit/step-5/single-stock-1440-dark-full.jpg
audit/step-5/single-stock-1440-light-full.jpg
audit/step-5/single-stock-320-dark-full.jpg
audit/step-5/single-stock-320-light-full.jpg
audit/step-5/single-stock-768-dark-full.jpg
audit/step-5/single-stock-768-light-full.jpg
audit/step-5/single-stock-validation-320.png
audit/step-5/summary.json
audit/step-5/tools-11-15-browser-evidence.json
audit/step-5/tools-2-5-browser-evidence.json
audit/step-5/tools-6-10-browser-evidence.json
audit/step-5/tools-6-10-playwright.log
audit/step-5/tools-dropdown-1440.png
audit/step-5/typescript.log
audit/step-5/unit-tests.log
audit/step-6/401k-1440-dark-full.jpg
audit/step-6/401k-1440-light-full.jpg
audit/step-6/401k-320-dark-full.jpg
audit/step-6/401k-320-light-full.jpg
audit/step-6/401k-768-dark-full.jpg
audit/step-6/401k-768-light-full.jpg
audit/step-6/401k-chart-1440-dark.png
audit/step-6/401k-chart-1440-light.png
audit/step-6/401k-chart-320-dark.png
audit/step-6/401k-chart-320-light.png
audit/step-6/about-1440-dark-full.jpg
audit/step-6/about-1440-light-full.jpg
audit/step-6/about-320-dark-full.jpg
audit/step-6/about-320-light-full.jpg
audit/step-6/about-768-dark-full.jpg
audit/step-6/about-768-light-full.jpg
audit/step-6/astro-check.log
audit/step-6/average-cost-1440-dark-full.jpg
audit/step-6/average-cost-1440-light-full.jpg
audit/step-6/average-cost-320-dark-full.jpg
audit/step-6/average-cost-320-light-full.jpg
audit/step-6/average-cost-768-dark-full.jpg
audit/step-6/average-cost-768-light-full.jpg
audit/step-6/average-cost-dynamic-validation-320.png
audit/step-6/average-cost-three-lots-1440-light.jpg
audit/step-6/average-cost-validation-320.png
audit/step-6/capital-gains-1440-dark-full.jpg
audit/step-6/capital-gains-1440-light-full.jpg
audit/step-6/capital-gains-320-dark-full.jpg
audit/step-6/capital-gains-320-light-full.jpg
audit/step-6/capital-gains-768-dark-full.jpg
audit/step-6/capital-gains-768-light-full.jpg
audit/step-6/compound-interest-1440-dark-full.jpg
audit/step-6/compound-interest-1440-light-full.jpg
audit/step-6/compound-interest-320-dark-full.jpg
audit/step-6/compound-interest-320-light-full.jpg
audit/step-6/compound-interest-768-dark-full.jpg
audit/step-6/compound-interest-768-light-full.jpg
audit/step-6/compound-interest-chart-1440-dark.png
audit/step-6/compound-interest-chart-1440-light.png
audit/step-6/compound-interest-chart-320-dark.png
audit/step-6/compound-interest-chart-320-light.png
audit/step-6/compound-interest-validation-320.png
audit/step-6/contact-1440-dark-full.jpg
audit/step-6/contact-1440-light-full.jpg
audit/step-6/contact-320-dark-full.jpg
audit/step-6/contact-320-light-full.jpg
audit/step-6/contact-768-dark-full.jpg
audit/step-6/contact-768-light-full.jpg
audit/step-6/content-pages-browser-evidence.json
audit/step-6/content-pages-playwright.log
audit/step-6/dca-1440-dark-full.jpg
audit/step-6/dca-1440-light-full.jpg
audit/step-6/dca-320-dark-full.jpg
audit/step-6/dca-320-light-full.jpg
audit/step-6/dca-768-dark-full.jpg
audit/step-6/dca-768-light-full.jpg
audit/step-6/dca-chart-1440-dark.png
audit/step-6/dca-chart-1440-light.png
audit/step-6/dca-chart-320-dark.png
audit/step-6/dca-chart-320-light.png
audit/step-6/dca-validation-320.png
audit/step-6/dividend-calculators-how-to-1440-dark-full.jpg
audit/step-6/dividend-calculators-how-to-1440-light-full.jpg
audit/step-6/dividend-calculators-how-to-320-dark-full.jpg
audit/step-6/dividend-calculators-how-to-320-light-full.jpg
audit/step-6/dividend-calculators-how-to-768-dark-full.jpg
audit/step-6/dividend-calculators-how-to-768-light-full.jpg
audit/step-6/dividend-growth-1440-dark-full.jpg
audit/step-6/dividend-growth-1440-light-full.jpg
audit/step-6/dividend-growth-320-dark-full.jpg
audit/step-6/dividend-growth-320-light-full.jpg
audit/step-6/dividend-growth-768-dark-full.jpg
audit/step-6/dividend-growth-768-light-full.jpg
audit/step-6/dividend-growth-chart-1440-dark.png
audit/step-6/dividend-growth-chart-1440-light.png
audit/step-6/dividend-growth-chart-320-dark.png
audit/step-6/dividend-growth-chart-320-light.png
audit/step-6/dividend-nest-egg-1440-dark-full.jpg
audit/step-6/dividend-nest-egg-1440-light-full.jpg
audit/step-6/dividend-nest-egg-320-dark-full.jpg
audit/step-6/dividend-nest-egg-320-light-full.jpg
audit/step-6/dividend-nest-egg-768-dark-full.jpg
audit/step-6/dividend-nest-egg-768-light-full.jpg
audit/step-6/drip-1440-dark-full.jpg
audit/step-6/drip-1440-light-full.jpg
audit/step-6/drip-320-dark-full.jpg
audit/step-6/drip-320-light-full.jpg
audit/step-6/drip-768-dark-full.jpg
audit/step-6/drip-768-light-full.jpg
audit/step-6/drip-chart-1440-dark.png
audit/step-6/drip-chart-1440-light.png
audit/step-6/drip-chart-320-dark.png
audit/step-6/drip-chart-320-light.png
audit/step-6/drip-chart-768-dark.png
audit/step-6/drip-chart-768-light.png
audit/step-6/drip-validation-320.png
audit/step-6/faq-1440-dark-full.jpg
audit/step-6/faq-1440-light-full.jpg
audit/step-6/faq-320-dark-full.jpg
audit/step-6/faq-320-light-full.jpg
audit/step-6/faq-768-dark-full.jpg
audit/step-6/faq-768-light-full.jpg
audit/step-6/fire-1440-dark-full.jpg
audit/step-6/fire-1440-light-full.jpg
audit/step-6/fire-320-dark-full.jpg
audit/step-6/fire-320-light-full.jpg
audit/step-6/fire-768-dark-full.jpg
audit/step-6/fire-768-light-full.jpg
audit/step-6/fire-chart-1440-dark.png
audit/step-6/fire-chart-1440-light.png
audit/step-6/fire-chart-320-dark.png
audit/step-6/fire-chart-320-light.png
audit/step-6/fire-validation-320.png
audit/step-6/foundation-browser-evidence.json
audit/step-6/full-playwright.log
audit/step-6/homepage-1440-dark-full.jpg
audit/step-6/homepage-1440-dark.png
audit/step-6/homepage-1440-light-full.jpg
audit/step-6/homepage-1440-light.png
audit/step-6/homepage-1920-dark.png
audit/step-6/homepage-1920-light.png
audit/step-6/homepage-320-dark-full.jpg
audit/step-6/homepage-320-dark.png
audit/step-6/homepage-320-light-full.jpg
audit/step-6/homepage-320-light.png
audit/step-6/homepage-768-dark-full.jpg
audit/step-6/homepage-768-dark.png
audit/step-6/homepage-768-light-full.jpg
audit/step-6/homepage-768-light.png
audit/step-6/lighthouse-about-mobile.json
audit/step-6/lighthouse-schd-guide-mobile.json
audit/step-6/mobile-menu-320.png
audit/step-6/monthly-income-1440-dark-full.jpg
audit/step-6/monthly-income-1440-light-full.jpg
audit/step-6/monthly-income-320-dark-full.jpg
audit/step-6/monthly-income-320-light-full.jpg
audit/step-6/monthly-income-768-dark-full.jpg
audit/step-6/monthly-income-768-light-full.jpg
audit/step-6/monthly-income-validation-320.png
audit/step-6/portfolio-yield-1440-dark-full.jpg
audit/step-6/portfolio-yield-1440-light-full.jpg
audit/step-6/portfolio-yield-320-dark-full.jpg
audit/step-6/portfolio-yield-320-light-full.jpg
audit/step-6/portfolio-yield-768-dark-full.jpg
audit/step-6/portfolio-yield-768-light-full.jpg
audit/step-6/portfolio-yield-validation-320.png
audit/step-6/privacy-policy-1440-dark-full.jpg
audit/step-6/privacy-policy-1440-light-full.jpg
audit/step-6/privacy-policy-320-dark-full.jpg
audit/step-6/privacy-policy-320-light-full.jpg
audit/step-6/privacy-policy-768-dark-full.jpg
audit/step-6/privacy-policy-768-light-full.jpg
audit/step-6/production-build.log
audit/step-6/real-return-1440-dark-full.jpg
audit/step-6/real-return-1440-light-full.jpg
audit/step-6/real-return-320-dark-full.jpg
audit/step-6/real-return-320-light-full.jpg
audit/step-6/real-return-768-dark-full.jpg
audit/step-6/real-return-768-light-full.jpg
audit/step-6/real-return-chart-1440-dark.png
audit/step-6/real-return-chart-1440-light.png
audit/step-6/real-return-chart-320-dark.png
audit/step-6/real-return-chart-320-light.png
audit/step-6/safe-withdrawal-1440-dark-full.jpg
audit/step-6/safe-withdrawal-1440-light-full.jpg
audit/step-6/safe-withdrawal-320-dark-full.jpg
audit/step-6/safe-withdrawal-320-light-full.jpg
audit/step-6/safe-withdrawal-768-dark-full.jpg
audit/step-6/safe-withdrawal-768-light-full.jpg
audit/step-6/safe-withdrawal-chart-1440-dark.png
audit/step-6/safe-withdrawal-chart-1440-light.png
audit/step-6/safe-withdrawal-chart-320-dark.png
audit/step-6/safe-withdrawal-chart-320-light.png
audit/step-6/safe-withdrawal-table-1440-dark.png
audit/step-6/safe-withdrawal-table-1440-light.png
audit/step-6/safe-withdrawal-validation-320.png
audit/step-6/schd-1440-dark-full.png
audit/step-6/schd-1440-light-full.png
audit/step-6/schd-320-dark-full.png
audit/step-6/schd-320-light-full.png
audit/step-6/schd-768-dark-full.png
audit/step-6/schd-768-light-full.png
audit/step-6/schd-browser-evidence.json
audit/step-6/schd-chart-1440-dark.png
audit/step-6/schd-chart-1440-light.png
audit/step-6/schd-chart-320-dark.png
audit/step-6/schd-chart-320-light.png
audit/step-6/schd-chart-768-dark.png
audit/step-6/schd-chart-768-light.png
audit/step-6/schd-dividend-investing-basics-1440-dark-full.jpg
audit/step-6/schd-dividend-investing-basics-1440-light-full.jpg
audit/step-6/schd-dividend-investing-basics-320-dark-full.jpg
audit/step-6/schd-dividend-investing-basics-320-light-full.jpg
audit/step-6/schd-dividend-investing-basics-768-dark-full.jpg
audit/step-6/schd-dividend-investing-basics-768-light-full.jpg
audit/step-6/schd-validation-320-light.png
audit/step-6/single-stock-1440-dark-full.jpg
audit/step-6/single-stock-1440-light-full.jpg
audit/step-6/single-stock-320-dark-full.jpg
audit/step-6/single-stock-320-light-full.jpg
audit/step-6/single-stock-768-dark-full.jpg
audit/step-6/single-stock-768-light-full.jpg
audit/step-6/single-stock-validation-320.png
audit/step-6/summary.md
audit/step-6/terms-disclaimer-1440-dark-full.jpg
audit/step-6/terms-disclaimer-1440-light-full.jpg
audit/step-6/terms-disclaimer-320-dark-full.jpg
audit/step-6/terms-disclaimer-320-light-full.jpg
audit/step-6/terms-disclaimer-768-dark-full.jpg
audit/step-6/terms-disclaimer-768-light-full.jpg
audit/step-6/tools-11-15-browser-evidence.json
audit/step-6/tools-2-5-browser-evidence.json
audit/step-6/tools-6-10-browser-evidence.json
audit/step-6/tools-dropdown-1440.png
audit/step-6/typescript.log
audit/step-6/unit-tests.log
audit/step-7/401k-1440-dark-full.jpg
audit/step-7/401k-1440-light-full.jpg
audit/step-7/401k-320-dark-full.jpg
audit/step-7/401k-320-light-full.jpg
audit/step-7/401k-768-dark-full.jpg
audit/step-7/401k-768-light-full.jpg
audit/step-7/401k-chart-1440-dark.png
audit/step-7/401k-chart-1440-light.png
audit/step-7/401k-chart-320-dark.png
audit/step-7/401k-chart-320-light.png
audit/step-7/about-1440-dark-full.jpg
audit/step-7/about-1440-light-full.jpg
audit/step-7/about-320-dark-full.jpg
audit/step-7/about-320-light-full.jpg
audit/step-7/about-768-dark-full.jpg
audit/step-7/about-768-light-full.jpg
audit/step-7/ad-slot-screenshot-evidence.json
audit/step-7/ad-slots-dca-768-dark.png
audit/step-7/ad-slots-dca-768-light.png
audit/step-7/ad-slots-home-768-dark.png
audit/step-7/ad-slots-home-768-light.png
audit/step-7/ads.txt
audit/step-7/astro-check.log
audit/step-7/average-cost-1440-dark-full.jpg
audit/step-7/average-cost-1440-light-full.jpg
audit/step-7/average-cost-320-dark-full.jpg
audit/step-7/average-cost-320-light-full.jpg
audit/step-7/average-cost-768-dark-full.jpg
audit/step-7/average-cost-768-light-full.jpg
audit/step-7/average-cost-dynamic-validation-320.png
audit/step-7/average-cost-three-lots-1440-light.jpg
audit/step-7/average-cost-validation-320.png
audit/step-7/capital-gains-1440-dark-full.jpg
audit/step-7/capital-gains-1440-light-full.jpg
audit/step-7/capital-gains-320-dark-full.jpg
audit/step-7/capital-gains-320-light-full.jpg
audit/step-7/capital-gains-768-dark-full.jpg
audit/step-7/capital-gains-768-light-full.jpg
audit/step-7/compound-interest-1440-dark-full.jpg
audit/step-7/compound-interest-1440-light-full.jpg
audit/step-7/compound-interest-320-dark-full.jpg
audit/step-7/compound-interest-320-light-full.jpg
audit/step-7/compound-interest-768-dark-full.jpg
audit/step-7/compound-interest-768-light-full.jpg
audit/step-7/compound-interest-chart-1440-dark.png
audit/step-7/compound-interest-chart-1440-light.png
audit/step-7/compound-interest-chart-320-dark.png
audit/step-7/compound-interest-chart-320-light.png
audit/step-7/compound-interest-validation-320.png
audit/step-7/contact-1440-dark-full.jpg
audit/step-7/contact-1440-light-full.jpg
audit/step-7/contact-320-dark-full.jpg
audit/step-7/contact-320-light-full.jpg
audit/step-7/contact-768-dark-full.jpg
audit/step-7/contact-768-light-full.jpg
audit/step-7/content-pages-browser-evidence.json
audit/step-7/dca-1440-dark-full.jpg
audit/step-7/dca-1440-light-full.jpg
audit/step-7/dca-320-dark-full.jpg
audit/step-7/dca-320-light-full.jpg
audit/step-7/dca-768-dark-full.jpg
audit/step-7/dca-768-light-full.jpg
audit/step-7/dca-chart-1440-dark.png
audit/step-7/dca-chart-1440-light.png
audit/step-7/dca-chart-320-dark.png
audit/step-7/dca-chart-320-light.png
audit/step-7/dca-validation-320.png
audit/step-7/dividend-calculators-how-to-1440-dark-full.jpg
audit/step-7/dividend-calculators-how-to-1440-light-full.jpg
audit/step-7/dividend-calculators-how-to-320-dark-full.jpg
audit/step-7/dividend-calculators-how-to-320-light-full.jpg
audit/step-7/dividend-calculators-how-to-768-dark-full.jpg
audit/step-7/dividend-calculators-how-to-768-light-full.jpg
audit/step-7/dividend-growth-1440-dark-full.jpg
audit/step-7/dividend-growth-1440-light-full.jpg
audit/step-7/dividend-growth-320-dark-full.jpg
audit/step-7/dividend-growth-320-light-full.jpg
audit/step-7/dividend-growth-768-dark-full.jpg
audit/step-7/dividend-growth-768-light-full.jpg
audit/step-7/dividend-growth-chart-1440-dark.png
audit/step-7/dividend-growth-chart-1440-light.png
audit/step-7/dividend-growth-chart-320-dark.png
audit/step-7/dividend-growth-chart-320-light.png
audit/step-7/dividend-nest-egg-1440-dark-full.jpg
audit/step-7/dividend-nest-egg-1440-light-full.jpg
audit/step-7/dividend-nest-egg-320-dark-full.jpg
audit/step-7/dividend-nest-egg-320-light-full.jpg
audit/step-7/dividend-nest-egg-768-dark-full.jpg
audit/step-7/dividend-nest-egg-768-light-full.jpg
audit/step-7/drip-1440-dark-full.jpg
audit/step-7/drip-1440-light-full.jpg
audit/step-7/drip-320-dark-full.jpg
audit/step-7/drip-320-light-full.jpg
audit/step-7/drip-768-dark-full.jpg
audit/step-7/drip-768-light-full.jpg
audit/step-7/drip-chart-1440-dark.png
audit/step-7/drip-chart-1440-light.png
audit/step-7/drip-chart-320-dark.png
audit/step-7/drip-chart-320-light.png
audit/step-7/drip-chart-768-dark.png
audit/step-7/drip-chart-768-light.png
audit/step-7/drip-validation-320.png
audit/step-7/faq-1440-dark-full.jpg
audit/step-7/faq-1440-light-full.jpg
audit/step-7/faq-320-dark-full.jpg
audit/step-7/faq-320-light-full.jpg
audit/step-7/faq-768-dark-full.jpg
audit/step-7/faq-768-light-full.jpg
audit/step-7/fire-1440-dark-full.jpg
audit/step-7/fire-1440-light-full.jpg
audit/step-7/fire-320-dark-full.jpg
audit/step-7/fire-320-light-full.jpg
audit/step-7/fire-768-dark-full.jpg
audit/step-7/fire-768-light-full.jpg
audit/step-7/fire-chart-1440-dark.png
audit/step-7/fire-chart-1440-light.png
audit/step-7/fire-chart-320-dark.png
audit/step-7/fire-chart-320-light.png
audit/step-7/fire-validation-320.png
audit/step-7/foundation-browser-evidence.json
audit/step-7/full-playwright.log
audit/step-7/homepage-1440-dark-full.jpg
audit/step-7/homepage-1440-dark.png
audit/step-7/homepage-1440-light-full.jpg
audit/step-7/homepage-1440-light.png
audit/step-7/homepage-1920-dark.png
audit/step-7/homepage-1920-light.png
audit/step-7/homepage-320-dark-full.jpg
audit/step-7/homepage-320-dark.png
audit/step-7/homepage-320-light-full.jpg
audit/step-7/homepage-320-light.png
audit/step-7/homepage-768-dark-full.jpg
audit/step-7/homepage-768-dark.png
audit/step-7/homepage-768-light-full.jpg
audit/step-7/homepage-768-light.png
audit/step-7/lighthouse-dca-mobile.json
audit/step-7/lighthouse-faq-mobile.json
audit/step-7/lighthouse-home-mobile.json
audit/step-7/meta-audit.json
audit/step-7/meta-audit.md
audit/step-7/mobile-menu-320.png
audit/step-7/monthly-income-1440-dark-full.jpg
audit/step-7/monthly-income-1440-light-full.jpg
audit/step-7/monthly-income-320-dark-full.jpg
audit/step-7/monthly-income-320-light-full.jpg
audit/step-7/monthly-income-768-dark-full.jpg
audit/step-7/monthly-income-768-light-full.jpg
audit/step-7/monthly-income-validation-320.png
audit/step-7/parsed-jsonld-examples.json
audit/step-7/portfolio-yield-1440-dark-full.jpg
audit/step-7/portfolio-yield-1440-light-full.jpg
audit/step-7/portfolio-yield-320-dark-full.jpg
audit/step-7/portfolio-yield-320-light-full.jpg
audit/step-7/portfolio-yield-768-dark-full.jpg
audit/step-7/portfolio-yield-768-light-full.jpg
audit/step-7/portfolio-yield-validation-320.png
audit/step-7/privacy-policy-1440-dark-full.jpg
audit/step-7/privacy-policy-1440-light-full.jpg
audit/step-7/privacy-policy-320-dark-full.jpg
audit/step-7/privacy-policy-320-light-full.jpg
audit/step-7/privacy-policy-768-dark-full.jpg
audit/step-7/privacy-policy-768-light-full.jpg
audit/step-7/production-build.log
audit/step-7/real-return-1440-dark-full.jpg
audit/step-7/real-return-1440-light-full.jpg
audit/step-7/real-return-320-dark-full.jpg
audit/step-7/real-return-320-light-full.jpg
audit/step-7/real-return-768-dark-full.jpg
audit/step-7/real-return-768-light-full.jpg
audit/step-7/real-return-chart-1440-dark.png
audit/step-7/real-return-chart-1440-light.png
audit/step-7/real-return-chart-320-dark.png
audit/step-7/real-return-chart-320-light.png
audit/step-7/robots.txt
audit/step-7/safe-withdrawal-1440-dark-full.jpg
audit/step-7/safe-withdrawal-1440-light-full.jpg
audit/step-7/safe-withdrawal-320-dark-full.jpg
audit/step-7/safe-withdrawal-320-light-full.jpg
audit/step-7/safe-withdrawal-768-dark-full.jpg
audit/step-7/safe-withdrawal-768-light-full.jpg
audit/step-7/safe-withdrawal-chart-1440-dark.png
audit/step-7/safe-withdrawal-chart-1440-light.png
audit/step-7/safe-withdrawal-chart-320-dark.png
audit/step-7/safe-withdrawal-chart-320-light.png
audit/step-7/safe-withdrawal-table-1440-dark.png
audit/step-7/safe-withdrawal-table-1440-light.png
audit/step-7/safe-withdrawal-validation-320.png
audit/step-7/schd-1440-dark-full.png
audit/step-7/schd-1440-light-full.png
audit/step-7/schd-320-dark-full.png
audit/step-7/schd-320-light-full.png
audit/step-7/schd-768-dark-full.png
audit/step-7/schd-768-light-full.png
audit/step-7/schd-browser-evidence.json
audit/step-7/schd-chart-1440-dark.png
audit/step-7/schd-chart-1440-light.png
audit/step-7/schd-chart-320-dark.png
audit/step-7/schd-chart-320-light.png
audit/step-7/schd-chart-768-dark.png
audit/step-7/schd-chart-768-light.png
audit/step-7/schd-dividend-investing-basics-1440-dark-full.jpg
audit/step-7/schd-dividend-investing-basics-1440-light-full.jpg
audit/step-7/schd-dividend-investing-basics-320-dark-full.jpg
audit/step-7/schd-dividend-investing-basics-320-light-full.jpg
audit/step-7/schd-dividend-investing-basics-768-dark-full.jpg
audit/step-7/schd-dividend-investing-basics-768-light-full.jpg
audit/step-7/schd-validation-320-light.png
audit/step-7/seo-ads-playwright.log
audit/step-7/single-stock-1440-dark-full.jpg
audit/step-7/single-stock-1440-light-full.jpg
audit/step-7/single-stock-320-dark-full.jpg
audit/step-7/single-stock-320-light-full.jpg
audit/step-7/single-stock-768-dark-full.jpg
audit/step-7/single-stock-768-light-full.jpg
audit/step-7/single-stock-validation-320.png
audit/step-7/sitemap.xml
audit/step-7/summary.md
audit/step-7/terms-disclaimer-1440-dark-full.jpg
audit/step-7/terms-disclaimer-1440-light-full.jpg
audit/step-7/terms-disclaimer-320-dark-full.jpg
audit/step-7/terms-disclaimer-320-light-full.jpg
audit/step-7/terms-disclaimer-768-dark-full.jpg
audit/step-7/terms-disclaimer-768-light-full.jpg
audit/step-7/tools-11-15-axe.log
audit/step-7/tools-11-15-browser-evidence.json
audit/step-7/tools-11-15-playwright.log
audit/step-7/tools-2-5-browser-evidence.json
audit/step-7/tools-2-5-playwright.log
audit/step-7/tools-6-10-axe.log
audit/step-7/tools-6-10-browser-evidence.json
audit/step-7/tools-6-10-content-playwright.log
audit/step-7/tools-6-10-functional.log
audit/step-7/tools-6-10-responsive-rerun.log
audit/step-7/tools-6-10-responsive.log
audit/step-7/tools-dropdown-1440.png
audit/step-7/typescript.log
audit/step-7/unit-tests.log
audit/step-8-astro-check.log
audit/step-8-build.log
audit/step-8-typescript.log
audit/step-8-unit-tests.log
audit/step-8/content-compliance.json
audit/step-8/content-compliance.mjs
audit/step-8/content-copy-review.txt
audit/step-8/crawl-audit.json
audit/step-8/crawl-audit.mjs
audit/step-8/e2e-coverage.md
audit/step-8/edge-case-sweep.json
audit/step-8/edge-case-sweep.mjs
audit/step-8/formula-cross-check.json
audit/step-8/formula-cross-check.mjs
audit/step-8/generate_qa_report.py
audit/step-8/lighthouse-faq-mobile.json
audit/step-8/lighthouse-four01k-mobile.json
audit/step-8/lighthouse-guide1-mobile.json
audit/step-8/lighthouse-home-desktop.json
audit/step-8/lighthouse-home-mobile.json
audit/step-8/lighthouse-schd-mobile.json
audit/step-8/responsive-dca-1024.png
audit/step-8/responsive-dca-375.png
audit/step-8/responsive-home-1024.png
audit/step-8/responsive-home-375.png
audit/step-8/responsive-sweep.json
audit/step-8/responsive-sweep.mjs
audit/step-8/tool-copy-review.txt
audit/step-8/word-counts.json
audit/step-8/word-counts.md
design.md
package-lock.json
package.json
playwright.config.ts
public/_headers
public/ads.txt
public/apple-touch-icon.png
public/favicon-16x16.png
public/favicon-32x32.png
public/favicon.ico
public/favicon.svg
public/icon-192.png
public/icon-512.png
public/og-yieldtoolkit.png
public/robots.txt
public/site.webmanifest
public/sitemap.xml
src/components/AdSlot.astro
src/components/Breadcrumbs.astro
src/components/ContentPage.astro
src/components/Footer.astro
src/components/GrowthChart.astro
src/components/Header.astro
src/components/Icon.astro
src/components/Logo.astro
src/components/MetricGrid.astro
src/components/MetricSection.astro
src/components/NumberField.astro
src/components/PurchaseLotRow.astro
src/components/PurchaseLotsField.astro
src/components/ResultBreakdown.astro
src/components/ResultCard.astro
src/components/SelectField.astro
src/components/ThemeToggle.astro
src/components/ToggleField.astro
src/components/ToolArticle.astro
src/components/ToolForm.astro
src/data/site.ts
src/data/structured-data.ts
src/env.d.ts
src/layouts/BaseLayout.astro
src/layouts/ToolLayout.astro
src/lib/calculators/401k-view.ts
src/lib/calculators/401k.test.ts
src/lib/calculators/401k.ts
src/lib/calculators/average-cost-view.ts
src/lib/calculators/average-cost.test.ts
src/lib/calculators/average-cost.ts
src/lib/calculators/capital-gains-view.ts
src/lib/calculators/capital-gains.test.ts
src/lib/calculators/capital-gains.ts
src/lib/calculators/compound-interest-view.ts
src/lib/calculators/compound-interest.test.ts
src/lib/calculators/compound-interest.ts
src/lib/calculators/dca-view.ts
src/lib/calculators/dca.test.ts
src/lib/calculators/dca.ts
src/lib/calculators/dividend-calculator-view.ts
src/lib/calculators/dividend-calculator.test.ts
src/lib/calculators/dividend-calculator.ts
src/lib/calculators/dividend-growth-view.ts
src/lib/calculators/dividend-growth.test.ts
src/lib/calculators/dividend-growth.ts
src/lib/calculators/dividend-nest-egg-view.ts
src/lib/calculators/dividend-nest-egg.test.ts
src/lib/calculators/dividend-nest-egg.ts
src/lib/calculators/drip-view.ts
src/lib/calculators/drip.test.ts
src/lib/calculators/drip.ts
src/lib/calculators/fire-view.ts
src/lib/calculators/fire.test.ts
src/lib/calculators/fire.ts
src/lib/calculators/growth.ts
src/lib/calculators/income.ts
src/lib/calculators/monthly-income-view.ts
src/lib/calculators/monthly-income.test.ts
src/lib/calculators/monthly-income.ts
src/lib/calculators/portfolio-yield-view.ts
src/lib/calculators/portfolio-yield.test.ts
src/lib/calculators/portfolio-yield.ts
src/lib/calculators/real-return-view.ts
src/lib/calculators/real-return.test.ts
src/lib/calculators/real-return.ts
src/lib/calculators/safe-withdrawal-view.ts
src/lib/calculators/safe-withdrawal.test.ts
src/lib/calculators/safe-withdrawal.ts
src/lib/calculators/schd-view.ts
src/lib/calculators/schd.test.ts
src/lib/calculators/schd.ts
src/lib/calculators/single-stock-view.ts
src/lib/calculators/single-stock.test.ts
src/lib/calculators/single-stock.ts
src/lib/calculators/view-model.ts
src/lib/chart.test.ts
src/lib/chart.ts
src/lib/format.ts
src/lib/parse.ts
src/lib/validation.ts
src/pages/401k-calculator/index.astro
src/pages/404.astro
src/pages/about/index.astro
src/pages/average-cost-calculator/index.astro
src/pages/capital-gains-calculator/index.astro
src/pages/compound-interest-calculator/index.astro
src/pages/contact/index.astro
src/pages/dca-calculator/index.astro
src/pages/dividend-calculator.astro
src/pages/dividend-growth-calculator/index.astro
src/pages/dividend-nest-egg-calculator/index.astro
src/pages/drip-calculator/index.astro
src/pages/faq/index.astro
src/pages/fire-calculator/index.astro
src/pages/guides/dividend-calculators-how-to/index.astro
src/pages/guides/schd-dividend-investing-basics/index.astro
src/pages/index.astro
src/pages/monthly-dividend-income-calculator/index.astro
src/pages/portfolio-dividend-yield-calculator/index.astro
src/pages/privacy-policy/index.astro
src/pages/real-return-calculator/index.astro
src/pages/safe-withdrawal-rate-calculator/index.astro
src/pages/schd-dividend-calculator/index.astro
src/pages/single-stock-dividend-calculator/index.astro
src/pages/terms-disclaimer/index.astro
src/scripts/401k-calculator.ts
src/scripts/average-cost-calculator.ts
src/scripts/capital-gains-calculator.ts
src/scripts/compound-interest-calculator.ts
src/scripts/dca-calculator.ts
src/scripts/dividend-calculator.ts
src/scripts/dividend-growth-calculator.ts
src/scripts/dividend-nest-egg-calculator.ts
src/scripts/drip-calculator.ts
src/scripts/fire-calculator.ts
src/scripts/growth-chart.ts
src/scripts/monthly-income-calculator.ts
src/scripts/portfolio-yield-calculator.ts
src/scripts/real-return-calculator.ts
src/scripts/safe-withdrawal-calculator.ts
src/scripts/schd-calculator.ts
src/scripts/single-stock-calculator.ts
src/scripts/theme.ts
src/scripts/tool-controller.ts
src/scripts/tool-page.ts
src/scripts/view-calculator.ts
src/styles/content-pages.css
src/styles/global.css
src/styles/guide-links.css
src/styles/tokens.css
src/styles/tool.css
tests/audit-utils.ts
tests/content-pages.spec.ts
tests/dividend-calculator.spec.ts
tests/foundation.spec.ts
tests/schd.spec.ts
tests/seo-ads.spec.ts
tests/tools-11-15.spec.ts
tests/tools-2-5.spec.ts
tests/tools-6-10.spec.ts
tsconfig.json
vitest.config.ts
```

---

## B3-FIX Addendum — Founder Author Bio + Person Schema (2026-12-12)

| Category | Check | Result | Evidence pointer |
|---|---|---|---|
| B3-FIX · Content | About page: "About the author" section — Imran Quraishi, Founder & Editor (honest bio, no fake credentials), verification approach, disclosure, signature with city-level address (Kanpur, UP 208013, India). | **PASS** | `src/pages/about/index.astro` |
| B3-FIX · Content | Contact page: postal address section (publisher address for AdSense). | **PASS** | `src/pages/contact/index.astro` |
| B3-FIX · Schema | JSON-LD: AboutPage + Person (Imran Quraishi, jobTitle, worksFor, PostalAddress); guides `articleSchema` author Organization → Person (both guides). Breadcrumb retained. | **PASS** | `src/data/structured-data.ts` |
| B3-FIX · Tests | Unit suite 75/75 PASS; `astro check` 0 errors; build 24 pages (Node 22). | **PASS** | CI run 2026-12-12 |
| B3-FIX · Deploy | Pushed to `main` → Cloudflare Pages auto-deploy; live `/about/` and `/contact/` verified (200, author section + postal address present, JSON-LD parses). | **PASS** | live curl verification |
