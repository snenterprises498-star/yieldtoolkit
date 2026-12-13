import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { applyThemeAndReload, layoutAudit, monitorPage, type PageMonitor } from './audit-utils';
import { tools, isToolLive } from '../src/data/site';

const origin = 'http://127.0.0.1:4321';
const auditDir = path.resolve(process.env.AUDIT_DIR ?? 'audit/step-6');
const contentPages = [
  { id: 'about', route: '/about/', title: 'About YieldToolkit', h1: 'About YieldToolkit' },
  { id: 'contact', route: '/contact/', title: 'Contact YieldToolkit', h1: 'Contact YieldToolkit' },
  { id: 'privacy-policy', route: '/privacy-policy/', title: 'Privacy Policy | YieldToolkit', h1: 'Privacy Policy' },
  { id: 'terms-disclaimer', route: '/terms-disclaimer/', title: 'Terms and Disclaimer | YieldToolkit', h1: 'Terms & Disclaimer' },
  { id: 'faq', route: '/faq/', title: 'YieldToolkit FAQ', h1: 'YieldToolkit FAQ' },
  { id: 'dividend-calculators-how-to', route: '/guides/dividend-calculators-how-to/', title: 'How to Use Dividend Calculators | YieldToolkit', h1: 'How to Use Dividend Calculators' },
  { id: 'schd-dividend-investing-basics', route: '/guides/schd-dividend-investing-basics/', title: "SCHD Dividend Investing Basics | YieldToolkit", h1: 'SCHD Dividend Investing Basics' },
] as const;
const liveRoutes = ['/', ...tools.filter(isToolLive).map((tool) => tool.href), ...contentPages.map((page) => page.route)];
const evidence: Record<string, unknown> = {};
const monitors: PageMonitor[] = [];

test.beforeAll(async () => { await mkdir(auditDir, { recursive: true }); });
test.beforeEach(({ page }) => { monitors.push(monitorPage(page)); });

test('all 24 routes are live, all internal links resolve, and every route is reachable from the homepage', async ({ page, request }) => {
  test.setTimeout(240_000);
  const statuses: Record<string, number> = {};
  for (const route of liveRoutes) {
    const response = await request.get(`${origin}${route}`);
    statuses[route] = response.status();
    expect(response.status(), route).toBe(200);
  }

  const linksByRoute: Record<string, string[]> = {};
  const toolArticleWords: Record<string, number> = {};
  for (const tool of tools.filter(isToolLive)) {
    await page.goto(tool.href);
    const words = await page.locator('[data-tool-article]').evaluate((article) => (article.textContent ?? '').trim().split(/\s+/).filter(Boolean).length);
    toolArticleWords[tool.href] = words;
    if (tool.href === '/dividend-calculator/') {
      expect(words, `${tool.href} word count`).toBeGreaterThanOrEqual(1400);
      expect(words, `${tool.href} word count`).toBeLessThanOrEqual(1700);
    } else {
      expect(words, `${tool.href} word count`).toBeGreaterThanOrEqual(400);
      expect(words, `${tool.href} word count`).toBeLessThanOrEqual(800);
    }
    expect(await page.locator('.related-tools a').count(), `${tool.href} related tools`).toBeGreaterThanOrEqual(2);
    expect(await page.locator('.related-guides a').count(), `${tool.href} guide links`).toBeGreaterThanOrEqual(1);
  }
  await page.goto('/guides/dividend-calculators-how-to/');
  for (const tool of tools.filter(isToolLive)) await expect(page.locator(`[data-content-article] a[href="${tool.href}"]`).first()).toBeVisible();
  await page.goto('/guides/schd-dividend-investing-basics/');
  for (const route of ['/schd-dividend-calculator/','/drip-calculator/','/dividend-growth-calculator/','/monthly-dividend-income-calculator/','/dividend-nest-egg-calculator/','/guides/dividend-calculators-how-to/']) await expect(page.locator(`[data-content-article] a[href="${route}"]`).first()).toBeVisible();
  await page.goto('/about/');
  await expect(page.locator('[data-content-article] a[href="/faq/"]')).toBeVisible();
  await page.goto('/faq/');
  expect(await page.locator('[data-content-article] a[href="/about/"]').count()).toBeGreaterThan(0);

  for (const route of liveRoutes) {
    await page.goto(route);
    const hrefs = await page.locator('a[href]').evaluateAll((anchors) => anchors.map((anchor) => (anchor as HTMLAnchorElement).href));
    const local = [...new Set(hrefs.map((href) => new URL(href, origin)).filter((url) => url.origin === origin && !url.hash).map((url) => url.pathname))];
    linksByRoute[route] = local;
    for (const href of local) expect((await request.get(`${origin}${href}`)).status(), `${route} -> ${href}`).toBe(200);
  }

  const distance = new Map<string, number>([['/', 0]]);
  const queue = ['/'];
  while (queue.length) {
    const current = queue.shift()!;
    const depth = distance.get(current)!;
    if (depth >= 3) continue;
    for (const href of linksByRoute[current] ?? []) {
      if (!distance.has(href)) { distance.set(href, depth + 1); queue.push(href); }
    }
  }
  for (const route of liveRoutes) expect(distance.has(route), `${route} is reachable from home`).toBe(true);
  expect(Math.max(...distance.values())).toBeLessThanOrEqual(3);
  evidence.routeSmoke = { statuses, toolArticleWords, all24Return200: Object.values(statuses).every((status) => status === 200), internalLinksChecked: Object.values(linksByRoute).reduce((sum, links) => sum + links.length, 0), linksByRoute, homeDepths: Object.fromEntries(distance), maximumHomeDepth: Math.max(...distance.values()) };
});

