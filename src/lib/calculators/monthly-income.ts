import { formatCurrency, formatNumber, formatPercent } from '../format';
import { parseNumbers, percent, positive, type CalculatorDefinition } from './fields';
import { copyLines, dollars } from './shared';

interface Inputs { mode: 'target' | 'amount'; target: number; amount: number; yieldPercent: number; tax: number }
interface Result { amount: number; yearly: number; beforeTax: number }

const RULES = {
  target: positive('the monthly income you want', 1e9), amount: positive('the amount you have invested'),
  yieldPercent: { ...percent('a dividend yield', 0.1, 100), emptyMessage: 'Enter a dividend yield.' }, tax: percent('a tax rate', 0, 60),
};

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'monthly-income',
  defaults: { mode: 'target', target: '1000', amount: '100000', yieldPercent: '4', tax: '0' },
  parse(state) {
    const mode = state.mode === 'amount' ? 'amount' : 'target';
    const { errors, values, isValid } = parseNumbers(state, RULES, [mode === 'amount' ? 'target' : 'amount']);
    return { isValid, errors, inputs: isValid ? { mode, ...values } : null };
  },
  calculate({ mode, target, amount, yieldPercent, tax }) {
    const kept = 1 - tax / 100;
    const beforeTax = mode === 'target' ? (target * 12) / kept : amount * yieldPercent / 100;
    return { amount: mode === 'target' ? beforeTax / (yieldPercent / 100) : amount, yearly: beforeTax * kept, beforeTax };
  },
  createView(inputs, { amount, yearly, beforeTax }) {
    const target = inputs.mode === 'target';
    const taxNote = inputs.tax > 0 ? ` after ${formatNumber(inputs.tax)}% tax` : '';
    return {
      values: {
        'primary-label': target ? `To make ${formatCurrency(inputs.target)} a month${taxNote}, invest` : `Average dividend income per month${taxNote}`,
        'primary-value': target ? dollars(amount) : formatCurrency(yearly / 12),
        'primary-note': target ? `at a ${formatNumber(inputs.yieldPercent)}% yield` : `from ${dollars(amount)} at a ${formatNumber(inputs.yieldPercent)}% yield`,
        monthly: formatCurrency(yearly / 12), quarterly: formatCurrency(yearly / 4), yearly: formatCurrency(yearly), amount: dollars(amount),
        'before-tax': formatCurrency(beforeTax), tax: formatCurrency(beforeTax - yearly),
        'per-hundred': dollars(1200 / (1 - inputs.tax / 100) / (inputs.yieldPercent / 100)),
        'one-lower': inputs.yieldPercent > 1.1 ? dollars(yearly / (1 - inputs.tax / 100) / ((inputs.yieldPercent - 1) / 100)) : '',
      },
      labels: { 'one-lower': `Same income if the yield were ${formatPercent((inputs.yieldPercent - 1) / 100)}` },
      rowVisibility: { 'before-tax': inputs.tax > 0, tax: inputs.tax > 0, 'one-lower': inputs.yieldPercent > 1.1 },
      fieldVisibility: { target, amount: !target },
      copyText: copyLines('Monthly Dividend Calculator', '/monthly-dividend-income-calculator/', [
        `${dollars(amount)} at a ${formatNumber(inputs.yieldPercent)}% yield`, `${formatCurrency(yearly / 12)} a month, ${formatCurrency(yearly)} a year${taxNote}`,
      ]),
    };
  },
};
