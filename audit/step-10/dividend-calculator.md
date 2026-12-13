# Dividend Calculator — implementation and verification

**Route:** `/dividend-calculator/`
**Status:** PASS (local build; not pushed)
**Canonical:** `https://yieldtoolkit.com/dividend-calculator/`

## Implementation

- Added the generic calculator using the shared ToolLayout, input/result components, browser-side controller, semantic responsive yearly table, and shared FAQ rendering.
- Registered tool 16 in `src/data/site.ts`, navigation, homepage Dividend Income group, footer, FAQ page, dividend field guide, and reciprocal related-tool links. Updated `public/sitemap.xml` to 24 trailing-slashed canonical URLs.
- Added `BreadcrumbList`, `FAQPage` (9 visible FAQs), and `SoftwareApplication` JSON-LD. No dependencies added; no analytics, AdSense meta, ads.txt, or existing calculator formulas changed.
- Article body and visible FAQ text are **1,677 words** by the browser content-page check (within the requested 1,400–1,700 range).

## Binding formula checks

All amounts below are calculated at full precision and formatted to cents; the unit tests assert the required exact cents.

| Case | Settings | Year 1 | Year 10 | Total dividends | Ending value | Final yield on cost |
|---|---|---:|---:|---:|---:|---:|
| A | 0% growth, DRIP off | $400.00 | $400.00 | $4,000.00 | $10,000.00 | — |
| B | 5% growth, DRIP off | $400.00 | $620.53 | $5,031.16 | $10,000.00 | 6.2053% |
| C | 0% growth, DRIP on | $400.00 | $569.32 | $4,802.44 | $14,802.44 | — |
| D | 5% growth, DRIP on | $400.00 | $954.34 | $6,333.68 | $16,333.68 | — |
| E | 3% growth, DRIP on | $400.00 | $776.58 | $5,656.22 | $15,656.22 | — |

## Verification results

- `npm test`: **83/83 passed**, including the new eight tests and all five binding cases.
- `npm run check`: **0 errors, 0 warnings, 0 hints**.
- `npx tsc --noEmit`: passed.
- `npm run build`: passed, **25 generated pages** (24 sitemap URLs plus the 404 page).
- New-page Playwright coverage: **3/3 passed**—SSR metadata/schema/word count, interactive A–D output and dynamic yearly table, mobile/desktop widths with light/dark themes, and axe WCAG A/AA scans at 320 and 1,440 px in both themes. No page errors or console errors.
- Route, metadata/schema parity, sitemap/navigation, and reciprocal related-link checks passed in focused Playwright runs; `/dividend-calculator/` returns HTTP 200 and the sitemap contains its canonical URL.
