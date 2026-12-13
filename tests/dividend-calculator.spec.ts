import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const origin = 'http://127.0.0.1:4321';

test('Dividend Calculator renders the required content, schema, and default scenario', async ({ page, request }) => {
  const errors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  const response = await request.get(`${origin}/dividend-calculator/`);
  expect(response.status()).toBe(200);

  await page.goto('/dividend-calculator/');
  await expect(page).toHaveTitle('Dividend Calculator | YieldToolkit');
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', 'https://yieldtoolkit.com/dividend-calculator/');
  await expect(page.locator('[data-calculator="dividend-calculator"]')).toHaveAttribute('data-hydrated', 'true');
  await expect(page.locator('[data-result-value="primary-value"]')).toHaveText('$15,656.22');
  await expect(page.locator('[data-result-value="year-one-income"]')).toHaveText('$400.00');
  await expect(page.locator('[data-result-value="final-year-income"]')).toHaveText('$776.58');
  await expect(page.locator('[data-result-value="total-dividends"]')).toHaveText('$5,656.22');
  await expect(page.locator('[data-result-value="yield-on-cost"]')).toHaveText('7.7658%');
  await expect(page.locator('[data-yearly-table] tr')).toHaveCount(10);

  const words = await page.locator('[data-tool-article]').evaluate((article) => (article.textContent ?? '').trim().split(/\s+/).filter(Boolean).length);
  expect(words).toBeGreaterThanOrEqual(1400);
  expect(words).toBeLessThanOrEqual(1700);
  await expect(page.locator('.faq-item')).toHaveCount(9);
  const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((raw) => JSON.parse(raw));
  expect(schemas.map((schema) => schema['@type']).sort()).toEqual(['BreadcrumbList', 'FAQPage', 'SoftwareApplication']);
  const faq = schemas.find((schema) => schema['@type'] === 'FAQPage');
  expect(faq.mainEntity).toHaveLength(9);
  expect(schemas.find((schema) => schema['@type'] === 'SoftwareApplication')).toMatchObject({
    name: 'Dividend Calculator',
    applicationCategory: 'FinanceApplication',
    operatingSystem: 'Web',
    url: 'https://yieldtoolkit.com/dividend-calculator/',
  });
  expect(errors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('Dividend Calculator matches A–D in the interactive form and rebuilds the yearly table', async ({ page }) => {
  const errors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  await page.goto('/dividend-calculator/');
  const income = page.locator('[data-result-value="final-year-income"]');
  const total = page.locator('[data-result-value="total-dividends"]');
  const ending = page.locator('[data-result-value="primary-value"]');

  await page.locator('#dividend-growth').fill('5');
  await expect(income).toHaveText('$954.34');
  await expect(total).toHaveText('$6,333.68');
  await expect(ending).toHaveText('$16,333.68');

  await page.locator('#dividend-drip').uncheck();
  await expect(income).toHaveText('$620.53');
  await expect(total).toHaveText('$5,031.16');
  await expect(ending).toHaveText('$10,000.00');
  await expect(page.locator('[data-result-value="yield-on-cost"]')).toHaveText('6.2053%');

  await page.locator('#dividend-growth').fill('0');
  await expect(income).toHaveText('$400.00');
  await expect(total).toHaveText('$4,000.00');
  await page.locator('#dividend-drip').check();
  await expect(total).toHaveText('$4,802.44');
  await expect(ending).toHaveText('$14,802.44');

  await page.locator('#dividend-years').fill('5');
  await expect(page.locator('[data-yearly-table] tr')).toHaveCount(5);
  await expect(page.locator('[data-result-value="years-selected"]')).toHaveText('5');
  expect(errors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});

test('Dividend Calculator stays usable at mobile and desktop widths in light and dark themes', async ({ page }) => {
  const errors: string[] = [];
  const consoleErrors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()); });
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/dividend-calculator/');
    for (const theme of ['light', 'dark'] as const) {
      const current = await page.locator('html').getAttribute('data-theme');
      if (current !== theme) await page.locator('[data-theme-toggle]').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      const layout = await page.evaluate(() => ({ viewport: window.innerWidth, scroll: document.documentElement.scrollWidth }));
      expect(layout.scroll, `${width}px ${theme}`).toBeLessThanOrEqual(layout.viewport);
      await expect(page.locator('#dividend-investment')).toBeVisible();
      await expect(page.locator('[data-yearly-table] tr')).toHaveCount(10);
      if (width === 320 || width === 1440) {
        const axe = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
        expect(axe.violations.map((violation) => violation.id), `${width}px ${theme}`).toEqual([]);
      }
    }
  }
  expect(errors).toEqual([]);
  expect(consoleErrors).toEqual([]);
});
