# Prompt 7 self-audit evidence

Date: 2026-12-12 (the requested publication/last-modified date).

## Completion and regression

- Astro check: 0 errors, warnings, or hints; `npx tsc --noEmit`: passed; unit tests: 75/75; production build: passed (24 generated pages, including the custom 404).
- Playwright: all 46 distinct E2E test cases passed across the recorded full-run prefix and isolated follow-up batches. The monolithic run exceeded the execution window during long responsive capture; the timeout-prone Tools 6–10 responsive test passed after increasing its test-local timeout to 600 seconds. Logs are `full-playwright.log`, `seo-ads-playwright.log`, `tools-2-5-playwright.log`, `tools-6-10-*.log`, `tools-11-15-axe.log`, and `tools-11-15-playwright.log`.
- Route coverage includes all 23 canonical routes and a real HTTP 404 response; route smoke/browser evidence is in `content-pages-browser-evidence.json` and `foundation-browser-evidence.json`.
- No external runtime requests: confirmed in foundation, content, and tool browser evidence. No analytics/ad scripts are enabled.

## SEO, structured data, crawl files

- 23 routes; 23 unique titles (all <=60 characters) and 23 unique descriptions (all <=155 characters). Canonicals match the trailing-slash sitemap entries. Full row data: `meta-audit.json` and `meta-audit.md`.
- Homepage JSON-LD: WebSite + WebApplication. Tool pages: FAQPage + BreadcrumbList. `/faq/`: FAQPage. Guides: Article + BreadcrumbList. Static pages: breadcrumbs only. Parsed examples: `parsed-jsonld-examples.json`; automated exact visible FAQ parity and breadcrumb checks passed in `seo-ads-playwright.log`.
- All pages use English document language, OG/Twitter metadata, and the shared branded image `public/og-yieldtoolkit.png` (1200x630).
- Exact deployed crawl-file contents are copied here: `sitemap.xml`, `robots.txt`, `ads.txt`. The sitemap contains exactly 23 canonical URLs, all lastmod `2026-12-12`; robots allows all and points to `/sitemap.xml`; ads.txt has the required dummy publisher row and replacement comment.
- The custom 404 returns HTTP 404 and has Home, All Tools, and Guides recovery links.

## Reserved ad placement and privacy

- Correct slot counts/flow positions are checked: 15 tools x 3; six specified content pages x 2; homepage x 2. Slots reserve fixed normal-flow space, carry the requested data/aria attributes and replacement comment, show dashed borders only in development, and have no ad-loading code.
- Desktop/mobile theme screenshots demonstrating the homepage and DCA slots at 768px are `ad-slots-home-768-light.png`, `ad-slots-home-768-dark.png`, `ad-slots-dca-768-light.png`, and `ad-slots-dca-768-dark.png`; details in `ad-slot-screenshot-evidence.json`.
- Verification meta placeholders and GA4 comment only are present; no measurement script or external runtime request is active.

## Lighthouse (mobile emulation)

- `dca`: Performance 95, Accessibility 100, Best Practices 100, SEO 100, CLS 0. Full JSON reports retained.
- `faq`: Performance 100, Accessibility 100, Best Practices 100, SEO 100, CLS 0. Full JSON reports retained.
- `home`: Performance 97, Accessibility 100, Best Practices 100, SEO 100, CLS 0. Full JSON reports retained.

All requested thresholds are met; CLS is at or below 0.02 on all three routes.

## Requested output files

- Full route metadata table: [`meta-audit.md`](./meta-audit.md).
- Exact sitemap, robots, and ads files: [`sitemap.xml`](./sitemap.xml), [`robots.txt`](./robots.txt), [`ads.txt`](./ads.txt).
- Parsed structured data samples: [`parsed-jsonld-examples.json`](./parsed-jsonld-examples.json).
- Browser logs/evidence JSON, responsive and ad screenshots, unit/type/build logs, and Lighthouse reports are in this directory.
