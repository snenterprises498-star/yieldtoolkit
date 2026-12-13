import { test, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';
import { tools } from '../src/data/site';

const origin = 'http://127.0.0.1:4321';
const contentRoutes = ['/about/', '/contact/', '/privacy-policy/', '/terms-disclaimer/', '/faq/', '/guides/dividend-calculators-how-to/', '/guides/schd-dividend-investing-basics/'];
const routes = ['/', ...tools.map((tool) => tool.href), ...contentRoutes];
const normalize = (text: string | null) => (text ?? '').replace(/\s+/g, ' ').trim();

test('24 canonical metadata records are unique, complete, and agree with the 24-URL sitemap', async ({ request }) => {
  const metas = [];
  const decode = (text: string) => text.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  for (const route of routes) {
    const response = await request.get(`${origin}${route}`);
    expect(response.status(), route).toBe(200);
    const html = await response.text();
    const head = html.slice(0, html.indexOf('</head>'));
    const title = decode(head.match(/<title>(.*?)<\/title>/s)?.[1] ?? '');
    const description = decode(head.match(/<meta name="description" content="([^"]*)"/s)?.[1] ?? '');
    const canonical = head.match(/<link rel="canonical" href="([^"]*)"/)?.[1] ?? '';
    expect(title.length, route).toBeLessThanOrEqual(60);
    expect(title.length, route).toBeGreaterThan(0);
    expect(description.length, route).toBeLessThanOrEqual(155);
    expect(description.length, route).toBeGreaterThan(50);
    expect(canonical).toBe(`https://yieldtoolkit.com${route}`);
    expect(head).toMatch(/<html lang="en"/);
    for (const property of ['og:title', 'og:description', 'og:type', 'og:url', 'og:image', 'og:site_name']) {
      expect(head.match(new RegExp(`<meta property="${property}" content="[^"]*"`, 'g'))?.length, `${route} ${property}`).toBe(1);
    }
    expect(head).toContain('<meta name="twitter:card" content="summary_large_image">');
    expect(head).toContain(`<meta name="twitter:title" content="${title.replace(/&/g, '&amp;')}">`);
    expect(head).toContain(`<meta name="twitter:description" content="${description.replace(/&/g, '&amp;')}">`);
    expect(head).toContain('<meta name="twitter:image" content="https://yieldtoolkit.com/og-yieldtoolkit.png">');
    expect(head).toContain('<meta name="google-site-verification" content="REPLACE-WITH-GSC-TOKEN">');
    expect(head).toContain('<meta name="msvalidate.01" content="REPLACE-WITH-BING-TOKEN">');
    expect(head).toContain('GA4: insert gtag.js here after approval');
    const data = [...head.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((match) => match[1]!);
    expect(data.length, route).toBeGreaterThan(0);
    for (const raw of data) expect(() => JSON.parse(raw)).not.toThrow();
    metas.push({ route, title, titleLength: title.length, description, descriptionLength: description.length, canonical });
  }
  expect(new Set(metas.map((item) => item.title)).size).toBe(routes.length);
  expect(new Set(metas.map((item) => item.description)).size).toBe(routes.length);
  await writeFile('audit/step-7/meta-audit.json', `${JSON.stringify(metas, null, 2)}\n`);

  const xml = await (await request.get(`${origin}/sitemap.xml`)).text();
  const sitemap = [...xml.matchAll(/<url>\s*<loc>(.*?)<\/loc>\s*<lastmod>(.*?)<\/lastmod>\s*<\/url>/gs)].map((match) => ({ url: match[1]!, lastmod: match[2]! }));
  expect(sitemap).toHaveLength(24);
  expect(sitemap.map((item) => new URL(item.url).pathname).sort()).toEqual(routes.sort());
  expect(sitemap.every((item) => item.lastmod === '2026-12-12')).toBe(true);
  expect(xml).toContain('http://www.sitemaps.org/schemas/sitemap/0.9');
  expect(await (await request.get(`${origin}/robots.txt`)).text()).toContain('Sitemap: https://yieldtoolkit.com/sitemap.xml');
  const ads = await (await request.get(`${origin}/ads.txt`)).text();
  expect(ads).toContain('# REPLACE-WITH-ADSENSE-PUBLISHER-ID');
  expect(ads).toContain('google.com, pub-0000000000000000, DIRECT, f08c47fec0942fa0');
  const ogResponse = await request.get(`${origin}/og-yieldtoolkit.png`);
  expect(ogResponse.headers()['content-type']).toContain('image/png');
  const ogBuffer = await ogResponse.body();
  expect(ogBuffer.readUInt32BE(16)).toBe(1200);
  expect(ogBuffer.readUInt32BE(20)).toBe(630);
  expect([...new Set(metas.map((item) => new URL(item.canonical!).pathname))].sort()).toEqual(sitemap.map((item) => new URL(item.url).pathname).sort());
});

test('FAQ and breadcrumb JSON-LD matches visible questions, answers, and destinations', async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto('/');
  const home = await page.locator('script[type="application/ld+json"]').allTextContents();
  expect(home.map((raw) => JSON.parse(raw)['@type']).sort()).toEqual(['WebApplication', 'WebSite']);
  const app = home.map((raw) => JSON.parse(raw)).find((item) => item['@type'] === 'WebApplication');
  expect(app).toMatchObject({ name: 'YieldToolkit', applicationCategory: 'FinanceApplication', operatingSystem: 'Web', offers: { price: '0', priceCurrency: 'USD' } });

  for (const route of tools.map((tool) => tool.href)) {
    await page.goto(route);
    await page.locator('.faq-item').evaluateAll((nodes) => nodes.forEach((node) => ((node as HTMLDetailsElement).open = true)));
    const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((raw) => JSON.parse(raw));
    const faq = schemas.find((item) => item['@type'] === 'FAQPage');
    const crumb = schemas.find((item) => item['@type'] === 'BreadcrumbList');
    expect(faq, route).toBeTruthy();
    expect(crumb, route).toBeTruthy();
    const visibleQuestions = await page.locator('.faq-item summary span:first-child').allTextContents();
    const visibleAnswers = await page.locator('.faq-item .faq-answer').allInnerTexts();
    expect(faq.mainEntity.map((item: { name: string }) => item.name)).toEqual(visibleQuestions.map(normalize));
    expect(faq.mainEntity.map((item: { acceptedAnswer: { text: string } }) => normalize(item.acceptedAnswer.text))).toEqual(visibleAnswers.map(normalize));
    expect(crumb.itemListElement.map((item: { item: string }) => item.item)).toEqual(['https://yieldtoolkit.com/', `https://yieldtoolkit.com${route}`]);
  }
  await page.goto('/faq/');
  await page.locator('.faq-item').evaluateAll((nodes) => nodes.forEach((node) => ((node as HTMLDetailsElement).open = true)));
  const faqSchemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((raw) => JSON.parse(raw));
  expect(faqSchemas.map((item) => item['@type'])).toEqual(['FAQPage']);
  const visibleQs = await page.locator('.faq-item summary span:first-child').allTextContents();
  const visibleAs = await page.locator('.faq-item .faq-answer').allInnerTexts();
  expect(faqSchemas[0].mainEntity.map((item: { name: string }) => item.name)).toEqual(visibleQs.map(normalize));
  expect(faqSchemas[0].mainEntity.map((item: { acceptedAnswer: { text: string } }) => normalize(item.acceptedAnswer.text))).toEqual(visibleAs.map(normalize));

  for (const route of ['/guides/dividend-calculators-how-to/', '/guides/schd-dividend-investing-basics/']) {
    await page.goto(route);
    const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((raw) => JSON.parse(raw));
    expect(schemas.map((item) => item['@type'])).toEqual(['Article', 'BreadcrumbList']);
    const article = schemas[0];
    expect(article.author.name).toBe('YieldToolkit Team');
    expect(article.datePublished).toBe('2026-12-12');
    expect(article.dateModified).toBe('2026-12-12');
    expect(schemas[1].itemListElement.map((item: { item: string }) => item.item)).toEqual(['https://yieldtoolkit.com/', `https://yieldtoolkit.com${route}`]);
  }
  for (const route of ['/about/', '/contact/', '/privacy-policy/', '/terms-disclaimer/']) {
    await page.goto(route);
    const schemas = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((raw) => JSON.parse(raw));
    expect(schemas.map((item) => item['@type'])).toEqual(['BreadcrumbList']);
  }
});

