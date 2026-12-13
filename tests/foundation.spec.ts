import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { allSitemapUrls, isToolLive, SITE, tools } from '../src/data/site';

const auditDir = path.resolve(process.env.AUDIT_DIR ?? 'audit/step-1');
const evidence: Record<string, unknown> = {};

async function layoutSnapshot(page: Page) {
  return page.evaluate(() => {
    const viewportWidth = window.innerWidth;
    const overflowElements = Array.from(document.body.querySelectorAll<HTMLElement>('*'))
      .filter((element) => {
        if (element.closest('.skip-link') || element.closest('svg')) return false;
        if (element.closest('details:not([open])') && !element.matches('summary')) return false;
        const style = getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        const rect = element.getBoundingClientRect();
        if (rect.width === 0 || rect.height === 0) return false;
        return rect.left < -1 || rect.right > viewportWidth + 1;
      })
      .slice(0, 12)
      .map((element) => ({
        tag: element.tagName,
        className: element.className,
        text: element.textContent?.trim().slice(0, 60),
        rect: element.getBoundingClientRect().toJSON(),
      }));

    const brand = document.querySelector('.header__brand')?.getBoundingClientRect();
    const actions = document.querySelector('.header__actions')?.getBoundingClientRect();

    return {
      viewportWidth,
      documentScrollWidth: document.documentElement.scrollWidth,
      bodyScrollWidth: document.body.scrollWidth,
      horizontalOverflow: document.documentElement.scrollWidth > viewportWidth,
      overflowElements,
      headerItemsOverlap: Boolean(brand && actions && brand.right > actions.left),
    };
  });
}

async function undersizedTargets(page: Page) {
  return page.evaluate(() =>
    Array.from(document.querySelectorAll<HTMLElement>('a, button, summary'))
      .filter((element) => {
        if (element.classList.contains('skip-link')) return false;
        if (element.closest('details:not([open])') && !element.matches('summary')) return false;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) {
          return false;
        }
        return rect.width < 43.5 || rect.height < 43.5;
      })
      .map((element) => ({
        text: element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 60),
        ariaLabel: element.getAttribute('aria-label'),
        width: element.getBoundingClientRect().width,
        height: element.getBoundingClientRect().height,
      })),
  );
}

test.beforeAll(async () => {
  await mkdir(auditDir, { recursive: true });
});

test('site map integrity: 16 dropdown tools, 24 unique footer destinations, required home sections', async ({ page }) => {
  expect(tools).toHaveLength(16);
  expect(allSitemapUrls).toHaveLength(24);
  expect(new Set(allSitemapUrls).size).toBe(24);

  await page.goto('/');
  await page.locator('.nav-dropdown--tools > summary').click();
  await expect(page.locator('.mega-menu')).toBeVisible();

  const dropdownUrls = await page.locator('.mega-menu [data-tool-link]').evaluateAll((links) =>
    links.map((link) => (link as HTMLAnchorElement).getAttribute('href')),
  );
  const footerUrls = await page.locator('footer a').evaluateAll((links) =>
    links.map((link) => (link as HTMLAnchorElement).getAttribute('href')),
  );
  const uniqueDropdownUrls = [...new Set(dropdownUrls)];
  const uniqueFooterUrls = [...new Set(footerUrls)];

  expect(dropdownUrls).toHaveLength(16);
  expect(uniqueDropdownUrls.sort()).toEqual(tools.map((tool) => tool.href).sort());
  expect(allSitemapUrls.filter((url) => !uniqueFooterUrls.includes(url))).toEqual([]);

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Dividend planning, down to the dollar.');
  expect((await page.locator('.trust-bar').innerText()).replace(/\s+/g, ' ').trim()).toBe(
    '100% free · No signup · Runs in your browser · Educational only — not financial advice',
  );
  await expect(page.locator('.step')).toHaveCount(3);
  await expect(page.locator('.tool-index__item')).toHaveCount(16);
  await expect(page.locator('.guide-entry')).toHaveCount(2);
  await expect(page.locator('.footer__bottom')).toContainText(
    'Not financial advice · Educational only · © 2026 YieldToolkit',
  );

  await page.screenshot({ path: path.join(auditDir, 'tools-dropdown-1440.png') });
  evidence.sitemap = {
    toolCount: tools.length,
    dropdownUniqueCount: uniqueDropdownUrls.length,
    sitemapUrlCount: allSitemapUrls.length,
    footerUniqueCount: uniqueFooterUrls.length,
    missingFooterUrls: allSitemapUrls.filter((url) => !uniqueFooterUrls.includes(url)),
  };
});

