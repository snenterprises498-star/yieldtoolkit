import { formatCurrency, formatPercent, formatShares } from '../format';
import type { FieldErrors } from '../validation';
import { money, parseNumbers, positive, type CalculatorDefinition } from './fields';
import { copyLines, yearsText } from './shared';

interface Inputs { buy: number; sell: number; shares: number; fees: number; dividends: number; useDates: boolean; years: number }
interface Result { cost: number; proceeds: number; profit: number; total: number; yearly: number | null; breakEven: number }

const RULES = { buy: positive('the price you paid', 1e7), sell: money('the selling price', 1e7), shares: positive('your number of shares'), fees: money('your fees', 1e9), dividends: money('the dividends you received', 1e9), years: { ...money('how long you held', 100), emptyMessage: 'Enter the years held. Half a year is 0.5.', maxMessage: 'Enter 100 years or fewer.' } };
const DAY = 86_400_000;

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'stock-profit',
  defaults: { buy: '30', sell: '45', shares: '100', fees: '0', dividends: '0', held: 'years', years: '2', buyDate: '2024-01-15', sellDate: '2026-01-15' },
  parse(state) {
    const useDates = state.held === 'dates';
    const parsed = parseNumbers(state, RULES, useDates ? ['years'] : []);
    const errors: FieldErrors<string> = { ...parsed.errors };
    let years = parsed.values.years;
    if (useDates) {
      const start = Date.parse(`${state.buyDate}T00:00:00Z`);
      const end = Date.parse(`${state.sellDate}T00:00:00Z`);
      if (Number.isNaN(start)) errors.buyDate = 'Pick the date you bought.';
      if (Number.isNaN(end)) errors.sellDate = 'Pick the date you sold.';
      else if (end < start) errors.sellDate = 'The selling date is before the buying date.';
      years = (end - start) / DAY / 365.25;
    }
    const isValid = Object.keys(errors).length === 0;
    return { isValid, errors, inputs: isValid ? { ...parsed.values, years, useDates } : null };
  },
  calculate({ buy, sell, shares, fees, dividends, years }) {
    const cost = buy * shares + fees;
    const proceeds = sell * shares + dividends;
    const profit = proceeds - cost;
    return { cost, proceeds, profit, total: profit / cost, yearly: years >= 1 - 1 / 365 ? Math.max(0, proceeds / cost) ** (1 / years) - 1 : null, breakEven: Math.max(0, (cost - dividends) / shares) };
  },
  createView(inputs, result) {
    const loss = result.profit < 0;
    return {
      values: {
        'primary-label': loss ? 'Loss' : 'Profit', 'primary-value': formatCurrency(Math.abs(result.profit)), 'primary-note': `${formatPercent(result.total)} on ${formatCurrency(result.cost)}`,
        total: formatPercent(result.total), yearly: result.yearly === null ? 'Under a year' : formatPercent(result.yearly), 'break-even': formatCurrency(result.breakEven),
        cost: formatCurrency(result.cost), sale: formatCurrency(inputs.sell * inputs.shares), dividends: formatCurrency(inputs.dividends), fees: formatCurrency(inputs.fees), 'per-share': formatCurrency(result.profit / inputs.shares), held: yearsText(inputs.years),
      },
      labels: { 'per-share': loss ? 'Loss per share' : 'Profit per share' },
      rowVisibility: { dividends: inputs.dividends > 0, fees: inputs.fees > 0 },
      fieldVisibility: { years: !inputs.useDates, buyDate: inputs.useDates, sellDate: inputs.useDates },
      copyText: copyLines('Stock Profit Calculator', '/capital-gains-calculator/', [
        `${formatShares(inputs.shares)} shares, bought at ${formatCurrency(inputs.buy)}, sold at ${formatCurrency(inputs.sell)}`, `${loss ? 'Loss' : 'Profit'}: ${formatCurrency(Math.abs(result.profit))} (${formatPercent(result.total)}), before tax`,
        ...(result.yearly === null ? [] : [`Per year: ${formatPercent(result.yearly)} over ${yearsText(inputs.years)}`]),
      ]),
    };
  },
};
