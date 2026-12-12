import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { SCHD_DEFAULT_FORM_STATE } from '../src/lib/calculators/schd';

const auditDir = path.resolve(process.env.AUDIT_DIR ?? 'audit/step-2');
const toolPath = '/schd-dividend-calculator/';
const origin = 'http://127.0.0.1:4321';
const evidence: Record<string, unknown> = {};

function monitorPage(page: Page) {
  const externalRequests: string[] = [];
  const consoleProblems: string[] = [];
  const failedRequests: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) {
      externalRequests.push(url);
    }
  });
  page.on('pageerror', (error) => consoleProblems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleProblems.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on('requestfailed', (request) => failedRequests.push(request.url()));
  return { externalRequests, consoleProblems, failedRequests };
}

async function layoutAudit(page: Page) {
  return page.evaluate(() => {
    const width = window.innerWidth;
    const overflowElements = Array.from(document.body.querySelectorAll<HTMLElement>('*'))
      .filter((element) => {
        if (element.closest('.skip-link, svg, .chart-data__scroll')) return false;
        if (element.closest('details:not([open])') && !element.matches('summary')) return false;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) return false;
        return rect.left < -1 || rect.right > width + 1;
      })
      .map((element) => ({ tag: element.tagName, className: element.className, text: element.textContent?.trim().slice(0, 50) }));

    const undersizedTargets = Array.from(document.querySelectorAll<HTMLElement>('a, button, summary, input, select, [tabindex="0"]'))
      .filter((element) => {
        if (element.classList.contains('skip-link')) return false;
        if (element.closest('details:not([open])') && !element.matches('summary')) return false;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) return false;
        return rect.width < 43.5 || rect.height < 43.5;
      })
      .map((element) => ({
        label: element.getAttribute('aria-label') ?? element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 50),
        id: element.id,
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
      }));

    return {
      viewportWidth: width,
      documentScrollWidth: document.documentElement.scrollWidth,
      horizontalOverflow: document.documentElement.scrollWidth > width,
      overflowElements,
      undersizedTargets,
    };
  });
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function contrastRatio(foreground: string, background: string): number {
  const parse = (color: string) => (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const fg = parse(foreground);
  const bg = parse(background);
  const luminance = (rgb: number[]) => 0.2126 * channelLuminance(rgb[0]!) + 0.7152 * channelLuminance(rgb[1]!) + 0.0722 * channelLuminance(rgb[2]!);
  const [high, low] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (high! + 0.05) / (low! + 0.05);
}

test.beforeAll(async () => {
  await mkdir(auditDir, { recursive: true });
});

test('SCHD recalculates after a 150ms debounce, models standard quarterly DRIP, and toggles modes', async ({ page }) => {
  const monitor = monitorPage(page);
  await page.goto(toolPath);
  await expect(page).toHaveTitle('SCHD Dividend Calculator | YieldToolkit');
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
  const primary = page.locator('[data-result-value="primary-value"]');
  await expect(primary).toHaveText('$7,270.98');

  const shares = page.locator('#schd-shares');
  const immediate = await shares.evaluate((element) => {
    const input = element as HTMLInputElement;
    input.value = '200';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    const root = document.querySelector('[data-calculator="schd"]')!;
    return {
      primary: document.querySelector('[data-result-value="primary-value"]')?.textContent,
      busy: root.getAttribute('aria-busy'),
    };
  });
  expect(immediate).toEqual({ primary: '$7,270.98', busy: 'true' });

  const started = Date.now();
  await expect(primary).toHaveText('$14,541.95', { timeout: 2_000 });
  const elapsedMs = Date.now() - started;
  expect(elapsedMs).toBeLessThan(2_000);
  await expect(page.locator('[data-result-value="annual-income"]')).toHaveText('$224.00');
  await expect(page.locator('[data-result-value="quarterly-income"]')).toHaveText('$56.00');
  await expect(page.locator('[data-result-value="monthly-income"]')).toHaveText('$18.67');

  await shares.fill('100');
  await page.locator('#schd-price').fill('25');
  await page.locator('#schd-dps').fill('1');
  await page.locator('#schd-price-growth').fill('0');
  await page.locator('#schd-dividend-growth').fill('0');
  await page.locator('#schd-years').fill('1');
  await expect(primary).toHaveText('$2,601.51');
  await expect(page.locator('[data-result-value="ending-shares"]')).toHaveText('104.0604');
  await expect(page.locator('[data-result-value="drip-dividends"]')).toHaveText('$101.51');

  const dripSwitch = page.getByRole('switch', { name: 'Reinvest dividends (DRIP)' });
  await dripSwitch.click();
  await expect(dripSwitch).not.toBeChecked();
  await expect(primary).toHaveText('$2,500.00');
  await expect(page.locator('[data-result-value="primary-note"]')).toContainText('$100.00 cash dividends');
  await dripSwitch.click();
  await expect(primary).toHaveText('$2,601.51');

  expect(monitor.externalRequests).toEqual([]);
  expect(monitor.consoleProblems).toEqual([]);
  expect(monitor.failedRequests).toEqual([]);
  evidence.interaction = {
    debounceImmediateSnapshot: immediate,
    updateWaitMs: elapsedMs,
    doubledSharesPrimary: '$14,541.95',
    fixedPriceQuarterlyDrip: { endingShares: '104.0604', value: '$2,601.51', dividends: '$101.51' },
    dripOffPrimary: '$2,500.00',
  };
  evidence.network = monitor;
});

test('validation retains the last valid projection, huge values stay finite, and Reset restores everything', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 900 });
  await page.goto(toolPath);
  const primary = page.locator('[data-result-value="primary-value"]');
  const shares = page.locator('#schd-shares');
  const error = page.locator('#schd-shares-error');

  await shares.fill('-5');
  await expect(error).toBeVisible();
  await expect(error).toHaveText('Enter a number greater than 0.');
  await expect(shares).toHaveAttribute('aria-invalid', 'true');
  await expect(primary).toHaveText('$7,270.98');
  await expect(page.locator('[data-tool-status]')).toContainText('last valid projection');
  await page.locator('[data-field-name="shares"]').screenshot({ path: path.join(auditDir, 'schd-validation-320-light.png') });

  await shares.fill('');
  await expect(error).toHaveText('Enter the number of SCHD shares.');
  await expect(primary).toHaveText('$7,270.98');
  await shares.fill('1000000000');
  await expect(page.locator('[data-result-value="annual-income"]')).toHaveText('$1,120,000,000.00');
  await expect(error).not.toBeVisible();
  const hugeValue = await primary.textContent();
  expect(hugeValue).not.toMatch(/NaN|Infinity/);
  expect((await layoutAudit(page)).horizontalOverflow).toBe(false);

  await page.locator('[data-tool-reset]').click();
  await expect(primary).toHaveText('$7,270.98');
  await expect(error).not.toBeVisible();
  await expect(page.getByRole('switch')).toBeChecked();
  await expect(shares).toBeFocused();
  for (const [field, value] of Object.entries(SCHD_DEFAULT_FORM_STATE)) {
    if (field === 'drip') continue;
    await expect(page.locator(`[data-field="${field}"]`)).toHaveValue(String(value));
  }
  evidence.validationAndReset = {
    negativeMessage: 'Enter a number greater than 0.',
    emptyMessage: 'Enter the number of SCHD shares.',
    retainedPrimaryOnInvalid: '$7,270.98',
    billionShareAnnualIncome: '$1,120,000,000.00',
    billionSharePrimary: hugeValue,
    resetRestoredAllDefaults: true,
    resetFocusedFirstInput: true,
  };
});