test('theme follows system on first visit, follows OS changes until manual choice, and persists overrides', async ({ browser }) => {
  const darkContext = await browser.newContext({ baseURL: 'http://127.0.0.1:4321', colorScheme: 'dark' });
  const darkPage = await darkContext.newPage();
  await darkPage.goto('/');
  await expect(darkPage.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(darkPage.locator('[data-theme-toggle]')).toHaveAttribute('aria-pressed', 'true');
  expect(await darkPage.evaluate((key) => localStorage.getItem(key), SITE.themeStorageKey)).toBeNull();

  await darkPage.locator('[data-theme-toggle]').click();
  await expect(darkPage.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await darkPage.evaluate((key) => localStorage.getItem(key), SITE.themeStorageKey)).toBe('light');
  await darkPage.reload();
  await expect(darkPage.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(darkPage.locator('[data-theme-toggle]')).toHaveAttribute('aria-label', 'Switch to dark theme');

  await darkPage.locator('[data-theme-toggle]').click();
  await darkPage.reload();
  await expect(darkPage.locator('html')).toHaveAttribute('data-theme', 'dark');
  expect(await darkPage.evaluate((key) => localStorage.getItem(key), SITE.themeStorageKey)).toBe('dark');
  await darkContext.close();

  const systemContext = await browser.newContext({ baseURL: 'http://127.0.0.1:4321', colorScheme: 'light' });
  const systemPage = await systemContext.newPage();
  await systemPage.goto('/');
  await expect(systemPage.locator('html')).toHaveAttribute('data-theme', 'light');
  await systemPage.emulateMedia({ colorScheme: 'dark' });
  await expect(systemPage.locator('html')).toHaveAttribute('data-theme', 'dark');
  await systemPage.emulateMedia({ colorScheme: 'light' });
  await expect(systemPage.locator('html')).toHaveAttribute('data-theme', 'light');
  expect(await systemPage.evaluate((key) => localStorage.getItem(key), SITE.themeStorageKey)).toBeNull();
  await systemContext.close();

  evidence.theme = {
    firstVisitDarkSystem: 'dark applied with no storage write',
    manualLightAfterReload: 'light persisted',
    manualDarkAfterReload: 'dark persisted',
    liveSystemChangesWithoutOverride: 'light → dark → light applied',
    storageKey: SITE.themeStorageKey,
  };
});

test('zero external runtime requests, self-hosted fonts load, and no browser errors', async ({ page }) => {
  const externalRequests: string[] = [];
  const failedRequests: string[] = [];
  const httpErrors: string[] = [];
  const consoleProblems: string[] = [];
  const origin = 'http://127.0.0.1:4321';

  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) {
      externalRequests.push(url);
    }
  });
  page.on('requestfailed', (request) => failedRequests.push(request.url()));
  page.on('response', (response) => {
    if (response.status() >= 400) httpErrors.push(`${response.status()} ${response.url()}`);
  });
  page.on('pageerror', (error) => consoleProblems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      consoleProblems.push(`${message.type()}: ${message.text()}`);
    }
  });

  await page.goto('/');
  await page.evaluate(() => document.fonts.ready);
  await page.locator('.nav-dropdown--tools > summary').click();
  await page.keyboard.press('Escape');
  await page.locator('.nav-dropdown--guides > summary').click();
  await page.keyboard.press('Escape');
  await page.locator('[data-theme-toggle]').click();
  await page.locator('[data-theme-toggle]').click();
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  await page.waitForTimeout(300);

  const fontEvidence = await page.evaluate(() => ({
    interLoaded: document.fonts.check('400 16px "Inter Variable"'),
    newsreaderLoaded: document.fonts.check('550 32px "Newsreader Variable"'),
    fontResources: performance
      .getEntriesByType('resource')
      .map((entry) => entry.name)
      .filter((url) => /\.woff2(?:\?|$)/.test(url)),
  }));

  expect(externalRequests).toEqual([]);
  expect(failedRequests).toEqual([]);
  expect(httpErrors).toEqual([]);
  expect(consoleProblems).toEqual([]);
  expect(fontEvidence.interLoaded).toBe(true);
  expect(fontEvidence.newsreaderLoaded).toBe(true);
  expect(fontEvidence.fontResources.length).toBeGreaterThanOrEqual(2);
  expect(fontEvidence.fontResources.every((url) => url.startsWith(origin))).toBe(true);

  evidence.network = {
    externalRequestCount: externalRequests.length,
    externalRequests,
    failedRequests,
    httpErrors,
    consoleProblems,
    ...fontEvidence,
  };
});

