import { formatCurrency, formatNumber } from '../format';
import { change, money, parseNumbers, percent, positive, type CalculatorDefinition } from './fields';
import { copyLines, dollars, durationText, firstMonth, growMonthly, realReturn } from './shared';

interface Inputs { spending: number; otherIncome: number; tax: number; yieldPercent: number; portfolio: number; monthlyAdd: number; totalReturn: number; inflation: number }
interface Result { needed: number; dividendsNeeded: number; tax: number; months: number | null; balances: number[]; incomeNow: number }

const MAX_MONTHS = 60 * 12;
const RULES = {
  spending: positive('your monthly spending', 1e8), otherIncome: money('your other monthly income', 1e8), tax: percent('a tax rate', 0, 60),
  yieldPercent: { ...percent('a dividend yield', 0.1, 100), emptyMessage: 'Enter a dividend yield.' }, portfolio: money('what you have invested now'), monthlyAdd: money('what you add each month', 1e8),
  totalReturn: change('a yearly return', 30), inflation: percent('inflation', 0, 20),
};

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'live-off-dividends',
  defaults: { spending: '4000', otherIncome: '0', tax: '15', yieldPercent: '3.5', portfolio: '150000', monthlyAdd: '1500', totalReturn: '7', inflation: '3' },
  parse(state) {
    const { errors, values, isValid } = parseNumbers(state, RULES);
    return { isValid, errors, inputs: isValid ? values : null };
  },
  calculate(inputs) {
    const gap = Math.max(0, inputs.spending - inputs.otherIncome) * 12;
    const dividendsNeeded = gap / (1 - inputs.tax / 100);
    const needed = dividendsNeeded / (inputs.yieldPercent / 100);
    const balances = growMonthly(inputs.portfolio, inputs.monthlyAdd, realReturn(inputs.totalReturn, inputs.inflation), MAX_MONTHS);
    const months = firstMonth(balances, (balance) => balance >= needed);
    return { needed, dividendsNeeded, tax: dividendsNeeded - gap, months, balances, incomeNow: inputs.portfolio * inputs.yieldPercent / 100 * (1 - inputs.tax / 100) / 12 };
  },
  createView(inputs, result) {
    const lastYear = Math.min(60, Math.max(1, Math.ceil((result.months ?? MAX_MONTHS) / 12)));
    const years = Array.from({ length: lastYear + 1 }, (_, year) => year);
    const time = result.months === null ? 'Not within 60 years' : result.months === 0 ? 'You are there' : durationText(result.months);
    const share = result.needed > 0 ? Math.min(100, inputs.portfolio / result.needed * 100) : 100;
    return {
      values: {
        'primary-label': 'Portfolio you need to live off dividends',
        'primary-value': dollars(result.needed),
        'primary-note': `pays ${dollars(result.dividendsNeeded)} a year at a ${formatNumber(inputs.yieldPercent)}% yield`,
        time, progress: `${formatNumber(share, 1)}%`, 'income-now': formatCurrency(result.incomeNow),
        gap: formatCurrency(Math.max(0, inputs.spending - inputs.otherIncome)), dividends: dollars(result.dividendsNeeded), tax: dollars(result.tax), 'one-lower': dollars(result.needed * inputs.yieldPercent / Math.max(0.1, inputs.yieldPercent - 0.5)),
        message: inputs.yieldPercent > 7 ? 'A yield above 7% usually comes with a payout that moves around or a share price that slowly falls. Try the sum again at 4% before you rely on it.' : '',
      },
      labels: { 'one-lower': `If the yield were ${formatNumber(Math.max(0.1, inputs.yieldPercent - 0.5))}%` },
      states: { message: inputs.yieldPercent > 7 ? 'warning' : '' },
      rowVisibility: { tax: inputs.tax > 0 },
      chart: {
        title: "Your portfolio against the amount you need, in today's dollars",
        description: `You need ${dollars(result.needed)}. Starting from ${dollars(inputs.portfolio)} and adding ${dollars(inputs.monthlyAdd)} a month: ${time.toLowerCase()}.`,
        years,
        series: [
          { key: 'portfolio', label: 'Your portfolio', values: years.map((year) => result.balances[year * 12]!), lineStyle: 'solid', color: 'primary' },
          { key: 'needed', label: 'Amount you need', values: years.map(() => result.needed), lineStyle: 'dashed', color: 'secondary' },
        ],
      },
      copyText: copyLines('Live Off Dividends Calculator', '/live-off-dividends-calculator/', [
        `Spending ${formatCurrency(inputs.spending)} a month, other income ${formatCurrency(inputs.otherIncome)}, ${formatNumber(inputs.tax)}% tax, ${formatNumber(inputs.yieldPercent)}% yield`,
        `Portfolio needed: ${dollars(result.needed)}`, `Time to get there: ${time}`,
      ]),
    };
  },
};
