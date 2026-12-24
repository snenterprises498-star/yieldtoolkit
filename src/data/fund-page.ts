import type { FieldGroup, ResultGroup } from '../layouts/CalculatorPage.astro';
import { fundCalculator, type FundConfig } from '../lib/calculators/fund';
import { formatCurrency, formatNumber, formatPercent } from '../lib/format';
import { formatDate, formatPayout, funds, recentPayouts, sharesForMonthlyIncome, trailingPayout, trailingYield, yearTotals, type Ticker } from './funds';

interface Assumptions { price: string; payout: string }
interface Options { ticker: Ticker; pathname: string; start: Assumptions; presets: { label: string; values: Assumptions }[]; growthFirst?: boolean }

/** Everything a fund page takes from its data, so the pages only hold their own writing. */
export function fundPage({ ticker, pathname, start, presets, growthFirst = false }: Options) {
  const fund = funds[ticker];
  const monthly = fund.paymentsPerYear === 12;
  const total = trailingPayout(fund);
  const word = monthly ? 'payout' : 'dividend';
  const fundConfig: FundConfig = {
    ticker, pathname, paymentsPerYear: fund.paymentsPerYear,
    defaults: {
      startWith: 'amount', amount: '10000', shares: '100', monthlyAdd: growthFirst ? '500' : '0', price: fund.price.toFixed(2), annualDps: String(Math.round(total * 10000) / 10000),
      priceGrowth: start.price, dividendGrowth: start.payout, years: growthFirst ? '20' : '10', tax: '0',
    },
  };
  const change = (field: 'price' | 'payout', assumption: Assumptions) => ({ [field === 'price' ? 'priceGrowth' : 'dividendGrowth']: assumption[field] });

  const groups: FieldGroup[] = [
    { legend: 'Your money', fields: [
      { name: 'startWith', label: 'Start with', type: 'select', options: [{ value: 'amount', label: 'Dollars invested' }, { value: 'shares', label: 'Shares you own' }] },
      { name: 'amount', label: 'Amount invested', prefix: '$' },
      { name: 'shares', label: `${ticker} shares`, suffix: 'shares' },
      { name: 'monthlyAdd', label: 'Add every month', prefix: '$' },
    ] },
    { legend: 'What happens next', fields: [
      { name: 'years', label: 'Years', suffix: 'years' },
      { name: 'priceGrowth', label: 'Share price change per year', suffix: '%', helper: 'Use a minus sign for a fall.' },
      { name: 'dividendGrowth', label: `${monthly ? 'Payout' : 'Dividend'} change per year`, suffix: '%' },
      { name: 'tax', label: `Tax on ${word}s`, suffix: '%', helper: '0 for an IRA.' },
    ] },
    { legend: 'Fund numbers', fields: [
      { name: 'price', label: 'Share price', prefix: '$' },
      { name: 'annualDps', label: `${monthly ? 'Payouts' : 'Dividends'} per share, one year`, prefix: '$' },
    ] },
  ];
  const later = { title: 'Later, if you reinvest', layout: 'rows' as const, items: [{ key: 'reinvest-value', strong: true }, { key: 'reinvest-income' }, { key: 'reinvest-month' }, { key: 'end-shares', label: 'Shares by then' }] };
  const cash = { title: 'Later, if you take the cash', layout: 'rows' as const, items: [{ key: 'cash-value' }, { key: 'cash-collected', label: 'Payouts collected' }, { key: 'cash-total', label: 'Both together', strong: true }, { key: 'cash-income' }] };
  const results: ResultGroup[] = [{ title: 'Today', items: [{ key: 'per-payout' }, { key: 'annual', label: 'Each year' }, { key: 'shares', label: 'Shares' }] }, later, cash];

  const updated = [fund.checked, fund.priceDate].sort().at(-1)!;
  return {
    fund, total, totalText: formatPayout(total), priceText: formatCurrency(fund.price), priceDate: formatDate(fund.priceDate), yieldText: formatPercent(trailingYield(fund)),
    props: {
      calculator: fundCalculator(fundConfig), fundConfig, pathname, updated, groups, results,
      formTitle: `Your ${ticker} numbers`,
      formNote: `Price from ${formatDate(fund.priceDate)}. The yearly ${word} is the last ${fund.paymentsPerYear} payments added up, from ${fund.issuer}. Change either one if you have a newer number.`,
      presets: { label: 'Try another future', options: presets.map(({ label, values }) => ({ label, values: { ...change('price', values), ...change('payout', values) } })) },
      resultTitle: `${ticker} result`,
      chartNote: 'Smooth lines come from using the same change every year. Real prices and payouts will not look like this.',
    },
    /** Newest first. */
    payoutRows: (count: number) => fund.payouts.slice(0, count).map((payout) => [formatDate(payout.ex), formatDate(payout.pay), formatPayout(payout.amount)]),
    yearRows: () => yearTotals(fund).map(({ year, total: sum, payments, change: move }) => {
      const short = payments !== null && payments < fund.paymentsPerYear;
      return [short ? `${year} (${payments} payments)` : year, formatPayout(Math.round(sum * 10000) / 10000), move === null ? '' : `${move > 0 ? '+' : ''}${(move * 100).toFixed(1)}%`];
    }),
    incomeRows: (targets: number[]) => targets.map((target) => {
      const { shares, cost } = sharesForMonthlyIncome(fund, target);
      return [formatCurrency(target, 0), formatNumber(shares), formatCurrency(cost, 0)];
    }),
    forIncome: (target: number) => sharesForMonthlyIncome(fund, target),
    dateRows: () => fund.schedule.map((date) => [formatDate(date.ex), formatDate(date.pay)]),
    recent: recentPayouts(fund),
  };
}
