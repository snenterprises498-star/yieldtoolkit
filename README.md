# YieldToolkit

The source of [yieldtoolkit.com](https://yieldtoolkit.com): 27 dividend, investing and retirement calculators, two guides and five info pages. Built with Astro as plain static files. All math runs in the visitor's browser.

## Commands

Needs Node 22.23.4 or newer.

```bash
npm ci
npm run dev        # work on the site at localhost:4321
npm run check      # types
npm run test       # formulas and payout data
npm run build      # writes dist/
npx playwright install chromium   # once
npm run test:e2e   # opens every page and uses every calculator (needs a build first)
```

Cloudflare Pages builds each push: build command `npm run build`, output `dist`, `NODE_VERSION=22.23.4`. A push to `main` goes live. Any other branch gets a preview address.

## Where things are

| Path | What it is |
|---|---|
| `src/data/site.ts` | The list of tools, guides and pages. Menu, footer, homepage and sitemap all read it |
| `src/pages/<name>-calculator/index.astro` | One page: title, form fields, result rows and the article under it |
| `src/lib/calculators/<name>.ts` | The formula, the starting values and the text for "Copy result" |
| `src/lib/calculators/example.ts` | Runs a calculator inside an article, so examples in the text always match the tool |
| `src/data/funds.json` | ETF payouts, prices and dates |
| `src/data/updated.ts` | The "Updated" date on pages without fund data. Change it when you really edit them |
| `public/_redirects` | Old addresses. Never remove a line |
| `tests/site.spec.ts` | Browser tests. New tools are picked up from `site.ts` |

### Add a calculator

1. Write the formula in `src/lib/calculators/` and a test in `calculators.test.ts`.
2. Copy a similar page folder and change it. Titles stay under 60 characters, descriptions between 100 and 155.
3. Add it to `src/data/site.ts`.
4. Run `npm run build`, then `node scripts/og-images.mjs` for the share picture.
5. Run `check`, `test`, `build` and `test:e2e`.

## Payout data

`.github/workflows/payouts.yml` runs on weekday evenings (US time). It reads the public pages of Vanguard (VOO), J.P. Morgan (JEPI, JEPQ) and NEOS (QQQI, SPYI), adds new payouts to `funds.json`, runs the tests and commits. That commit starts a new build.

It stops and opens a GitHub issue when a number looks wrong: a payout far from the usual size, a changed old payout, a bad date or a price that doubled or halved.

**SCHD is done by hand**, because Schwab blocks programs. After each payout (late March, June, September, mid December) add a line at the top of `SCHD.payouts` in `src/data/funds.json` and change `checked`, `price` and `priceDate`:

```json
{ "ex": "2027-03-24", "pay": "2027-03-29", "amount": 0.2600 }
```

An issue reminds you if you forget. To run the update yourself: `node scripts/update-payouts.mjs --dry`.

## Every November

The IRS publishes new limits. Update:

- `LIMITS` in `src/lib/calculators/401k.ts`, and the year in the title and text of that page
- `RULES_2027` and `START_YEAR` in `src/lib/calculators/trump-account.ts`
- the Morningstar withdrawal rate (usually in December) on the FIRE and withdrawal rate pages

## Ads and analytics

Google Analytics (`G-XLTYC442W5`) and the AdSense script are in `src/layouts/BaseLayout.astro`. In the EEA, the UK and Switzerland their cookies are off until a consent message allows them. That message is switched on in AdSense under Privacy & messaging. If you add another service, update the privacy policy first.

## Older documents

`design.md` describes colors, type and spacing and is still valid. `QA-REPORT.md` and `audit/` are from the first version with 16 tools.
