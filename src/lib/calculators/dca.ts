import { formatCurrency, formatNumber } from '../format';
import { change, money, parseNumbers, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, dollars, yearsText } from './shared';

interface Inputs { amount: number; perYear: number; start: number; annualReturn: number; years: number }
interface Result { yearly: { year: number; invested: number; value: number }[] }

const RULES = { amount: money('how much you invest each time', 1e9), start: money('what you start with'), annualReturn: change('a yearly return'), years: wholeYears('the number of years') };
const NAMES: Record<number, string> = { 52: 'week', 26: 'two weeks', 12: 'month' };

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'dca',
  defaults: { amount: '500', perYear: '12', start: '0', annualReturn: '7', years: '20' },
  parse(state) {
    const { errors, values, isValid } = parseNumbers(state, RULES);
    return { isValid, errors, inputs: isValid ? { ...values, perYear: NAMES[Number(state.perYear)] ? Number(state.perYear) : 12 } : null };
  },
  calculate({ amount, perYear, start, annualReturn, years }) {
    const rate = (1 + annualReturn / 100) ** (1 / perYear) - 1;
    let value = start;
    const yearly = [{ year: 0, invested: start, value }];
    for (let year = 1; year <= years; year += 1) {
      for (let period = 0; period < perYear; period += 1) value = value * (1 + rate) + amount;
      yearly.push({ year, invested: start + amount * perYear * year, value });
    }
    return { yearly };
  },
  createView(inputs, { yearly }) {
    const end = yearly[yearly.length - 1]!;
    const span = yearsText(inputs.years);
    const gain = end.value - end.invested;
    return {
      values: {
        'primary-label': `Value after ${span}`, 'primary-value': dollars(end.value), 'primary-note': `${formatCurrency(inputs.amount)} every ${NAMES[inputs.perYear]} at ${formatNumber(inputs.annualReturn)}% a year`,
        invested: dollars(end.invested), gain: dollars(gain), multiple: end.invested > 0 ? `${formatNumber(end.value / end.invested, 2, 2)}x` : 'N/A',
        'per-year': dollars(inputs.amount * inputs.perYear), buys: formatNumber(inputs.perYear * inputs.years),
      },
      labels: { gain: gain < 0 ? 'Loss' : 'Growth' },
      chart: {
        title: 'What you put in and what it grows to', description: `Deposits add up to ${dollars(end.invested)}. The projected value is ${dollars(end.value)}.`, years: yearly.map((point) => point.year),
        series: [{ key: 'value', label: 'Projected value', values: yearly.map((point) => point.value), lineStyle: 'solid', color: 'primary' }, { key: 'invested', label: 'Money you put in', values: yearly.map((point) => point.invested), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('DCA Calculator', '/dca-calculator/', [`${formatCurrency(inputs.amount)} every ${NAMES[inputs.perYear]} for ${span}, starting with ${dollars(inputs.start)}, ${formatNumber(inputs.annualReturn)}% a year`, `Put in: ${dollars(end.invested)}`, `Value: ${dollars(end.value)}`]),
    };
  },
};
