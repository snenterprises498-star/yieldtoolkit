import { formatCurrency, formatPercent } from '../format';
import { change, money, parseNumbers, percent, positive, wholeYears, type CalculatorDefinition } from './fields';
import { projectHolding, type HoldingResult } from './holding';
import { copyLines, yearsText } from './shared';

interface Inputs { amount: number; yieldPercent: number; dividendGrowth: number; priceGrowth: number; years: number; monthlyAdd: number; paymentsPerYear: number; tax: number; drip: boolean }

const RULES = {
  amount: positive('the amount you want to invest'), yieldPercent: percent('a dividend yield'), dividendGrowth: change('a yearly dividend change'), priceGrowth: change('a yearly price change'),
  years: wholeYears('the number of years'), monthlyAdd: money('what you add each month', 1e9), tax: percent('a tax rate', 0, 60),
};
const PRICE = 100;

export const calculator: CalculatorDefinition<Inputs, HoldingResult> = {
  toolId: 'dividend',
  defaults: { amount: '10000', yieldPercent: '4', monthlyAdd: '0', years: '10', dividendGrowth: '3', priceGrowth: '3', paymentsPerYear: '4', tax: '0', drip: true },
  parse(state) {
    const { errors, values, isValid } = parseNumbers(state, RULES);
    return { isValid, errors, inputs: isValid ? { ...values, paymentsPerYear: Number(state.paymentsPerYear), drip: Boolean(state.drip) } : null };
  },
  calculate: (inputs) => projectHolding({
    shares: inputs.amount / PRICE, price: PRICE, annualDps: inputs.yieldPercent, priceGrowthPercent: inputs.priceGrowth, dividendGrowthPercent: inputs.dividendGrowth,
    years: inputs.years, paymentsPerYear: inputs.paymentsPerYear, monthlyAdd: inputs.monthlyAdd, taxPercent: inputs.tax,
  }),
  createView(inputs, { years, end }) {
    const pick = (point: (typeof years)[number]) => (inputs.drip ? point.reinvest : point.cash);
    const span = yearsText(inputs.years);
    const last = pick(end);
    const total = last.value + (inputs.drip ? 0 : last.dividendsTotal);
    return {
      values: {
        'primary-label': `Dividend income in year ${inputs.years}`,
        'primary-value': formatCurrency(last.dividendsThisYear),
        'primary-note': `${formatCurrency(last.dividendsThisYear / 12)} a month on average, up from ${formatCurrency(pick(years[1]!).dividendsThisYear / 12)} in year 1`,
        'year-one': formatCurrency(pick(years[1]!).dividendsThisYear),
        'all-dividends': formatCurrency(last.dividendsTotal),
        'yield-on-cost': formatPercent(last.dividendsThisYear / end.invested),
        invested: formatCurrency(end.invested),
        'end-value': formatCurrency(last.value),
        total: formatCurrency(total),
        gain: formatCurrency(total - end.invested),
      },
      labels: {
        'all-dividends': `All dividends over ${span}`,
        'end-value': inputs.drip ? 'Value with dividends reinvested' : 'Value of your shares',
        total: inputs.drip ? 'Ending value' : 'Shares plus dividends kept',
      },
      chart: {
        title: 'Dividend income each year',
        description: `Income goes from ${formatCurrency(pick(years[1]!).dividendsThisYear)} in year 1 to ${formatCurrency(last.dividendsThisYear)} in year ${inputs.years}.`,
        years: years.slice(1).map((point) => point.year),
        series: [
          { key: 'chosen', label: inputs.drip ? 'Dividends reinvested' : 'Dividends taken as cash', values: years.slice(1).map((point) => pick(point).dividendsThisYear), lineStyle: 'solid', color: 'primary' },
          { key: 'other', label: inputs.drip ? 'If you took the cash' : 'If you reinvested', values: years.slice(1).map((point) => (inputs.drip ? point.cash : point.reinvest).dividendsThisYear), lineStyle: 'dashed', color: 'secondary' },
        ],
      },
      copyText: copyLines('Dividend Calculator', '/dividend-calculator/', [
        `${formatCurrency(inputs.amount)} at a ${inputs.yieldPercent}% yield, ${formatCurrency(inputs.monthlyAdd)} added monthly, ${span}, DRIP ${inputs.drip ? 'on' : 'off'}`,
        `Dividend growth ${inputs.dividendGrowth}%, price growth ${inputs.priceGrowth}%, tax ${inputs.tax}%`,
        `Income in year ${inputs.years}: ${formatCurrency(last.dividendsThisYear)}`,
        `All dividends: ${formatCurrency(last.dividendsTotal)}. ${inputs.drip ? 'Ending value' : 'Shares plus dividends'}: ${formatCurrency(total)}`,
      ]),
    };
  },
};
