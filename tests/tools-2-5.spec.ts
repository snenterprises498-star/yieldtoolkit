import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { applyThemeAndReload, contrastRatio, layoutAudit, monitorPage, verifyDebouncedInput, type PageMonitor } from './audit-utils';
import { isToolLive, tools } from '../src/data/site';

const auditDir = path.resolve(process.env.AUDIT_DIR ?? 'audit/step-3');
const origin = 'http://127.0.0.1:4321';
const evidence: Record<string, unknown> = {};
const monitors: Array<{ test: string; monitor: PageMonitor }> = [];

const pages = [
  {
    id: 'drip',
    path: '/drip-calculator/',
    title: 'DRIP Calculator | YieldToolkit',
    h1: 'DRIP Calculator',
    primary: '$5,592.18',
    example: '$519.94',
    related: ['/schd-dividend-calculator/', '/dividend-growth-calculator/', '/dividend-calculator/'],
  },
  {
    id: 'monthly-income',
    path: '/monthly-dividend-income-calculator/',
    title: 'Monthly Dividend Calculator | YieldToolkit',
    h1: 'Monthly Dividend Income Calculator',
    primary: '$150,000.00',
    example: '$150,000',
    related: ['/portfolio-dividend-yield-calculator/', '/single-stock-dividend-calculator/', '/dividend-nest-egg-calculator/', '/dividend-calculator/'],
  },
  {
    id: 'portfolio-yield',
    path: '/portfolio-dividend-yield-calculator/',
    title: 'Portfolio Yield Calculator | YieldToolkit',
    h1: 'Portfolio Dividend Yield Calculator',
    primary: '4.00%',
    example: '3.43%',
    related: ['/monthly-dividend-income-calculator/', '/single-stock-dividend-calculator/', '/dividend-calculator/'],
  },
  {
    id: 'single-stock',
    path: '/single-stock-dividend-calculator/',
    title: 'Single-Stock Dividend Calculator | YieldToolkit',
    h1: 'Single Stock Dividend Calculator',
    primary: '$400.00',
    example: '$40.00',
    related: ['/monthly-dividend-income-calculator/', '/portfolio-dividend-yield-calculator/', '/average-cost-calculator/', '/capital-gains-calculator/', '/dividend-calculator/'],
  },
] as const;

test.beforeAll(async () => {
  await mkdir(auditDir, { recursive: true });
});

test.beforeEach(({ page }, testInfo) => {
  monitors.push({ test: testInfo.title, monitor: monitorPage(page) });
});

test('Tool 2 DRIP: 150ms recalc, locked quarterly convention, investment mode, Reset and Copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('/drip-calculator/');
  const primary = page.locator('[data-result-value="primary-value"]');
  await expect(primary).toHaveText('$5,592.18');
  await expect(page.locator('[data-result-value="extra-drip-value"]')).toHaveText('$519.94');
  await expect(page.locator('[data-result-value="ending-shares"]')).toHaveText('137.3246');

  const debounce = await verifyDebouncedInput(page, page.locator('#drip-shares'), '200', '$11,184.36');
  await page.locator('#drip-shares').fill('100');
  await page.locator('#drip-price').fill('25');
  await page.locator('#drip-dps').fill('1');
  await page.locator('#drip-price-growth').fill('0');
  await page.locator('#drip-years').fill('1');
  await expect(primary).toHaveText('$2,601.51');
  await expect(page.locator('[data-result-value="ending-shares"]')).toHaveText('104.0604');
  await expect(page.locator('[data-result-value="non-drip-total"]')).toHaveText('$2,600.00');
  await expect(page.locator('[data-result-value="extra-drip-value"]')).toHaveText('$1.51');

  const mode = page.getByRole('switch', { name: 'Start with an investment amount' });
  await mode.click();
  await expect(page.locator('#drip-investment')).toBeVisible();
  await expect(page.locator('#drip-shares')).toBeHidden();
  await expect(primary).toHaveText('$2,601.51');
  await page.locator('#drip-investment').fill('5000');
  await expect(primary).toHaveText('$5,203.02');
  await expect(page.locator('[data-result-value="ending-shares"]')).toHaveText('208.1208');

  await page.locator('[data-tool-reset]').click();
  await expect(mode).not.toBeChecked();
  await expect(page.locator('#drip-shares')).toBeVisible();
  await expect(page.locator('#drip-shares')).toBeFocused();
  await expect(primary).toHaveText('$5,592.18');
  await page.locator('[data-copy-result]').click();
  await expect(page.locator('[data-copy-label]')).toHaveText('Copied!');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('$5,592.18');
  expect(clipboard).toContain('$519.94');
  expect(clipboard).toContain('Educational only — not investment advice.');
  expect(clipboard).toContain('https://yieldtoolkit.com/drip-calculator/');

  evidence.dripInteraction = {
    debounce,
    fixedPrice: { shares: '104.0604', drip: '$2,601.51', noDripTotal: '$2,600.00', extra: '$1.51' },
    investment5000: { shares: '208.1208', value: '$5,203.02' },
    resetAndCopy: true,
  };
});

