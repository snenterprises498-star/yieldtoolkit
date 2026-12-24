import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { guides, pageLinks, tools } from '../src/data/site';

const ORIGIN = 'https://yieldtoolkit.com';
const paths = ['/', ...tools.map((tool) => tool.href), ...guides.map((guide) => guide.href), ...pageLinks.map((page) => page.href)];

/** Ads and analytics are blocked so tests are quick and never counted as visits. */
test.beforeEach(async ({ context }) => {
  await context.route(/googletagmanager|googlesyndication|doubleclick|google-analytics/, (route) => route.abort());
});

const primary = (page: Page) => page.locator('[data-result-value="primary-value"]').first();
/** Every figure on the result card, without the status line that says what Reset did. */
const figures = async (page: Page) => (await page.locator('[data-result-value]:visible').allInnerTexts()).join(' | ');
const openTool = async (page: Page, path: string) => {
  await page.goto(path);
  await expect(page.locator('[data-calculator]')).toHaveAttribute('data-hydrated', 'true');
};

test.describe('every page', () => {
  for (const path of paths) {
    test(path, async ({ page }) => {
      const problems: string[] = [];
      page.on('pageerror', (error) => problems.push(error.message));
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);

      const head = await page.evaluate(() => ({
        title: document.title,
        description: document.querySelector<HTMLMetaElement>('meta[name=description]')!.content,
        canonical: document.querySelector<HTMLLinkElement>('link[rel=canonical]')!.href,
        h1: document.querySelectorAll('h1').length,
        noindex: Boolean(document.querySelector('meta[name=robots][content*=noindex]')),
        schemas: [...document.querySelectorAll('script[type="application/ld+json"]')].map((node) => JSON.parse(node.textContent!)['@type']),
      }));
      expect(head.title.length).toBeLessThanOrEqual(60);
      expect(head.description.length).toBeGreaterThan(100);
      expect(head.description.length).toBeLessThanOrEqual(155);
      expect(head.canonical).toBe(`${ORIGIN}${path}`);
      expect(head.h1).toBe(1);
      expect(head.noindex).toBe(false);
      expect(head.schemas.length).toBeGreaterThan(0);
      const image = await page.locator('meta[property="og:image"]').getAttribute('content');
      expect((await page.request.get(image!.replace(ORIGIN, ''))).status(), image!).toBe(200);

      for (const width of [320, 390, 768, 1280]) {
        await page.setViewportSize({ width, height: 844 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px`).toBeLessThanOrEqual(width);
      }

      await page.evaluate(() => document.querySelectorAll('article details, .tool-article details').forEach((node) => { (node as HTMLDetailsElement).open = true; }));
      for (const theme of ['light', 'dark']) {
        await page.evaluate((value) => { document.documentElement.dataset.theme = value; }, theme);
        await page.waitForTimeout(250);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(violations.map((item) => `${theme} ${item.id}: ${item.nodes[0]?.html.slice(0, 120)}`)).toEqual([]);
      }
      expect(problems).toEqual([]);
    });
  }
});

test.describe('every calculator, used like a visitor would', () => {
  for (const { href } of tools) {
    test(href, async ({ page, context }) => {
      await context.grantPermissions(['clipboard-read', 'clipboard-write']);
      await page.setViewportSize({ width: 390, height: 844 });
      await openTool(page, href);
      const before = await figures(page);
      const field = page.locator('.tool-form input[type=text]:visible, .tool-form input[inputmode]:visible').first();
      expect((await field.boundingBox())!.y).toBeLessThan(700);

      const start = await field.inputValue();
      await field.fill(String(Number(start) + (href.includes('trump') ? 1 : 7)));
      await expect.poll(() => figures(page)).not.toBe(before);

      await field.fill('');
      await expect(page.locator('[data-field-error]:visible').first()).toBeVisible();
      await field.fill('abc');
      await expect(page.locator('[data-field-error]:visible').first()).toBeVisible();

      await page.locator('[data-tool-reset]').click();
      await expect(field).toHaveValue(start);
      await expect.poll(() => figures(page)).toBe(before);
      await expect(page.locator('[data-field-error]:visible')).toHaveCount(0);

      const value = (await primary(page).innerText()).trim();
      await page.locator('[data-copy-result]').click();
      const copied = await page.evaluate(() => navigator.clipboard.readText());
      expect(copied).toContain(value);
      expect(copied).toContain(`yieldtoolkit.com${href}`);

      for (const preset of await page.locator('[data-preset]').all()) {
        await preset.click();
        await page.waitForTimeout(200);
        await expect(page.locator('[data-field-error]:visible')).toHaveCount(0);
      }
      expect(await figures(page)).not.toMatch(/NaN|Infinity|undefined|null/);
    });
  }
});

test('rows can be added and removed', async ({ page }) => {
  for (const path of ['/average-cost-calculator/', '/portfolio-dividend-yield-calculator/']) {
    await openTool(page, path);
    const rows = page.locator('[data-row]');
    const count = await rows.count();
    const before = await primary(page).innerText();
    await page.locator('[data-row-add]').click();
    await expect(rows).toHaveCount(count + 1);
    await rows.last().locator('[data-row-remove]').click();
    await expect(rows).toHaveCount(count);
    await expect(primary(page)).toHaveText(before);
  }
});

test('large amounts stay on one line', async ({ page }) => {
  for (const width of [360, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await openTool(page, '/jepq-dividend-calculator/');
    await page.locator('[name=amount]').fill('98000000');
    await expect(primary(page)).toContainText('$1,');
    const broken = await page.locator('.result-card dd').evaluateAll((cells) => cells
      .filter((cell) => cell.getBoundingClientRect().height > parseFloat(getComputedStyle(cell).fontSize) * 2)
      .map((cell) => cell.textContent));
    expect(broken).toEqual([]);
  }
});

test('menu lists every calculator and closes with Escape', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await page.locator('.nav-dropdown--tools > summary').click();
  const links = await page.locator('.mega-menu [data-tool-link]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')));
  expect(links.sort()).toEqual(tools.map((tool) => tool.href).sort());
  await page.keyboard.press('Escape');
  await expect(page.locator('.mega-menu')).toBeHidden();
});

test('dark mode is remembered', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  await page.locator('[data-theme-toggle]').first().click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('sitemap, robots, ads.txt, links and 404', async ({ page, request }) => {
  const sitemap = await (await request.get('/sitemap.xml')).text();
  expect([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1])).toEqual(paths.map((path) => `${ORIGIN}${path}`));
  expect(await (await request.get('/robots.txt')).text()).toContain(`${ORIGIN}/sitemap.xml`);
  expect(await (await request.get('/ads.txt')).text()).toContain('pub-1249353327784430');

  const seen = new Set<string>();
  for (const path of paths) {
    await page.goto(path);
    for (const href of await page.locator('a[href^="/"]').evaluateAll((nodes) => nodes.map((node) => node.getAttribute('href')!))) seen.add(href);
  }
  for (const href of seen) {
    const [path, hash] = href.split('#') as [string, string | undefined];
    const response = await request.get(path);
    expect(response.status(), href).toBe(200);
    if (hash) expect(await response.text(), href).toContain(`id="${hash}"`);
    if (!path.includes('.')) expect(path.endsWith('/'), href).toBe(true);
  }

  expect((await request.get('/no-such-page/')).status()).toBe(404);
});
