// Draws the picture shown when a page is shared. Run after `npm run build` when a tool is added or renamed:
//   node scripts/og-images.mjs
import { mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';

const root = new URL('../', import.meta.url);
const font = (path) => readFileSync(new URL(`node_modules/@fontsource-variable/${path}`, root)).toString('base64');
const serif = font('newsreader/files/newsreader-latin-standard-normal.woff2');
const sans = font('inter/files/inter-latin-wght-normal.woff2');
const text = (html, pattern) => (html.match(pattern)?.[1] ?? '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();

const draw = (title, line) => `<!doctype html><meta charset="utf-8"><style>
@font-face{font-family:N;src:url(data:font/woff2;base64,${serif});font-weight:200 800}
@font-face{font-family:I;src:url(data:font/woff2;base64,${sans});font-weight:100 900}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;padding:56px 72px;display:grid;grid-template-rows:auto 1fr auto;background:#f6f7f2;color:#16211b;font-family:I;border-top:16px solid #155c41}
.brand{display:flex;align-items:center;gap:18px;font-size:32px;font-weight:700;letter-spacing:-.02em}.brand svg{width:56px;height:56px}
main{align-self:center}h1{max-width:1000px;font:550 88px/1.04 N;letter-spacing:-.03em;text-wrap:balance}
main p{max-width:900px;margin-top:26px;font-size:32px;line-height:1.4;color:#53605a;text-wrap:balance}
footer{display:flex;justify-content:space-between;border-top:2px solid #dfe4dc;padding-top:20px;font-size:23px;color:#53605a}footer b{color:#155c41;font-weight:600}
</style><div class="brand"><svg viewBox="0 0 32 32"><rect width="32" height="32" rx="7" fill="#155c41"/><g fill="#fff"><rect x="8" y="17" width="3" height="7" rx="1"/><rect x="14.500" y="12.500" width="3" height="11.500" rx="1"/><rect x="21" y="7.500" width="3" height="16.500" rx="1"/></g></svg>YieldToolkit</div>
<main><h1>${title}</h1><p>${line}</p></main><footer><span>Free, no sign-up</span><b>yieldtoolkit.com</b></footer>`;

mkdirSync(new URL('public/og/', root), { recursive: true });
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
const save = async (path, title, line) => {
  await page.setContent(draw(title, line));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: new URL(path, root).pathname });
};
await save('public/og-yieldtoolkit.png', 'Dividend and investing calculators', 'What your shares pay, how much you need for a monthly income, and when you could stop working.');
for (const name of readdirSync(new URL('dist/', root)).filter((item) => item.endsWith('-calculator'))) {
  const html = readFileSync(new URL(`dist/${name}/index.html`, root), 'utf8');
  await save(`public/og/${name}.png`, text(html, /<h1[^>]*>(.*?)<\/h1>/s), text(html, /<h1[^>]*>.*?<\/h1>\s*<p[^>]*>(.*?)<\/p>/s));
}
await browser.close();