test('Tool 3 Monthly Income: both modes, exact yield guard, Reset and Copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('/monthly-dividend-income-calculator/');
  const primary = page.locator('[data-result-value="primary-value"]');
  await expect(primary).toHaveText('$150,000.00');
  await expect(page.locator('[data-result-value="annual-income"]')).toHaveText('$6,000.00');

  await page.locator('#monthly-yield').fill('6');
  await expect(primary).toHaveText('$100,000.00');
  const debounce = await verifyDebouncedInput(page, page.locator('#monthly-target'), '1000', '$200,000.00');
  await page.locator('#monthly-yield').fill('0');
  await expect(page.locator('#monthly-yield-error')).toHaveText('Yield must be greater than 0');
  await expect(primary).toHaveText('$200,000.00');
  await expect(page.locator('[data-tool-status]')).toContainText('last valid result');

  await page.locator('[data-tool-reset]').click();
  await expect(primary).toHaveText('$150,000.00');
  await expect(page.locator('#monthly-target')).toBeFocused();
  const mode = page.getByRole('switch', { name: 'Calculate from an investment amount' });
  await mode.click();
  await expect(page.locator('#monthly-investment')).toBeVisible();
  await expect(page.locator('#monthly-target')).toBeHidden();
  await expect(primary).toHaveText('$500.00');
  await page.locator('#monthly-investment').fill('200000');
  await expect(primary).toHaveText('$666.67');
  await expect(page.locator('[data-result-value="annual-income"]')).toHaveText('$8,000.00');

  await page.locator('[data-copy-result]').click();
  await expect(page.locator('[data-copy-label]')).toHaveText('Copied!');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('$666.67');
  expect(clipboard).toContain('$8,000.00');
  expect(clipboard).toContain('https://yieldtoolkit.com/monthly-dividend-income-calculator/');
  evidence.monthlyInteraction = {
    debounce,
    target1000At6: '$200,000.00',
    zeroYieldError: 'Yield must be greater than 0',
    reverseDefault: '$500.00/month · $6,000.00/year',
    investment200000At6: '$666.67/month · $8,000.00/year',
    resetAndCopy: true,
  };
});

test('Tool 4 Portfolio Yield: benchmark verdicts, optional fields, guards, Reset and Copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('/portfolio-dividend-yield-calculator/');
  const primary = page.locator('[data-result-value="primary-value"]');
  await expect(primary).toHaveText('4.00%');
  await expect(page.locator('[data-result-value="yield-on-cost"]')).toHaveText('3.43%');
  await expect(page.locator('[data-result-row="holding-months"]')).toBeHidden();

  await page.locator('#portfolio-months').fill('6');
  await expect(page.locator('[data-result-row="holding-months"]')).toBeVisible();
  await expect(page.locator('[data-result-value="holding-monthly"]')).toHaveText('$200.00 / month');
  await expect(page.locator('[data-result-value="holding-annualized-yield"]')).toHaveText('8.00%');
  await page.locator('#portfolio-cost').fill('');
  await expect(page.locator('[data-result-row="yield-on-cost"]')).toBeHidden();
  await page.locator('#portfolio-cost').fill('0');
  await expect(page.locator('#portfolio-cost-error')).toHaveText('Cost basis must be greater than 0.');
  await expect(primary).toHaveText('4.00%');

  await page.locator('[data-tool-reset]').click();
  await expect(page.locator('[data-result-row="holding-months"]')).toBeHidden();
  await expect(page.locator('#portfolio-dividends')).toBeFocused();
  const debounce = await verifyDebouncedInput(page, page.locator('#portfolio-dividends'), '600', '2.00%');
  await expect(page.locator('[data-result-value="verdict"]')).toContainText('below the 3–4%');
  await page.locator('#portfolio-dividends').fill('2400');
  await expect(primary).toHaveText('8.00%');
  await expect(page.locator('[data-result-value="verdict"]')).toContainText('above the 3–4%');
  await page.locator('#portfolio-value').fill('0');
  await expect(page.locator('#portfolio-value-error')).toHaveText('Portfolio value must be greater than 0.');
  await expect(primary).toHaveText('8.00%');

  await page.locator('[data-tool-reset]').click();
  await expect(primary).toHaveText('4.00%');
  await page.locator('[data-copy-result]').click();
  await expect(page.locator('[data-copy-label]')).toHaveText('Copied!');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('4.00%');
  expect(clipboard).toContain('3.43%');
  expect(clipboard).toContain('at the top of the 3–4%');
  evidence.portfolioInteraction = {
    debounce,
    defaultVerdict: 'at the top of the 3–4% common benchmark range',
    sixMonthPace: '$200.00 / month · 8.00%',
    optionalCostHidesRows: true,
    valueAndCostGuards: true,
    resetAndCopy: true,
  };
});