test('reserved ad slots are in the right flow positions and never ship ad scripts', async ({ page }) => {
  test.setTimeout(300_000);
  await page.goto('/');
  await expect(page.locator('[data-ad-slot]')).toHaveCount(2);
  await expect(page.locator('[data-ad-slot="home-tools"]')).toBeVisible();
  await expect(page.locator('[data-ad-slot="home-guides"]')).toBeVisible();
  for (const tool of tools) {
    await page.goto(tool.href);
    await expect(page.locator('[data-ad-slot="tool-top"]')).toHaveCount(1);
    await expect(page.locator('[data-ad-slot="tool-mid"]')).toHaveCount(1);
    await expect(page.locator('[data-ad-slot="tool-end"]')).toHaveCount(1);
    expect(await page.locator('[data-ad-slot]').evaluateAll((nodes) => nodes.map((node) => (node as HTMLElement).getBoundingClientRect().height).every((height) => height >= 90))).toBe(true);
  }
  for (const route of ['/about/', '/faq/', '/privacy-policy/', '/terms-disclaimer/', '/guides/dividend-calculators-how-to/', '/guides/schd-dividend-investing-basics/']) {
    await page.goto(route);
    await expect(page.locator('[data-ad-slot="content-mid"]')).toHaveCount(1);
    await expect(page.locator('[data-ad-slot="content-end"]')).toHaveCount(1);
  }
  await page.goto('/contact/');
  await expect(page.locator('[data-ad-slot]')).toHaveCount(0);
  const scripts = await page.locator('script').evaluateAll((nodes) => nodes.map((node) => (node as HTMLScriptElement).src).filter(Boolean));
  expect(scripts.filter((src) => /adsbygoogle|googletagmanager|google-analytics/i.test(src))).toEqual([]);
});

test('branded 404 uses a real 404 response and supplies only recovery links', async ({ page, request }) => {
  const response = await request.get(`${origin}/not-a-real-yieldtoolkit-route/`);
  expect(response.status()).toBe(404);
  await page.goto('/not-a-real-yieldtoolkit-route/');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This page took a wrong turn.');
  await expect(page.locator('.content-link-card[href="/"]')).toBeVisible();
  await expect(page.locator('.content-link-card[href="/#featured-tools"]')).toBeVisible();
  await expect(page.locator('.content-link-card[href="/#guides-title"]')).toBeVisible();
  await expect(page.getByRole('searchbox')).toHaveCount(0);
});
