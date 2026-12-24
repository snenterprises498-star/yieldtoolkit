import { formatCurrency, formatNumber, formatPerShare, formatShares } from '../format';
import { money, parseNumbers, positive, type CalculatorDefinition } from './fields';
import { copyLines } from './shared';

type Leftover = 'cash' | 'keep' | 'up';
interface Inputs { shares: number; price: number; newShares: number; oldShares: number; cost: number; leftover: Leftover }
interface Result { exact: number; held: number; price: number; fraction: number; cash: number; costBefore: number; costAfter: number }

const RULES = { shares: positive('your number of shares'), price: positive('the price before the split', 1e7), newShares: positive('the new shares in the ratio', 1000), oldShares: positive('the old shares in the ratio', 10000), cost: money('your total cost') };

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'stock-split',
  defaults: { newShares: '1', oldShares: '10', shares: '155', price: '2.00', cost: '620', leftover: 'cash' },
  parse(state) {
    const { errors, values, isValid } = parseNumbers(state, RULES);
    const leftover: Leftover = state.leftover === 'keep' || state.leftover === 'up' ? state.leftover : 'cash';
    return { isValid, errors, inputs: isValid ? { ...values, leftover } : null };
  },
  calculate({ shares, price, newShares, oldShares, cost, leftover }) {
    const exact = (shares * newShares) / oldShares;
    const whole = Math.floor(exact + 1e-9);
    const fraction = Math.max(0, exact - whole) < 1e-9 ? 0 : exact - whole;
    const held = leftover === 'keep' || fraction === 0 ? exact : leftover === 'up' ? whole + 1 : whole;
    const newPrice = (price * oldShares) / newShares;
    return { exact, held, price: newPrice, fraction, cash: leftover === 'cash' ? fraction * newPrice : 0, costBefore: cost / shares, costAfter: leftover === 'up' && fraction > 0 ? cost / held : cost / exact };
  },
  createView(inputs, result) {
    const reverse = inputs.newShares < inputs.oldShares;
    const ratio = `${formatNumber(inputs.newShares, 4)}-for-${formatNumber(inputs.oldShares, 4)}`;
    const hasCost = inputs.cost > 0;
    return {
      values: {
        'primary-label': `Shares after the ${ratio} ${reverse ? 'reverse split' : 'split'}`, 'primary-value': formatShares(result.held), 'primary-note': `at about ${formatCurrency(result.price)} each`,
        price: formatCurrency(result.price), 'value-before': formatCurrency(inputs.shares * inputs.price), 'value-after': formatCurrency(result.held * result.price + result.cash),
        exact: formatShares(result.exact), cash: formatCurrency(result.cash),
        'cost-before': hasCost ? formatPerShare(result.costBefore) : '', 'cost-after': hasCost ? formatPerShare(result.costAfter) : '', 'cost-total': hasCost ? formatCurrency(result.costAfter * result.held) : '',
        message: result.held === 0 ? 'You would hold less than one new share, so the whole position is paid out in cash.' : '',
      },
      labels: { 'value-after': result.cash > 0 ? 'Value after, with the cash' : 'Value after' },
      states: { message: result.held === 0 ? 'warning' : '' },
      rowVisibility: { exact: result.fraction > 0, cash: result.cash > 0, 'cost-before': hasCost, 'cost-after': hasCost, 'cost-total': hasCost },
      copyText: copyLines('Stock Split Calculator', '/stock-split-calculator/', [
        `${formatShares(inputs.shares)} shares at ${formatCurrency(inputs.price)}, ${ratio} ${reverse ? 'reverse split' : 'split'}`, `After: ${formatShares(result.held)} shares at about ${formatCurrency(result.price)}${result.cash > 0 ? ` plus ${formatCurrency(result.cash)} cash for the part share` : ''}`,
        ...(hasCost ? [`Cost per share: ${formatPerShare(result.costBefore)} before, ${formatPerShare(result.costAfter)} after`] : []),
      ]),
    };
  },
};
