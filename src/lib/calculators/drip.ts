import { formatCurrency, formatNumber, formatPercent, formatShares } from '../format';
import { change, money, parseNumbers, percent, positive, wholeYears, type CalculatorDefinition } from './fields';
import { projectHolding, type HoldingInputs, type HoldingResult } from './holding';
import { copyLines, yearsText } from './shared';

interface Inputs extends HoldingInputs { startWith: string }

const RULES = {
  shares: positive('your number of shares'), amount: positive('the amount you have invested'), price: positive('the share price', 1e7),
  annualDps: money('the yearly dividend per share', 1e6), monthlyAdd: money('what you add each month', 1e9),
  priceGrowth: change('a yearly price change'), dividendGrowth: change('a yearly dividend change'), years: wholeYears('the number of years'), tax: percent('a tax rate', 0, 60),
};

export const calculator: CalculatorDefinition<Inputs, HoldingResult> = {
  toolId: 'drip',
  defaults: { startWith: 'shares', shares: '100', amount: '2500', price: '25', annualDps: '1.00', paymentsPerYear: '4', monthlyAdd: '0', priceGrowth: '5', dividendGrowth: '3', years: '10', tax: '0' },
  parse(state) {
    const startWith = state.startWith === 'amount' ? 'amount' : 'shares';
    const { errors, values: v, isValid } = parseNumbers(state, RULES, [startWith === 'amount' ? 'shares' : 'amount']);
    return { isValid, errors, inputs: isValid ? {
      startWith, shares: startWith === 'amount' ? v.amount / v.price : v.shares, price: v.price, annualDps: v.annualDps, paymentsPerYear: Number(state.paymentsPerYear),
      monthlyAdd: v.monthlyAdd, priceGrowthPercent: v.priceGrowth, dividendGrowthPercent: v.dividendGrowth, years: v.years, taxPercent: v.tax,
    } : null };
  },
  calculate: projectHolding,
  createView(inputs, { years, end }) {
    const span = yearsText(inputs.years);
    const cashTotal = end.cash.value + end.cash.dividendsTotal;
    const extra = end.reinvest.value - cashTotal;
    return {
      values: {
        'primary-label': `Value after ${span} with DRIP on`,
        'primary-value': formatCurrency(end.reinvest.value),
        'primary-note': `${formatShares(end.reinvest.shares)} shares at ${formatCurrency(end.price)} each`,
        'drip-income': formatCurrency(end.reinvest.dividendsThisYear),
        'extra-shares': formatShares(end.reinvest.shares - end.cash.shares),
        yield: formatPercent(inputs.annualDps / inputs.price),
        'cash-value': formatCurrency(end.cash.value),
        'cash-collected': formatCurrency(end.cash.dividendsTotal),
        'cash-total': formatCurrency(cashTotal),
        'cash-income': formatCurrency(end.cash.dividendsThisYear),
        difference: formatCurrency(extra),
        invested: formatCurrency(end.invested),
        reinvested: formatCurrency(end.reinvest.dividendsTotal),
        ...(extra < 0 ? { message: 'Taking the cash comes out ahead here, because the price does not grow enough to pay back what you reinvest.' } : { message: '' }),
      },
      labels: { 'drip-income': `Dividends in year ${inputs.years}, DRIP on`, 'cash-income': `Dividends in year ${inputs.years}, DRIP off` },
      states: { message: extra < 0 ? 'warning' : '' },
      fieldVisibility: { shares: inputs.startWith === 'shares', amount: inputs.startWith === 'amount' },
      chart: {
        title: `DRIP on or off, ${span}`,
        description: `With DRIP the holding ends at ${formatCurrency(end.reinvest.value)}. Without it, shares and collected cash add up to ${formatCurrency(cashTotal)}.`,
        years: years.map((point) => point.year),
        series: [
          { key: 'drip', label: 'DRIP on', values: years.map((point) => point.reinvest.value), lineStyle: 'solid', color: 'primary' },
          { key: 'cash', label: 'DRIP off (shares + cash)', values: years.map((point) => point.cash.value + point.cash.dividendsTotal), lineStyle: 'dashed', color: 'secondary' },
        ],
      },
      copyText: copyLines('DRIP Calculator', '/drip-calculator/', [
        `Start: ${formatShares(inputs.shares)} shares at ${formatCurrency(inputs.price)}, paying ${formatCurrency(inputs.annualDps)} a share a year`,
        `Price ${formatNumber(inputs.priceGrowthPercent)}% a year, dividend ${formatNumber(inputs.dividendGrowthPercent)}% a year, ${formatCurrency(inputs.monthlyAdd)} added monthly, ${formatNumber(inputs.taxPercent)}% tax, ${span}`,
        `DRIP on: ${formatCurrency(end.reinvest.value)}`,
        `DRIP off: ${formatCurrency(end.cash.value)} in shares + ${formatCurrency(end.cash.dividendsTotal)} cash`,
      ]),
    };
  },
};
