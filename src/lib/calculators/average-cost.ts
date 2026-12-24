import { parseSafeNumber } from '../parse';
import { formatCurrency, formatPercent, formatShares } from '../format';
import { hasFieldErrors, validateNumericValue, type FieldErrors, type NumberValidationRules } from '../validation';
import { money, positive, type CalculatorDefinition } from './fields';
import { rowNumbers } from './portfolio-yield';
import { copyLines } from './shared';

interface Inputs { lots: { shares: number; price: number }[]; fees: number; price: number | null; target: number | null }
interface Result { shares: number; cost: number; average: number; toBuy: number | null; reason: string }

const SHARES = positive('the shares you bought');
const PRICE = positive('the price you paid', 1e7);

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'average-cost',
  defaults: { shares0: '100', price0: '50', shares1: '50', price1: '40', currentPrice: '35', target: '42', fees: '0' },
  parse(state) {
    const errors: FieldErrors<string> = {};
    const read = (key: string, rules: NumberValidationRules, optional = false) => {
      const raw = String(state[key] ?? '');
      if (optional && !raw.trim()) return null;
      const value = parseSafeNumber(raw);
      const message = validateNumericValue(value, rules);
      if (message) errors[key] = message;
      return value;
    };
    const lots = rowNumbers(state, 'shares').map((row) => ({ shares: read(`shares${row}`, SHARES) ?? 0, price: read(`price${row}`, PRICE) ?? 0 }));
    const inputs: Inputs = {
      lots, fees: read('fees', money('your fees'), true) ?? 0,
      price: read('currentPrice', positive("today's price", 1e7), true), target: read('target', positive('the average you want', 1e7), true),
    };
    const isValid = lots.length > 0 && !hasFieldErrors(errors);
    return { isValid, errors, inputs: isValid ? inputs : null };
  },
  calculate({ lots, fees, price, target }) {
    const shares = lots.reduce((total, lot) => total + lot.shares, 0);
    const cost = lots.reduce((total, lot) => total + lot.shares * lot.price, fees);
    const average = cost / shares;
    if (price === null || target === null) return { shares, cost, average, toBuy: null, reason: "Fill in today's price and the average you want to see how many shares to buy." };
    if (Math.abs(target - average) < 1e-9) return { shares, cost, average, toBuy: 0, reason: 'Your average is already there.' };
    const toBuy = (cost - target * shares) / (target - price);
    if (toBuy > 0) return { shares, cost, average, toBuy, reason: '' };
    return { shares, cost, average, toBuy: null, reason: target < average
      ? `Buying at ${formatCurrency(price)} cannot bring your average down to ${formatCurrency(target)}. The price has to be below the average you want.`
      : `Your average is ${formatCurrency(average)}, already below ${formatCurrency(target)}.` };
  },
  createView(inputs, result) {
    const { shares, cost, average, toBuy } = result;
    const gain = inputs.price === null ? null : shares * inputs.price - cost;
    const buying = toBuy !== null && toBuy > 0;
    return {
      values: {
        'primary-label': 'Your average cost per share', 'primary-value': formatCurrency(average), 'primary-note': `${formatShares(shares)} shares for ${formatCurrency(cost)}`,
        'to-buy': buying ? formatShares(toBuy) : toBuy === 0 ? '0' : 'Not possible', 'to-spend': buying ? formatCurrency(toBuy * inputs.price!) : '', 'new-shares': buying ? formatShares(shares + toBuy) : '', 'new-average': buying ? formatCurrency(inputs.target!) : '',
        exact: formatCurrency(average, 4), 'break-even': inputs.price === null ? '' : inputs.price < average ? formatPercent(average / inputs.price - 1) : 'Already above',
        value: inputs.price === null ? '' : formatCurrency(shares * inputs.price), gain: gain === null ? '' : `${formatCurrency(gain)} (${formatPercent(gain / cost)})`, message: result.reason,
      },
      labels: { 'to-buy': inputs.target === null ? 'Shares to buy' : `Shares to buy for a ${formatCurrency(inputs.target)} average`, gain: gain !== null && gain < 0 ? 'Loss so far' : 'Gain so far' },
      rowVisibility: { 'to-buy': toBuy !== null || (inputs.target !== null && inputs.price !== null), 'to-spend': buying, 'new-shares': buying, 'new-average': buying, value: inputs.price !== null, gain: inputs.price !== null, 'break-even': inputs.price !== null },
      copyText: copyLines('Average Down Calculator', '/average-cost-calculator/', [
        ...inputs.lots.map((lot, index) => `Buy ${index + 1}: ${formatShares(lot.shares)} shares at ${formatCurrency(lot.price)}`), `Average cost: ${formatCurrency(average)} a share (${formatCurrency(average, 4)}) on ${formatShares(shares)} shares`,
        ...(buying ? [`To reach ${formatCurrency(inputs.target!)}: buy ${formatShares(toBuy)} more at ${formatCurrency(inputs.price!)}, costing ${formatCurrency(toBuy * inputs.price!)}`] : []),
      ]),
    };
  },
};