test('content-page titles, metadata, word counts, disclaimers, contact form, and privacy promises are accurate', async ({ page }) => {
  test.setTimeout(180_000);
  const wordCounts: Record<string, number> = {};
  for (const config of contentPages) {
    await page.goto(config.route);
    await expect(page).toHaveTitle(config.title);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(config.h1);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://yieldtoolkit.com${config.route}`);
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    expect(description?.trim().length).toBeGreaterThan(50);
    const count = await page.locator('[data-content-article]').evaluate((article) => (article.textContent ?? '').trim().split(/\s+/).filter(Boolean).length);
    wordCounts[config.route] = count;
    if (config.route.startsWith('/guides/')) expect(count, config.route).toBeGreaterThanOrEqual(1200);
    if (config.route.startsWith('/guides/')) expect(count, config.route).toBeLessThanOrEqual(2000);
  }

  await page.goto('/about/');
  await expect(page.locator('[data-content-article]')).toContainText('Every formula is documented in code, unit-tested against hand-computed cases, and reviewed before publish');
  await expect(page.locator('[data-content-article]')).toContainText('display advertising only');
  await expect(page.locator('[data-content-article] a[href="/guides/dividend-calculators-how-to/"]')).toBeVisible();
  await expect(page.locator('[data-content-article] a[href="/guides/schd-dividend-investing-basics/"]')).toBeVisible();
  await expect(page.locator('[data-content-article] a[href="/contact/"]')).toHaveCount(2);
  const aboutText = await page.locator('[data-content-article]').innerText();
  expect(aboutText).not.toMatch(/I am a (CFA|CPA)|we are (CFA|CPA)s|\b\d{2,}\+? years of experience\b/i);

  await page.goto('/contact/');
  await expect(page.locator('a[href="mailto:hello@yieldtoolkit.com"]')).toHaveCount(2);
  await expect(page.locator('form')).toHaveAttribute('action', 'mailto:hello@yieldtoolkit.com');
  await expect(page.locator('#contact-name')).toHaveAttribute('required', '');
  await expect(page.locator('#contact-email')).toHaveAttribute('type', 'email');
  await expect(page.locator('#contact-message')).toHaveAttribute('required', '');
  await expect(page.locator('[data-content-article]')).toContainText('usually answered within 2 business days');
  await expect(page.locator('[data-content-article]')).toContainText('formula corrections');

  await page.goto('/privacy-policy/');
  await expect(page.locator('[data-content-article]')).toContainText('We do not currently run Google Analytics 4 or Google AdSense');
  await expect(page.locator('[data-content-article]')).toContainText('localStorage');
  await expect(page.locator('a[href="https://support.google.com/ads/answer/2662856?hl=en"]')).toBeVisible();
  await expect(page.locator('[data-content-article]')).toContainText('We do not sell personal information');
  await expect(page.locator('[data-content-article]')).toContainText('not directed to children under 13');

  await page.goto('/terms-disclaimer/');
  await expect(page.locator('[data-content-article]')).toContainText('YieldToolkit.com is an independent educational website. It is not affiliated with, endorsed by, or connected to Charles Schwab, Schwab Asset Management, or any other fund issuer.');
  await expect(page.locator('[data-content-article]')).toContainText('not a broker, dealer');
  await page.goto('/faq/');
  await expect(page.locator('details.faq-item')).toHaveCount(13);
  evidence.contentChecks = { wordCounts, faqCount: 13, guideMinimum: 1200, guideMaximum: 2000, aboutCredentialsReview: 'No claimed professional credentials or fabricated years/statistics; editorial process and display-ad model are stated plainly.', contactMailto: true, privacyCurrentStatus: true, termsNonAffiliationExact: true };
});

