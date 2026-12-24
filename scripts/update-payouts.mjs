// Adds new payouts to src/data/funds.json. Run by .github/workflows/payouts.yml every weekday,
// or by hand: node scripts/update-payouts.mjs [--dry]
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { readers } from './payout-sources.mjs';

const FILE = new URL('../src/data/funds.json', import.meta.url);
const DAY = 86_400_000;
/** The price is only a starting value in a form, so refreshing it weekly is enough. */
const PRICE_REFRESH_DAYS = 7;
/** A quarterly fund that is this late probably needs a new entry typed in by hand. */
const MANUAL_REMINDER_DAYS = 98;

const daysBetween = (from, to) => (Date.parse(to) - Date.parse(from)) / DAY;
const isDate = (value) => /^\d{4}-\d\d-\d\d$/.test(value ?? '');

/** Merges one fund with what its issuer published. Throws when the new data looks wrong. */
export function mergeFund(ticker, fund, fresh, today) {
  const known = new Map(fund.payouts.map((payout) => [payout.ex, payout]));
  const recent = fund.payouts.slice(0, 12).map((payout) => payout.amount).sort((a, b) => a - b);
  const median = recent[Math.floor(recent.length / 2)];
  let added = 0;

  for (const payout of fresh.payouts) {
    if (!isDate(payout.ex) || !isDate(payout.pay) || payout.pay < payout.ex) throw new Error(`${ticker}: bad date ${payout.ex} / ${payout.pay}`);
    if (!(payout.amount > median * 0.3 && payout.amount < median * 3)) throw new Error(`${ticker}: ${payout.amount} on ${payout.ex} is far from the usual ${median}`);
    const old = known.get(payout.ex);
    if (!old) {
      known.set(payout.ex, payout);
      added += 1;
    } else if (Math.abs(old.amount - payout.amount) > 0.0005) {
      throw new Error(`${ticker}: ${payout.ex} was ${old.amount}, issuer now shows ${payout.amount}`);
    }
  }

  const payouts = [...known.values()].sort((a, b) => b.ex.localeCompare(a.ex));
  const schedule = [...new Map([...fund.schedule, ...(fresh.schedule ?? [])].map((date) => [date.ex, date])).values()]
    .filter((date) => !known.has(date.ex) && date.ex > payouts[0].ex)
    .sort((a, b) => a.ex.localeCompare(b.ex));

  const price = fresh.price;
  if (price && !(price > fund.price * 0.5 && price < fund.price * 2)) throw new Error(`${ticker}: price ${price} is far from ${fund.price}`);
  const refreshPrice = Boolean(price) && (added > 0 || daysBetween(fund.priceDate, today) >= PRICE_REFRESH_DAYS);
  const changed = added > 0 || refreshPrice || JSON.stringify(schedule) !== JSON.stringify(fund.schedule);
  if (!changed) return { fund, added, changed };
  return {
    added,
    changed,
    fund: {
      ...fund,
      payouts,
      schedule,
      price: refreshPrice ? price : fund.price,
      priceDate: refreshPrice ? fresh.priceDate ?? today : fund.priceDate,
      checked: today,
    },
  };
}

/** One payout per line, so a change is easy to read on GitHub. */
export function stringify(funds) {
  return `${JSON.stringify(funds, null, 2)
    .replace(/\{\s+("ex": "[^"]+"),\s+("pay": "[^"]+"),\s+("amount": [\d.]+)\s+\}/g, '{ $1, $2, $3 }')
    .replace(/\{\s+("ex": "[^"]+"),\s+("pay": "[^"]+")\s+\}/g, '{ $1, $2 }')}\n`;
}

async function main() {
  const today = new Date().toISOString().slice(0, 10);
  const funds = JSON.parse(readFileSync(FILE, 'utf8'));
  const news = [];
  const problems = [];
  const reminders = [];

  for (const [ticker, fund] of Object.entries(funds)) {
    if (fund.update === 'manual') {
      if (daysBetween(fund.payouts[0].ex, today) > MANUAL_REMINDER_DAYS) reminders.push(ticker);
      continue;
    }
    try {
      const result = mergeFund(ticker, fund, await readers[fund.update](ticker), today);
      if (result.changed) funds[ticker] = result.fund;
      if (result.added) news.push(`${ticker} $${result.fund.payouts[0].amount}`);
      console.log(`${ticker}: ${result.added} new payout(s)${result.changed ? ', file updated' : ''}`);
    } catch (error) {
      problems.push(error.message);
      console.error(`${ticker}: skipped. ${error.message}`);
    }
    // NEOS asks for 10 seconds between requests; everyone gets the same courtesy.
    await new Promise((resolve) => setTimeout(resolve, 10_500));
  }

  if (!process.argv.includes('--dry')) writeFileSync(FILE, stringify(funds));
  if (process.env.GITHUB_OUTPUT) {
    appendFileSync(process.env.GITHUB_OUTPUT, `message=${news.length ? `Add payouts: ${news.join(', ')}` : 'Refresh fund prices and dates'}\n`);
    appendFileSync(process.env.GITHUB_OUTPUT, `todo=${[...reminders.map((ticker) => `${ticker}: add the latest payout by hand`), ...problems].join(' | ').replace(/\n/g, ' ')}\n`);
  }
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) await main();