test('Tool 5 Single Stock: derived quarterly DPS, confirmed $40 per $1,000, guard, Reset and Copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('/single-stock-dividend-calculator/');
  const primary = page.locator('[data-result-value="primary-value"]');
  await expect(primary).toHaveText('$400.00');
  await expect(page.locator('[data-result-value="shares-bought"]')).toHaveText('200');
  await expect(page.locator('[data-result-value="income-per-1000"]')).toHaveText('$40.00 / year');
  await expect(page.locator('#stock-quarterly-dps')).toHaveValue('0.50');
  await expect(page.locator('#stock-quarterly-dps')).toHaveAttribute('readonly', '');

  const debounce = await verifyDebouncedInput(page, page.locator('#stock-price'), '25', '$800.00');
  await expect(page.locator('[data-result-value="income-per-1000"]')).toHaveText('$80.00 / year');
  await page.locator('#stock-dps').fill('4');
  await expect(primary).toHaveText('$1,600.00');
  await expect(page.locator('#stock-quarterly-dps')).toHaveValue('1.00');
  await expect(page.locator('[data-result-value="income-per-1000"]')).toHaveText('$160.00 / year');
  await page.locator('#stock-price').fill('0');
  await expect(page.locator('#stock-price-error')).toHaveText('Price must be greater than 0');
  await expect(primary).toHaveText('$1,600.00');

  await page.locator('[data-tool-reset]').click();
  await expect(primary).toHaveText('$400.00');
  await expect(page.locator('#stock-quarterly-dps')).toHaveValue('0.50');
  await expect(page.locator('#stock-price')).toBeFocused();
  await page.locator('[data-copy-result]').click();
  await expect(page.locator('[data-copy-label]')).toHaveText('Copied!');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('$400.00');
  expect(clipboard).toContain('Annual income per $1,000 invested: $40.00');
  expect(clipboard).toContain('Dividend yield: 4.00%');
  await page.locator('#stock-investment').fill('0');
  await expect(primary).toHaveText('$0.00');
  await expect(page.locator('[data-result-value="shares-bought"]')).toHaveText('0');
  evidence.singleStockInteraction = {
    debounce,
    arithmeticCorrection: '$50 price / $2 DPS = 4% yield = $40 per $1,000 (user confirmed)',
    derivedQuarterlyDps: true,
    zeroInvestmentSafe: true,
    resetAndCopy: true,
  };
});

test('all four tools use the shared selection-based Copy fallback and remove its temporary textarea', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'clipboard', { configurable: true, get: () => undefined });
    (document as Document & { execCommand?: (command: string) => boolean }).execCommand = (command) => {
      if (command !== 'copy') return false;
      const textarea = document.querySelector('textarea');
      document.documentElement.dataset.fallbackCopy = textarea?.value ?? '';
      return Boolean(textarea?.value);
    };
  });
  const fallbackEvidence: Array<Record<string, unknown>> = [];
  for (const config of pages) {
    await page.goto(config.path);
    await page.locator('[data-copy-result]').click();
    await expect(page.locator('[data-copy-label]')).toHaveText('Copied!');
    await expect(page.locator('[data-copy-status]')).toHaveText('Calculator result copied to clipboard.');
    await expect(page.locator('textarea')).toHaveCount(0);
    const copied = await page.locator('html').getAttribute('data-fallback-copy');
    expect(copied).toContain(config.primary);
    expect(copied).toContain('Educational only — not investment advice.');
    fallbackEvidence.push({ route: config.path, copiedPrimary: config.primary, temporaryTextareaRemoved: true });
  }
  evidence.clipboardFallback = fallbackEvidence;
});

