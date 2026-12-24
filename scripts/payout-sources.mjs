// Reads payouts and prices from the fund companies' own public pages, once a day, under our own name.
// SCHD is not here on purpose: Schwab's site turns automated visits away, so its four payouts a year
// are typed into src/data/funds.json by hand (see README, "Payout data").
const UA = 'YieldToolkit/1.0';

export async function get(url, type = 'text') {
  for (let attempt = 1; ; attempt += 1) {
    try {
      const res = await fetch(url, { headers: { 'User-Agent': UA, Accept: type === 'json' ? 'application/json' : 'text/html' }, signal: AbortSignal.timeout(30_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return type === 'json' ? await res.json() : await res.text();
    } catch (error) {
      if (attempt === 3) throw new Error(`${new URL(url).hostname}: ${error.message}`);
      await new Promise((resolve) => setTimeout(resolve, attempt * 4000));
    }
  }
}

const iso = (us) => us.replace(/^(\d\d)\/(\d\d)\/(\d{4})$/, '$3-$1-$2');
const text = (html) => html.replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

/** Vanguard: JSON list of distributions plus a daily price. */
export function parseVanguard(distribution, price) {
  const payouts = distribution.divCapGain.item
    .filter((item) => item.type === 'Dividend')
    .map((item) => ({ ex: item.recordDate.slice(0, 10), pay: item.payableDate.slice(0, 10), amount: Number(item.perShareAmount.replace('$', '')) }));
  const market = price.currentPrice.dailyPrice.market;
  return { payouts, price: Number(market.price), priceDate: market.asOfDate.slice(0, 10) };
}

/** J.P. Morgan: JSON with only the most recent payout, so older ones stay in our own file. */
export function parseJpm(data) {
  const share = data.fundData.shareClass;
  const last = share.fundShareclassDividend;
  return {
    payouts: [{ ex: last.exDate, pay: last.payDate, amount: last.dividendAmount }],
    price: Math.round(share.nav.price * 100) / 100,
    priceDate: share.nav.date,
  };
}

/** NEOS: HTML table with every payout, plus dates (no amount yet) for the coming year. */
export function parseNeos(html) {
  const start = html.indexOf('id="tab-distribution-history"');
  if (start < 0) throw new Error('NEOS distribution table not found');
  const rows = [...html.slice(start).matchAll(/<tr>([\s\S]*?)<\/tr>/g)]
    .map((row) => [...row[1].matchAll(/<td[^>]*>([\s\S]*?)<\/td>/g)].map((cell) => text(cell[1])))
    .filter((cells) => cells.length >= 5 && /^\d\d\/\d\d\/\d{4}$/.test(cells[1]))
    .map((cells) => ({ ex: iso(cells[1]), pay: iso(cells[3]), amount: Number(cells[4].replace(/[$,]/g, '')) || null }));
  const nav = text(html).match(/\bNAV\b[^$]{0,80}\$\s?(\d+\.\d+)/);
  return {
    payouts: rows.filter((row) => row.amount),
    schedule: rows.filter((row) => !row.amount).map(({ ex, pay }) => ({ ex, pay })),
    price: nav ? Number(nav[1]) : null,
    priceDate: null,
  };
}

const CUSIP = { JEPI: '46641Q332', JEPQ: '46654Q203' };
export const readers = {
  vanguard: async (ticker) => parseVanguard(
    await get(`https://investor.vanguard.com/vmf/api/${ticker}/distribution`, 'json'),
    await get(`https://investor.vanguard.com/vmf/api/${ticker}/price`, 'json'),
  ),
  jpm: async (ticker) => parseJpm(await get(`https://am.jpmorgan.com/FundsMarketingHandler/product-data?cusip=${CUSIP[ticker]}&country=us&role=adv&language=en`, 'json')),
  neos: async (ticker) => parseNeos(await get(`https://neosfunds.com/${ticker.toLowerCase()}/`)),
};