test('Copy writes a complete plain-English result; SEO, 400–800 words, worked example, and FAQ are present', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto(toolPath);
  await page.locator('[data-copy-result]').click();
  await expect(page.locator('[data-copy-label]')).toHaveText('Copied!');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain('100 shares');
  expect(clipboard).toContain('$7,270.98');
  expect(clipboard).toContain('$5,619.69');
  expect(clipboard).toContain('Educational only — not investment advice.');
  expect(clipboard).toContain('https://yieldtoolkit.com/schd-dividend-calculator/');

  const content = await page.locator('[data-tool-article]').evaluate((article) => ({
    words: (article.textContent ?? '').trim().split(/\s+/).filter(Boolean).length,
    homeLinks: article.querySelectorAll('a[href="/"]').length,
  }));
  expect(content.words).toBeGreaterThanOrEqual(400);
  expect(content.words).toBeLessThanOrEqual(800);
  expect(content.homeLinks).toBeGreaterThanOrEqual(2);
  await expect(page.locator('.example-ledger')).toContainText('$7,270.98');
  await expect(page.locator('.example-ledger')).toContainText('$5,619.69');
  await expect(page.locator('.faq-item')).toHaveCount(5);
  for (const summary of await page.locator('.faq-item summary').all()) await expect(summary).toBeVisible();
  await page.locator('.faq-item').nth(1).locator('summary').click();
  await expect(page.locator('.faq-item').nth(1).locator('.faq-answer')).toBeVisible();
  await expect(page.locator('.article-disclaimer')).toContainText('Educational only — not investment advice');
  await expect(page.locator('.reference-note')).toContainText('data last updated Dec 2026');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://yieldtoolkit.com/schd-dividend-calculator/');
  const renderedHtml = await page.content();
  expect(renderedHtml).toContain('<!-- data last updated Dec 2026 -->');
  expect(renderedHtml).toContain('application/ld+json');

  evidence.copyAndContent = {
    clipboardVerified: true,
    clipboardCharacters: clipboard.length,
    articleWords: content.words,
    articleHomeLinks: content.homeLinks,
    faqItems: 5,
    workedExampleVerified: true,
    seoTitle: await page.title(),
  };
});

