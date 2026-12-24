import type { APIRoute } from 'astro';
import { funds } from '../data/funds';
import { guides, pageLinks, SITE, tools } from '../data/site';
import { SITE_REVIEWED } from '../data/updated';

const fundDates = Object.entries(funds).map(([ticker, fund]) => [`/${ticker.toLowerCase()}-dividend-calculator/`, [fund.checked, fund.priceDate].sort().at(-1)!] as const);
const latest = [SITE_REVIEWED, ...fundDates.map(([, date]) => date)].sort().at(-1)!;
/** Pages that print fund data change when the data does. */
const changed = new Map<string, string>([['/', latest], ['/monthly-dividend-income-calculator/', latest], ['/yield-on-cost-calculator/', latest], ...fundDates]);

export const GET: APIRoute = () => {
  const urls = ['/', ...tools.map((tool) => tool.href), ...guides.map((guide) => guide.href), ...pageLinks.map((page) => page.href)];
  const rows = urls.map((path) => `  <url><loc>${new URL(path, SITE.url)}</loc><lastmod>${changed.get(path) ?? SITE_REVIEWED}</lastmod></url>`);
  return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${rows.join('\n')}\n</urlset>\n`, { headers: { 'Content-Type': 'application/xml' } });
};
