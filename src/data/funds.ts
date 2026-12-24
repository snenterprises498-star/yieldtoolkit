import raw from './funds.json';

export interface Payout { ex: string; pay: string; amount: number }
export interface PayoutDate { ex: string; pay: string }
export interface Fund {
  name: string;
  issuer: string;
  source: string;
  update: string;
  paymentsPerYear: number;
  /** Percent a year: 0.06 means 0.06%. */
  expenseRatio: number;
  inception: string;
  price: number;
  priceDate: string;
  /** Newest first. */
  payouts: Payout[];
  /** Dates the fund company has already published, without amounts. */
  schedule: PayoutDate[];
  /** Totals for years older than the payout list. */
  yearTotals: Record<string, number>;
  checked: string;
}

export type Ticker = 'SCHD' | 'VOO' | 'JEPQ' | 'JEPI' | 'QQQI' | 'SPYI';
export const funds = raw as unknown as Record<Ticker, Fund>;

/** Adding decimals leaves dust such as 1.0556999999999999; payouts never have more than five decimals. */
const sum = (values: number[]) => Math.round(values.reduce((total, value) => total + value, 0) * 1e6) / 1e6;

/** Sum of the last 4 (quarterly) or 12 (monthly) payouts, not the latest payout multiplied. */
export const trailingPayout = (fund: Fund): number => sum(fund.payouts.slice(0, fund.paymentsPerYear).map((payout) => payout.amount));
export const trailingYield = (fund: Fund): number => trailingPayout(fund) / fund.price;

/** Latest payout first in line for people who budget on it. */
export const latestPayout = (fund: Fund): Payout => fund.payouts[0]!;
export const recentPayouts = (fund: Fund): Payout[] => fund.payouts.slice(0, fund.paymentsPerYear);

export function payoutRange(fund: Fund): { low: Payout; high: Payout } {
  const recent = [...recentPayouts(fund)].sort((a, b) => a.amount - b.amount);
  return { low: recent[0]!, high: recent[recent.length - 1]! };
}

/** Next date the fund company has published that is still ahead of the build date. */
export function nextPayoutDate(fund: Fund, today = new Date().toISOString().slice(0, 10)): PayoutDate | null {
  return fund.schedule.find((date) => date.ex >= today) ?? null;
}

export interface YearTotal { year: number; total: number; payments: number | null; change: number | null }

/** Totals by calendar year of the ex-date. A year one payment short is kept, without a comparison; anything shorter is dropped. */
export function yearTotals(fund: Fund): YearTotal[] {
  const byYear = new Map<number, { total: number; payments: number | null }>();
  for (const [year, total] of Object.entries(fund.yearTotals)) byYear.set(Number(year), { total, payments: null });
  for (const payout of fund.payouts) {
    const year = Number(payout.ex.slice(0, 4));
    if (byYear.get(year)?.payments === null) continue;
    const entry = byYear.get(year) ?? { total: 0, payments: 0 };
    byYear.set(year, { total: sum([entry.total, payout.amount]), payments: (entry.payments ?? 0) + 1 });
  }
  return [...byYear.entries()]
    .filter(([, entry]) => entry.payments === null || entry.payments >= fund.paymentsPerYear - 1)
    .sort(([a], [b]) => b - a)
    .map(([year, entry]) => {
      const previous = byYear.get(year - 1);
      const full = (item?: { payments: number | null }) => item !== undefined && (item.payments === null || item.payments === fund.paymentsPerYear);
      const comparable = previous && full(previous) && full(entry);
      return { year, ...entry, change: comparable ? entry.total / previous.total - 1 : null };
    });
}

/** Whole shares and dollars needed for a monthly average, at the trailing payout and current price. */
export function sharesForMonthlyIncome(fund: Fund, monthly: number): { shares: number; cost: number } {
  const shares = Math.ceil((monthly * 12) / trailingPayout(fund) - 1e-9);
  return { shares, cost: shares * fund.price };
}

const dateFormat = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
const monthFormat = new Intl.DateTimeFormat('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
export const formatDate = (iso: string): string => dateFormat.format(new Date(`${iso}T00:00:00Z`));
export const formatMonth = (iso: string): string => monthFormat.format(new Date(`${iso}T00:00:00Z`));
/** Payouts are quoted to four or five decimals; keep what the fund company published. */
export const formatPayout = (amount: number): string => `$${amount.toFixed(Math.max(4, (String(amount).split('.')[1] ?? '').length))}`;
