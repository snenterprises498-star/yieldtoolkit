import { describe, expect, it } from 'vitest';
import { mergeFund } from '../../scripts/update-payouts.mjs';
import { formatPayout, funds, sharesForMonthlyIncome, trailingPayout, yearTotals, type Fund } from './funds';

describe('payout file', () => {
  for (const [ticker, fund] of Object.entries(funds)) {
    it(`${ticker} is in order and complete`, () => {
      const dates = fund.payouts.map((payout) => payout.ex);
      expect(dates).toEqual([...dates].sort().reverse());
      expect(new Set(dates).size).toBe(dates.length);
      expect(fund.payouts.length).toBeGreaterThanOrEqual(fund.paymentsPerYear);
      expect(fund.payouts.every((payout) => payout.pay >= payout.ex && payout.amount > 0)).toBe(true);
      expect(fund.schedule.every((date) => date.ex > dates[0]!)).toBe(true);
      const gaps = dates.slice(0, fund.paymentsPerYear).map((date, index) => (Date.parse(date) - Date.parse(dates[index + 1] ?? date)) / 86_400_000);
      expect(Math.max(...gaps)).toBeLessThan(fund.paymentsPerYear === 12 ? 45 : 110);
    });
  }
});

const fund: Fund = {
  name: 'Test', issuer: 'Test', source: '', update: 'neos', paymentsPerYear: 4, expenseRatio: 0.1, inception: '2020-01-01', price: 50, priceDate: '2026-12-01', checked: '2026-12-01',
  payouts: [{ ex: '2026-09-23', pay: '2026-09-28', amount: 0.1 }, { ex: '2026-06-24', pay: '2026-06-29', amount: 0.2 }, { ex: '2026-03-25', pay: '2026-03-30', amount: 0.3 }, { ex: '2025-12-10', pay: '2025-12-15', amount: 0.4 }],
  schedule: [{ ex: '2026-12-09', pay: '2026-12-14' }], yearTotals: { 2024: 0.8, 2025: 1 },
};

describe('fund sums', () => {
  it('adds the last four payouts without rounding dust', () => {
    expect(trailingPayout(fund)).toBe(1);
    expect(formatPayout(trailingPayout(funds.SCHD))).toBe('$1.0557');
  });
  it('rounds shares up', () => expect(sharesForMonthlyIncome(fund, 100)).toEqual({ shares: 1200, cost: 60000 }));
  it('does not compare a year that is still missing a payment', () => expect(yearTotals(fund).map((row) => [row.year, row.payments, row.change])).toEqual([[2026, 3, null], [2025, null, 0.25], [2024, null, null]]));
});

describe('mergeFund', () => {
  const december = { ex: '2026-12-09', pay: '2026-12-14', amount: 0.25 };
  it('adds a new payout, clears its date from the schedule and refreshes the price', () => {
    const result = mergeFund('T', fund, { payouts: [december], price: 51, priceDate: '2026-12-10' }, '2026-12-11');
    expect(result.added).toBe(1);
    expect(result.fund.payouts[0]).toEqual(december);
    expect(result.fund.schedule).toEqual([]);
    expect([result.fund.price, result.fund.priceDate, result.fund.checked]).toEqual([51, '2026-12-10', '2026-12-11']);
  });
  it('changes nothing when there is no news', () => expect(mergeFund('T', fund, { payouts: fund.payouts, price: 51, priceDate: '2026-12-02' }, '2026-12-03').changed).toBe(false));
  it('stops on numbers that look wrong', () => {
    expect(() => mergeFund('T', fund, { payouts: [{ ...december, amount: 5 }] }, '2026-12-11')).toThrow('far from the usual');
    expect(() => mergeFund('T', fund, { payouts: [{ ...december, pay: '2026-12-01' }] }, '2026-12-11')).toThrow('bad date');
    expect(() => mergeFund('T', fund, { payouts: [{ ...fund.payouts[0]!, amount: 0.12 }] }, '2026-12-11')).toThrow('issuer now shows');
    expect(() => mergeFund('T', fund, { payouts: [], price: 500 }, '2026-12-11')).toThrow('price');
  });
});
