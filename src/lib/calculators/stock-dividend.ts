import { formatCurrency, formatPercent, formatShares } from '../format';
import { money, parseNumbers, positive, type CalculatorDefinition } from './fields';
import { copyLines } from './shared';

interface Inputs { price: number; payout: number; perYear: number; startWith: string; shares: number }
interface Result { annualDps: number; yieldRatio: number; yearly: number; value: number }

const RULES = { price: positive('the share price', 1e7), payout: money('the dividend per share', 1e6), amount: positive('the amount you want to invest'), shares: positive('your number of shares') };
const NAMES: Record<number, string> = { 1: 'yearly', 2: 'half-yearly', 4: 'quarterly', 12: 'monthly' };

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'stock-dividend',
  defaults: { price: '50', payout: '0.50', perYear: '4', startWith: 'amount', amount: '10000', shares: '200' },
  parse(state) {
    const startWith = state.startWith === 'shares' ? 'shares' : 'amount';
    const { errors, values, isValid } = parseNumbers(state, RULES, [startWith === 'shares' ? 'amount' : 'shares']);
    const perYear = [1, 2, 4, 12].includes(Number(state.perYear)) ? Number(state.perYear) : 4;
    return { isValid, errors, inputs: isValid ? { price: values.price, payout: values.payout, perYear, startWith, shares: startWith === 'shares' ? values.shares : values.amount / values.price } : null };
  },
  calculate({ price, payout, perYear, shares }) {
    const annualDps = payout * perYear;
    return { annualDps, yieldRatio: annualDps / price, yearly: annualDps * shares, value: shares * price };
  },
  createView(inputs, result) {
    return {
      values: {
        'primary-label': 'Dividend income per year', 'primary-value': formatCurrency(result.yearly),
        'primary-note': `${formatShares(inputs.shares)} shares paying ${formatCurrency(result.annualDps)} each`,
        yield: formatPercent(result.yieldRatio), payment: formatCurrency(result.yearly / inputs.perYear), monthly: formatCurrency(result.yearly / 12),
        'annual-dps': formatCurrency(result.annualDps, 4), shares: formatShares(inputs.shares), value: formatCurrency(result.value),
        'for-hundred': result.annualDps > 0 ? `${formatShares(Math.ceil(1200 / result.annualDps - 1e-9))} shares, ${formatCurrency(Math.ceil(1200 / result.annualDps - 1e-9) * inputs.price, 0)}` : 'No dividend',
      },
      labels: { payment: `Each ${NAMES[inputs.perYear]} payment` },
      fieldVisibility: { amount: inputs.startWith === 'amount', shares: inputs.startWith === 'shares' },
      copyText: copyLines('Stock Dividend Calculator', '/single-stock-dividend-calculator/', [
        `${formatShares(inputs.shares)} shares at ${formatCurrency(inputs.price)}, ${formatCurrency(result.annualDps, 4)} a share a year (${NAMES[inputs.perYear]})`, `Yield ${formatPercent(result.yieldRatio)}`, `${formatCurrency(result.yearly)} a year, ${formatCurrency(result.yearly / 12)} a month on average`,
      ]),
    };
  },
};