test('320 / 768 / 1440 / 1920 layouts have no horizontal overflow, header overlap, or undersized targets', async ({ page }) => {
  test.setTimeout(180_000);
  const results: Array<Record<string, unknown>> = [];

  for (const theme of ['light', 'dark'] as const) {
    for (const width of [320, 768, 1440, 1920]) {
      await page.setViewportSize({ width, height: 1000 });
      await page.addInitScript((selectedTheme) => {
        localStorage.setItem('yieldtoolkit-theme', selectedTheme);
      }, theme);
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);

      const snapshot = await layoutSnapshot(page);
      const smallTargets = await undersizedTargets(page);
      expect(snapshot.horizontalOverflow).toBe(false);
      expect(snapshot.overflowElements).toEqual([]);
      expect(snapshot.headerItemsOverlap).toBe(false);
      expect(smallTargets).toEqual([]);

      let menuSnapshot: unknown = null;
      let menuSmallTargets: unknown = null;
      if (width < 1024) {
        await page.locator('[data-menu-toggle]').click();
        await page.locator('.mobile-nav__group').first().locator('summary').click();
        await expect(page.locator('.mobile-nav__tool-group a')).toHaveCount(16);
        menuSnapshot = await layoutSnapshot(page);
        menuSmallTargets = await undersizedTargets(page);
        expect((menuSnapshot as Awaited<ReturnType<typeof layoutSnapshot>>).horizontalOverflow).toBe(false);
        expect((menuSnapshot as Awaited<ReturnType<typeof layoutSnapshot>>).overflowElements).toEqual([]);
        expect(menuSmallTargets).toEqual([]);
        if (width === 320 && theme === 'light') {
          await page.screenshot({ path: path.join(auditDir, 'mobile-menu-320.png') });
        }
        await page.keyboard.press('Escape');
        await expect(page.locator('[data-menu-toggle]')).toHaveAttribute('aria-expanded', 'false');
      } else {
        await page.locator('.nav-dropdown--tools > summary').click();
        await expect(page.locator('.mega-menu')).toBeVisible();
        menuSnapshot = await layoutSnapshot(page);
        menuSmallTargets = await undersizedTargets(page);
        expect((menuSnapshot as Awaited<ReturnType<typeof layoutSnapshot>>).horizontalOverflow).toBe(false);
        expect((menuSnapshot as Awaited<ReturnType<typeof layoutSnapshot>>).overflowElements).toEqual([]);
        expect(menuSmallTargets).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page.locator('.mega-menu')).not.toBeVisible();
      }

      await page.screenshot({
        path: path.join(auditDir, `homepage-${width}-${theme}.png`),
        fullPage: true,
      });
      results.push({ width, theme, ...snapshot, undersizedTargets: smallTargets, menuSnapshot, menuSmallTargets });
    }
  }

  evidence.responsive = results;
});