test('content, cluster cross-links, homepage reachability, and sixteen-tool sitemap leaves no orphan tools', async ({ page }) => {
  test.setTimeout(180_000);
  const contentEvidence: Array<Record<string, unknown>> = [];
  const graph = new Map<string, string[]>([['/schd-dividend-calculator/', ['/drip-calculator/', '/dividend-growth-calculator/']]]);
  for (const config of pages) graph.set(config.path, [...config.related]);

  await page.goto('/');
  await expect(page.locator('.tool-index__entry[href]')).toHaveCount(16);
  const homeHrefs = await page.locator('.tool-index__entry[href]').evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  for (const href of graph.keys()) expect(homeHrefs).toContain(href);

  for (const config of pages) {
    await page.goto(config.path);
    await expect(page).toHaveTitle(config.title);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(config.h1);
    await expect(page.locator('[data-result-value="primary-value"]')).toHaveText(config.primary);
    const words = await page.locator('[data-tool-article]').evaluate((article) =>
      (article.textContent ?? '').trim().split(/\s+/).filter(Boolean).length,
    );
    expect(words).toBeGreaterThanOrEqual(400);
    expect(words).toBeLessThanOrEqual(800);
    await expect(page.locator('.faq-item')).toHaveCount(5);
    for (const summary of await page.locator('.faq-item summary').all()) await expect(summary).toBeVisible();
    await expect(page.locator('.example-ledger')).toContainText(config.example);
    await expect(page.locator('.article-disclaimer')).toContainText('Educational only — not investment advice');
    await expect(page.locator('[data-tool-article] a[href="/"]')).toHaveCount(1);
    const related = await page.locator('.related-tools a').evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
    expect(related).toEqual([...config.related]);
    for (const href of related) expect((await page.request.get(`${origin}${href}`)).status()).toBe(200);
    const html = await page.content();
    expect(html).toContain('<!-- data last updated Dec 2026 -->');
    expect(html).toContain('application/ld+json');
    contentEvidence.push({ route: config.path, title: config.title, words, faqs: 5, related });
  }

  await page.goto('/drip-calculator/');
  await Promise.all([page.waitForURL('**/schd-dividend-calculator/'), page.locator('.related-tools a[href="/schd-dividend-calculator/"]').click()]);
  await Promise.all([page.waitForURL('**/drip-calculator/'), page.locator('.related-tools a[href="/drip-calculator/"]').click()]);

  const sitemap = await (await page.request.get(`${origin}/sitemap.xml`)).text();
  const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => new URL(match[1]!).pathname);
  const contentRoutes = ['/about/','/contact/','/privacy-policy/','/terms-disclaimer/','/faq/','/guides/dividend-calculators-how-to/','/guides/schd-dividend-investing-basics/'];
  expect(sitemapUrls.sort()).toEqual(['/', ...tools.filter(isToolLive).map((tool) => tool.href), ...contentRoutes].sort());
  evidence.contentAndCluster = {
    pages: contentEvidence,
    graph: Object.fromEntries(graph),
    homepageLiveLinks: homeHrefs,
    incomingClusterLinks: Object.fromEntries([...graph.keys()].map((href) => [href, [...graph.values()].flat().filter((target) => target === href).length])),
    sitemapUrls,
  };
});