test('homepage has the final value proposition, trust bar, how-it-works, organized 16-tool groups, guides, about strip, and CTA', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Dividend planning, down to the dollar.');
  await expect(page.locator('.trust-bar')).toContainText('100% free');
  await expect(page.locator('.trust-bar')).toContainText('No signup');
  await expect(page.locator('.trust-bar')).toContainText('Runs in your browser');
  await expect(page.locator('.trust-bar')).toContainText('Educational only — not financial advice');
  await expect(page.locator('#how-it-works .steps li')).toHaveCount(3);
  await expect(page.locator('.tool-group')).toHaveCount(3);
  await expect(page.locator('.tool-group').nth(0)).toContainText('Dividend Income');
  await expect(page.locator('.tool-group').nth(1)).toContainText('Growth & Compound');
  await expect(page.locator('.tool-group').nth(2)).toContainText('Retirement');
  await expect(page.locator('.tool-index__entry[href]')).toHaveCount(16);
  await expect(page.locator('.guide-entry')).toHaveCount(2);
  await expect(page.locator('.principles__proof a[href="/about/"]')).toBeVisible();
  await expect(page.locator('.home-cta')).toBeVisible();
  await expect(page.locator('.tool-index__status, .remaining-tools li')).toHaveCount(0);
  evidence.homepage = { valueProposition: true, trustBar: true, steps: 3, groups: ['Dividend Income', 'Growth & Compound', 'Retirement'], tools: 16, featuredGuides: 2, aboutTrustLink: true, finalCta: true };
});

test('content pages and final homepage at 320, 768, 1440 in light and dark; 48 captures, no overflow', async ({ page }) => {
  test.setTimeout(600_000);
  const pages = [{ id: 'homepage', route: '/' }, ...contentPages.map(({ id, route }) => ({ id, route }))];
  const captures: Array<Record<string, unknown>> = [];
  for (const config of pages) for (const theme of ['light', 'dark'] as const) for (const width of [320, 768, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto(config.route);
    await applyThemeAndReload(page, theme);
    await page.evaluate(() => document.fonts.ready);
    const layout = await layoutAudit(page);
    expect(layout.horizontalOverflow, `${config.route} ${width}/${theme}`).toBe(false);
    expect(layout.overflowElements).toEqual([]);
    await page.screenshot({ path: path.join(auditDir, `${config.id}-${width}-${theme}-full.jpg`), fullPage: true, type: 'jpeg', quality: 84 });
    captures.push({ route: config.route, width, theme, ...layout });
  }
  evidence.responsive = captures;
});

test('content pages and homepage pass axe WCAG A/AA in mobile/desktop and both themes', async ({ page }) => {
  test.setTimeout(300_000);
  const pages = [{ id: 'homepage', route: '/' }, ...contentPages.map(({ id, route }) => ({ id, route }))];
  const scans = [];
  for (const config of pages) for (const width of [320, 1440]) for (const theme of ['light', 'dark'] as const) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(config.route);
    await page.waitForLoadState('networkidle');
    const selected = await page.locator('html').getAttribute('data-theme');
    if (selected !== theme) await page.locator('[data-theme-toggle]').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
    if (config.route === '/faq/') await page.locator('.faq-item').evaluateAll((items) => items.forEach((item) => ((item as HTMLDetailsElement).open = true)));
    const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
    expect(result.violations.map((violation) => violation.id), `${config.route} ${width}/${theme}`).toEqual([]);
    scans.push({ route: config.route, width, theme, violations: [], passedRules: result.passes.length });
  }
  evidence.axe = scans;
});

test.afterAll(async () => {
  evidence.network = { monitors: monitors.length, externalRequests: monitors.flatMap((monitor) => monitor.externalRequests), consoleProblems: monitors.flatMap((monitor) => monitor.consoleProblems), failedRequests: monitors.flatMap((monitor) => monitor.failedRequests) };
  expect((evidence.network as { externalRequests: string[] }).externalRequests).toEqual([]);
  expect((evidence.network as { consoleProblems: string[] }).consoleProblems).toEqual([]);
  expect((evidence.network as { failedRequests: string[] }).failedRequests).toEqual([]);
  await writeFile(path.join(auditDir, 'content-pages-browser-evidence.json'), `${JSON.stringify(evidence, null, 2)}\n`);
});
