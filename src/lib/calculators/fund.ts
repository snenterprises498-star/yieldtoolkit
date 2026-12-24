import type { CalculatorViewModel } from './view-model';
import { formatCurrency, formatNumber, formatPercent, formatShares } from '../format';
import { change, money, parseNumbers, percent, positive, wholeYears, type CalculatorDefinition, type FormState } from './fields';
import { yearsText } from './shared';
import { projectHolding, type HoldingInputs, type HoldingResult } from './holding';

/** What the page knows about a fund. The page writes it into the HTML; the script reads it back. */
export interface FundConfig {
  ticker: string;
  pathname: string;
  paymentsPerYear: number;
  defaults: FundFormState;
}

export interface FundFormState extends FormState {
  startWith: string;
  amount: string;
  shares: string;
  monthlyAdd: string;
  price: string;
  annualDps: string;
  priceGrowth: string;
  dividendGrowth: string;
  years: string;
  tax: string;
}

export interface FundInputs extends HoldingInputs { startWith: 'amount' | 'shares' }

const RULES = {
  amount: positive('the amount you have invested'),
  shares: positive('your number of shares'),
  monthlyAdd: money('what you add each month', 1e9),
  price: positive('the share price', 1e7),
  annualDps: money('the payout per share', 1e6),
  priceGrowth: change('a yearly price change'),
  dividendGrowth: change('a yearly payout change'),
  years: wholeYears('the number of years'),
  tax: percent('a tax rate', 0, 60),
};

export function parseFundForm(state: FormState, paymentsPerYear: number) {
  const startWith: 'amount' | 'shares' = state.startWith === 'shares' ? 'shares' : 'amount';
  const { errors, values, isValid } = parseNumbers(state, RULES, [startWith === 'shares' ? 'amount' : 'shares']);
  if (!isValid) return { isValid, errors, inputs: null };
  const inputs: FundInputs = {
    startWith,
    shares: startWith === 'shares' ? values.shares : values.amount / values.price,
    price: values.price,
    annualDps: values.annualDps,
    priceGrowthPercent: values.priceGrowth,
    dividendGrowthPercent: values.dividendGrowth,
    years: values.years,
    paymentsPerYear,
    monthlyAdd: values.monthlyAdd,
    taxPercent: values.tax,
  };
  return { isValid, errors, inputs };
}

export function createFundView(config: FundConfig, inputs: FundInputs, result: HoldingResult): CalculatorViewModel {
  const monthly = inputs.paymentsPerYear === 12;
  const { end } = result;
  const kept = 1 - inputs.taxPercent / 100;
  const annual = inputs.shares * inputs.annualDps * kept;
  const perPayout = annual / inputs.paymentsPerYear;
  const taxNote = inputs.taxPercent > 0 ? ` after ${formatNumber(inputs.taxPercent)}% tax` : '';
  const when = `year ${inputs.years}`;
  const span = yearsText(inputs.years);
  const cashTotal = end.cash.value + end.cash.dividendsTotal;
  const payoutWord = monthly ? 'month' : 'quarter';

  return {
    values: {
      'primary-label': `Average ${config.ticker} income per month, today${taxNote}`,
      'primary-value': formatCurrency(annual / 12),
      'primary-note': `${formatCurrency(annual)} a year from ${formatShares(inputs.shares)} shares worth ${formatCurrency(inputs.shares * inputs.price)}`,
      yield: `${formatPercent(inputs.annualDps / inputs.price)} payout yield`,
      'per-payout': formatCurrency(perPayout),
      annual: formatCurrency(annual),
      shares: formatShares(inputs.shares),
      invested: formatCurrency(end.invested),
      'reinvest-value': formatCurrency(end.reinvest.value),
      'reinvest-income': formatCurrency(end.reinvest.dividendsThisYear),
      'reinvest-month': formatCurrency(end.reinvest.dividendsThisYear / 12),
      'cash-value': formatCurrency(end.cash.value),
      'cash-collected': formatCurrency(end.cash.dividendsTotal),
      'cash-total': formatCurrency(cashTotal),
      'cash-income': formatCurrency(end.cash.dividendsThisYear),
      'end-price': formatCurrency(end.price),
      'end-dps': formatCurrency(end.dps),
      'end-shares': formatShares(end.reinvest.shares),
    },
    labels: {
      'per-payout': `Each ${payoutWord}`,
      'reinvest-value': `Reinvested: value after ${span}`,
      'reinvest-income': `Reinvested: payouts in ${when}`,
      'reinvest-month': `Reinvested: per month in ${when}`,
      'cash-value': `Taken as cash: share value after ${span}`,
      'cash-income': `Taken as cash: payouts in ${when}`,
      'end-price': `Price, end of ${when}`,
      'end-dps': `Payout per share, ${when}`,
    },
    fieldVisibility: { amount: inputs.startWith === 'amount', shares: inputs.startWith === 'shares' },
    chart: {
      title: `${config.ticker} over ${span}: reinvesting or taking the cash`,
      description: `Reinvesting ends at ${formatCurrency(end.reinvest.value)}. Taking the cash ends at ${formatCurrency(end.cash.value)} in shares plus ${formatCurrency(end.cash.dividendsTotal)} in payouts, ${formatCurrency(cashTotal)} together. Money put in: ${formatCurrency(end.invested)}.`,
      years: result.years.map((point) => point.year),
      format: 'currency',
      series: [
        { key: 'reinvest', label: 'Payouts reinvested', values: result.years.map((point) => point.reinvest.value), lineStyle: 'solid', color: 'primary' },
        { key: 'cash', label: 'Payouts taken as cash (shares + cash)', values: result.years.map((point) => point.cash.value + point.cash.dividendsTotal), lineStyle: 'dashed', color: 'secondary' },
      ],
    },
    copyText: [
      `${config.ticker} Dividend Calculator, YieldToolkit`,
      `${formatShares(inputs.shares)} shares at ${formatCurrency(inputs.price)}, payout ${formatCurrency(inputs.annualDps)} a share a year${taxNote}`,
      `Today: ${formatCurrency(annual / 12)} a month on average, ${formatCurrency(perPayout)} each ${payoutWord}, ${formatCurrency(annual)} a year`,
      `Assumed: price ${formatNumber(inputs.priceGrowthPercent)}% a year, payout ${formatNumber(inputs.dividendGrowthPercent)}% a year, ${formatCurrency(inputs.monthlyAdd)} added monthly, ${span}`,
      `Reinvested: ${formatCurrency(end.reinvest.value)}, paying ${formatCurrency(end.reinvest.dividendsThisYear)} in ${when}`,
      `Taken as cash: ${formatCurrency(end.cash.value)} in shares + ${formatCurrency(end.cash.dividendsTotal)} in payouts`,
      'An estimate from these inputs, not advice.',
      `https://yieldtoolkit.com${config.pathname}`,
    ].join('\n'),
  };
}

export function fundCalculator(config: FundConfig): CalculatorDefinition<FundInputs, HoldingResult> {
  return {
    toolId: 'fund',
    defaults: config.defaults,
    parse: (state) => parseFundForm(state, config.paymentsPerYear),
    calculate: projectHolding,
    createView: (inputs, result) => createFundView(config, inputs, result),
  };
}