test('axe WCAG A/AA scans pass for full pages and open menus in both themes', async ({ page }) => {
  test.setTimeout(180_000);
  const scans: Array<Record<string, unknown>> = [];

  const scan = async (scope?: string) => {
    const builder = new AxeBuilder({ page }).withTags([
      'wcag2a',
      'wcag2aa',
      'wcag21a',
      'wcag21aa',
      'wcag22aa',
    ]);
    if (scope) builder.include(scope);
    const result = await builder.analyze();
    const violations = result.violations.map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      description: violation.description,
      nodes: violation.nodes.map((node) => ({ target: node.target, summary: node.failureSummary })),
    }));
    expect(violations).toEqual([]);
    return {
      violationCount: violations.length,
      violations,
      passedRuleCount: result.passes.length,
      incompleteRules: result.incomplete.map((item) => item.id),
    };
  };

  for (const width of [320, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    for (const theme of ['light', 'dark'] as const) {
      await page.goto('/');
      await page.evaluate((selectedTheme) => {
        localStorage.setItem('yieldtoolkit-theme', selectedTheme);
      }, theme);
      await page.reload();
      await page.evaluate(() => document.fonts.ready);

      const closedPage = await scan();
      let menuScope = '.mega-menu';
      if (width < 1024) {
        menuScope = '.mobile-nav';
        await page.locator('[data-menu-toggle]').click();
        await page.locator('.mobile-nav__group').first().locator('summary').click();
      } else {
        await page.locator('.nav-dropdown--tools > summary').click();
      }
      const openMenu = { scope: menuScope, ...(await scan(menuScope)) };
      scans.push({ width, theme, closedPage, openMenu });
    }
  }

  evidence.axe = scans;
});

test('step discipline: homepage, Tools 1–16, and all seven Step 6 content routes are live', async ({ page }) => {
  const pageFiles = await readdir(path.resolve('src/pages'), { recursive: true });
  const routes = pageFiles.filter((file) => file !== '404.astro' && /\.(astro|md|mdx|ts|js)$/.test(file)).sort();
  expect(routes).toEqual([
    'about/index.astro',
    '401k-calculator/index.astro',
    'average-cost-calculator/index.astro',
    'capital-gains-calculator/index.astro',
    'compound-interest-calculator/index.astro',
    'dca-calculator/index.astro',
    'dividend-calculator.astro',
    'dividend-growth-calculator/index.astro',
    'dividend-nest-egg-calculator/index.astro',
    'drip-calculator/index.astro',
    'fire-calculator/index.astro',
    'faq/index.astro',
    'guides/dividend-calculators-how-to/index.astro',
    'guides/schd-dividend-investing-basics/index.astro',
    'index.astro',
    'contact/index.astro',
    'monthly-dividend-income-calculator/index.astro',
    'portfolio-dividend-yield-calculator/index.astro',
    'privacy-policy/index.astro',
    'real-return-calculator/index.astro',
    'safe-withdrawal-rate-calculator/index.astro',
    'schd-dividend-calculator/index.astro',
    'single-stock-dividend-calculator/index.astro',
    'terms-disclaimer/index.astro',
  ].sort());
  expect(tools.filter(isToolLive)).toHaveLength(16);
  expect(tools.filter((tool) => !isToolLive(tool))).toHaveLength(0);

  await page.goto('/');
  await expect(page.locator('form')).toHaveCount(0);
  await expect(page.locator('ins.adsbygoogle, script[src*="adsbygoogle"]')).toHaveCount(0);
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(2);
  await expect(page.locator('.tool-index__entry[href]')).toHaveCount(16);
  await expect(page.locator('.tool-index__status, .remaining-tools li')).toHaveCount(0);

  const contentRoutes = ['/about/','/contact/','/privacy-policy/','/terms-disclaimer/','/faq/','/guides/dividend-calculators-how-to/','/guides/schd-dividend-investing-basics/'];
  for (const route of contentRoutes) expect((await page.request.get(`http://127.0.0.1:4321${route}`)).status()).toBe(200);
  evidence.stepDiscipline = { implementedRoutes: routes, liveTools: tools.map((tool) => tool.href), comingSoonTools: 0, liveContentRoutes: contentRoutes, adScripts: 0 };
});

test.afterAll(async () => {
  const filename = process.env.AUDIT_DIR ? 'foundation-browser-evidence.json' : 'browser-evidence.json';
  await writeFile(path.join(auditDir, filename), `${JSON.stringify(evidence, null, 2)}\n`);
});
