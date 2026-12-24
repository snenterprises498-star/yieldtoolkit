import { parseSafeNumber } from '../parse';
import { formatCurrency, formatNumber, formatPercent } from '../format';
import { hasFieldErrors, validateNumericValue, type FieldErrors } from '../validation';
import { money, positive, type CalculatorDefinition } from './fields';
import { copyLines } from './shared';

interface Holding { value: number; dividends: number; cost: number | null }
interface Result { value: number; dividends: number; cost: number | null; top: Holding & { position: number } }

const VALUE = positive('what this holding is worth today');
const DIVIDENDS = money('its yearly dividends');
const COST = { ...positive('what you paid'), emptyMessage: 'Enter what you paid, or leave it empty.' };

/** Row numbers used by fields such as value0, value1… */
export const rowNumbers = (state: Record<string, unknown>, field: string): number[] =>
  Object.keys(state).filter((key) => key.startsWith(field) && /^\d+$/.test(key.slice(field.length))).map((key) => Number(key.slice(field.length))).sort((a, b) => a - b);

export const calculator: CalculatorDefinition<Holding[], Result> = {
  toolId: 'portfolio-yield',
  defaults: { value0: '12000', dividends0: '420', cost0: '11000', value1: '10000', dividends1: '480', cost1: '14000', value2: '8000', dividends2: '300', cost2: '10000' },
  parse(state) {
    const errors: FieldErrors<string> = {};
    const holdings = rowNumbers(state, 'value').map((row): Holding => {
      const read = (field: string, rules: typeof VALUE, optional = false) => {
        const raw = String(state[`${field}${row}`] ?? '');
        if (optional && !raw.trim()) return null;
        const value = parseSafeNumber(raw);
        const message = validateNumericValue(value, rules);
        if (message) errors[`${field}${row}`] = message;
        return value;
      };
      return { value: read('value', VALUE) ?? 0, dividends: read('dividends', DIVIDENDS) ?? 0, cost: read('cost', COST, true) };
    });
    const isValid = holdings.length > 0 && !hasFieldErrors(errors);
    return { isValid, errors, inputs: isValid ? holdings : null };
  },
  calculate(holdings) {
    const add = (pick: (holding: Holding) => number) => holdings.reduce((total, holding) => total + pick(holding), 0);
    const position = holdings.reduce((best, holding, index) => (holding.dividends > holdings[best]!.dividends ? index : best), 0);
    return { value: add((h) => h.value), dividends: add((h) => h.dividends), cost: holdings.every((h) => h.cost !== null) ? add((h) => h.cost!) : null, top: { ...holdings[position]!, position: position + 1 } };
  },
  createView(holdings, result) {
    const share = result.dividends > 0 ? result.top.dividends / result.dividends : 0;
    return {
      values: {
        'primary-label': 'Portfolio dividend yield',
        'primary-value': formatPercent(result.dividends / result.value),
        'primary-note': `${formatCurrency(result.dividends)} a year from ${formatCurrency(result.value)} in ${holdings.length} ${holdings.length === 1 ? 'holding' : 'holdings'}`,
        monthly: formatCurrency(result.dividends / 12), quarterly: formatCurrency(result.dividends / 4), yearly: formatCurrency(result.dividends), value: formatCurrency(result.value),
        cost: result.cost === null ? '' : formatCurrency(result.cost),
        'yield-on-cost': result.cost === null ? 'Add every cost' : formatPercent(result.dividends / result.cost),
        gain: result.cost === null ? '' : formatCurrency(result.value - result.cost),
        top: `Holding ${result.top.position}, ${formatNumber(share * 100, 1)}%`,
        message: holdings.length > 2 && share > 0.5 ? `Holding ${result.top.position} pays more than half of your dividends. A cut there would hurt more than a cut anywhere else.` : '',
      },
      labels: { gain: result.cost !== null && result.value < result.cost ? 'Loss on price so far' : 'Gain on price so far' },
      states: { message: 'warning' },
      rowVisibility: { cost: result.cost !== null, gain: result.cost !== null },
      copyText: copyLines('Portfolio Dividend Calculator', '/portfolio-dividend-yield-calculator/', [
        `${holdings.length} holdings worth ${formatCurrency(result.value)}`, `Dividends: ${formatCurrency(result.dividends)} a year, ${formatCurrency(result.dividends / 12)} a month on average`, `Yield: ${formatPercent(result.dividends / result.value)}`,
      ]),
    };
  },
};