test('Copy falls back safely when the async Clipboard API is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'clipboard', { configurable: true, get: () => undefined });
    (document as Document & { execCommand?: (command: string) => boolean }).execCommand = (command) => command === 'copy';
  });
  await page.goto(toolPath);
  await page.locator('[data-copy-result]').click();
  await expect(page.locator('[data-copy-label]')).toHaveText('Copied!');
  await expect(page.locator('[data-copy-status]')).toHaveText('Calculator result copied to clipboard.');
  await expect(page.locator('textarea')).toHaveCount(0);
  evidence.clipboardFallback = { asyncClipboardUnavailable: true, legacyCopySucceeded: true, temporaryTextareaRemoved: true };
});

test('320 / 768 / 1440 layouts and light/dark charts have no page overflow, small targets, or unreadable curves', async ({ page }) => {
  test.setTimeout(180_000);
  const results: Array<Record<string, unknown>> = [];
  for (const theme of ['light', 'dark'] as const) {
    for (const width of [320, 768, 1440]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(toolPath);
      await page.evaluate((selected) => localStorage.setItem('yieldtoolkit-theme', selected), theme);
      await page.reload();
      await page.evaluate(() => document.fonts.ready);
      await page.screenshot({ path: path.join(auditDir, `schd-${width}-${theme}-full.png`), fullPage: true });

      const initialLayout = await layoutAudit(page);
      expect(initialLayout.horizontalOverflow).toBe(false);
      expect(initialLayout.overflowElements).toEqual([]);
      expect(initialLayout.undersizedTargets).toEqual([]);

      const chart = page.locator('[data-growth-chart]');
      const curves = await chart.evaluate((element) => {
        const paths = Array.from(element.querySelectorAll<SVGPathElement>('[data-series-path]'));
        return {
          d: paths.map((path) => path.getAttribute('d') ?? ''),
          strokes: paths.map((path) => getComputedStyle(path).stroke),
          background: getComputedStyle(element).backgroundColor,
        };
      });
      expect(curves.d).toHaveLength(2);
      expect(curves.d[0]).not.toBe(curves.d[1]);
      curves.d.forEach((d) => {
        expect(d).not.toMatch(/NaN|Infinity/);
        expect(d.match(/L/g)).toHaveLength(10);
      });
      const contrasts = curves.strokes.map((stroke) => contrastRatio(stroke, curves.background));
      contrasts.forEach((ratio) => expect(ratio).toBeGreaterThanOrEqual(3));
      await chart.screenshot({ path: path.join(auditDir, `schd-chart-${width}-${theme}.png`) });

      await chart.locator('.chart-data summary').click();
      await expect(chart.locator('tbody tr')).toHaveCount(11);
      await expect(chart.locator('tbody tr').last()).toContainText('$7,270.98');
      await expect(chart.locator('tbody tr').last()).toContainText('$5,619.69');
      const openTableLayout = await layoutAudit(page);
      expect(openTableLayout.horizontalOverflow).toBe(false);
      expect(openTableLayout.undersizedTargets).toEqual([]);
      await chart.locator('.chart-data summary').click();
      results.push({ width, theme, ...initialLayout, curveContrasts: contrasts.map((value) => Math.round(value * 100) / 100), tableRows: 11 });
    }
  }
  evidence.responsiveAndCharts = results;
});

test('axe WCAG A/AA scans pass with all SCHD content expanded and in validation state', async ({ page }) => {
  test.setTimeout(180_000);
  const scans: Array<Record<string, unknown>> = [];
  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ['light', 'dark'] as const) {
      await page.goto(toolPath);
      await page.evaluate((selected) => localStorage.setItem('yieldtoolkit-theme', selected), theme);
      await page.reload();
      await page.locator('.faq-item, .chart-data').evaluateAll((details) => {
        details.forEach((item) => { (item as HTMLDetailsElement).open = true; });
      });
      const result = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
      const violations = result.violations.map((item) => ({ id: item.id, impact: item.impact, nodes: item.nodes.map((node) => node.target) }));
      expect(violations).toEqual([]);
      scans.push({ width, theme, state: 'expanded', violationCount: violations.length, violations, passedRules: result.passes.length });
    }
  }
  await page.setViewportSize({ width: 320, height: 900 });
  await page.locator('#schd-shares').fill('-5');
  const errorState = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze();
  expect(errorState.violations).toEqual([]);
  scans.push({ width: 320, theme: 'dark', state: 'validation-error', violationCount: 0, violations: [], passedRules: errorState.passes.length });
  evidence.axe = scans;
});

test.afterAll(async () => {
  const filename = process.env.AUDIT_DIR ? 'schd-browser-evidence.json' : 'browser-evidence.json';
  await writeFile(path.join(auditDir, filename), `${JSON.stringify(evidence, null, 2)}\n`);
});