test('all four tools: 320 / 768 / 1440 in light and dark have clean layouts and presentation captures', async ({ page }) => {
  test.setTimeout(600_000);
  const results: Array<Record<string, unknown>> = [];
  for (const config of pages) {
    for (const theme of ['light', 'dark'] as const) {
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(config.path);
        await applyThemeAndReload(page, theme);
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: path.join(auditDir, `${config.id}-${width}-${theme}-full.jpg`),
          fullPage: true,
          type: 'jpeg',
          quality: 84,
        });

        const initial = await layoutAudit(page);
        expect(initial.horizontalOverflow).toBe(false);
        expect(initial.overflowElements).toEqual([]);
        expect(initial.undersizedTargets).toEqual([]);
        let curveContrasts: number[] = [];

        if (config.id === 'drip') {
          const chart = page.locator('[data-growth-chart]');
          const curveData = await chart.evaluate((element) => {
            const paths = Array.from(element.querySelectorAll<SVGPathElement>('[data-series-path]'));
            return {
              d: paths.map((item) => item.getAttribute('d') ?? ''),
              strokes: paths.map((item) => getComputedStyle(item).stroke),
              background: getComputedStyle(element).backgroundColor,
            };
          });
          expect(curveData.d).toHaveLength(2);
          expect(curveData.d[0]).not.toBe(curveData.d[1]);
          curveData.d.forEach((d) => {
            expect(d).not.toMatch(/NaN|Infinity/);
            expect(d.match(/L/g)).toHaveLength(10);
          });
          curveContrasts = curveData.strokes.map((stroke) => contrastRatio(stroke, curveData.background));
          curveContrasts.forEach((ratio) => expect(ratio).toBeGreaterThanOrEqual(3));
          await chart.screenshot({ path: path.join(auditDir, `drip-chart-${width}-${theme}.png`) });
          await chart.locator('.chart-data summary').click();
          await expect(chart.locator('tbody tr')).toHaveCount(11);
          await expect(chart.locator('tbody tr').last()).toContainText('$5,592.18');
          await expect(chart.locator('tbody tr').last()).toContainText('$5,072.24');
        }

        await page.locator('.faq-item').evaluateAll((items) => items.forEach((item) => { (item as HTMLDetailsElement).open = true; }));
        const expanded = await layoutAudit(page);
        expect(expanded.horizontalOverflow).toBe(false);
        expect(expanded.undersizedTargets).toEqual([]);
        results.push({ route: config.path, width, theme, ...initial, expandedOverflow: expanded.horizontalOverflow, curveContrasts: curveContrasts.map((ratio) => Math.round(ratio * 100) / 100) });
      }
    }
  }
  evidence.responsive = results;
});

test('axe WCAG A/AA passes all four tools in both themes, expanded content, and validation states', async ({ page }) => {
  test.setTimeout(360_000);
  const scans: Array<Record<string, unknown>> = [];
  const invalidInputs: Record<string, { selector: string; value: string }> = {
    drip: { selector: '#drip-shares', value: '-1' },
    'monthly-income': { selector: '#monthly-yield', value: '0' },
    'portfolio-yield': { selector: '#portfolio-value', value: '0' },
    'single-stock': { selector: '#stock-price', value: '0' },
  };

  for (const config of pages) {
    for (const width of [320, 1440]) {
      for (const theme of ['light', 'dark'] as const) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(config.path);
        await applyThemeAndReload(page, theme);
        await page.locator('.faq-item, .chart-data').evaluateAll((items) => items.forEach((item) => { (item as HTMLDetailsElement).open = true; }));
        const result = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
          .analyze();
        const violations = result.violations.map((item) => ({ id: item.id, impact: item.impact, targets: item.nodes.map((node) => node.target) }));
        expect(violations).toEqual([]);
        scans.push({ route: config.path, width, theme, state: 'expanded', violations, passedRules: result.passes.length });
      }
    }
    await page.setViewportSize({ width: 320, height: 900 });
    const invalid = invalidInputs[config.id]!;
    await page.locator(invalid.selector).fill(invalid.value);
    await expect(page.locator('[data-tool-status]')).toBeVisible();
    const errorState = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const violations = errorState.violations.map((item) => ({ id: item.id, impact: item.impact, targets: item.nodes.map((node) => node.target) }));
    expect(violations).toEqual([]);
    await page.locator(`[data-field-name="${(await page.locator(invalid.selector).getAttribute('name'))!}"]`).screenshot({
      path: path.join(auditDir, `${config.id}-validation-320.png`),
    });
    scans.push({ route: config.path, width: 320, theme: 'dark', state: 'validation', violations, passedRules: errorState.passes.length });
  }
  evidence.axe = scans;
});

test.afterAll(async () => {
  const network = {
    monitoredTests: monitors.length,
    externalRequests: monitors.flatMap((entry) => entry.monitor.externalRequests),
    consoleProblems: monitors.flatMap((entry) => entry.monitor.consoleProblems),
    failedRequests: monitors.flatMap((entry) => entry.monitor.failedRequests),
  };
  expect(network.externalRequests).toEqual([]);
  expect(network.consoleProblems).toEqual([]);
  expect(network.failedRequests).toEqual([]);
  evidence.network = network;
  await writeFile(path.join(auditDir, 'tools-2-5-browser-evidence.json'), `${JSON.stringify(evidence, null, 2)}\n`);
});
