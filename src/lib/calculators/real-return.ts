import { formatNumber, formatPercent } from '../format';
import { change, money, parseNumbers, percent, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, dollars, realReturn, yearsText } from './shared';

interface Inputs { nominal: number; inflation: number; amount: number; years: number }
interface Result { real: number; nominalValue: number; realValue: number }

const RULES = { nominal: change('your yearly return'), inflation: percent('inflation', -10, 50), amount: money('an amount'), years: wholeYears('the number of years', 1, 60) };

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'real-return',
  defaults: { nominal: '8', inflation: '3', amount: '100000', years: '10' },
  parse(state) {
    const { errors, values, isValid } = parseNumbers(state, RULES);
    return { isValid, errors, inputs: isValid ? values : null };
  },
  calculate({ nominal, inflation, amount, years }) {
    const real = realReturn(nominal, inflation);
    return { real, nominalValue: amount * (1 + nominal / 100) ** years, realValue: amount * (1 + real / 100) ** years };
  },
  createView(inputs, { real, nominalValue, realValue }) {
    const years = Array.from({ length: inputs.years + 1 }, (_, year) => year);
    const span = yearsText(inputs.years);
    return {
      values: {
        'primary-label': 'Return after inflation', 'primary-value': formatPercent(real / 100), 'primary-note': `a year, from ${formatNumber(inputs.nominal)}% before ${formatNumber(inputs.inflation)}% inflation`,
        'real-value': dollars(realValue), 'nominal-value': dollars(nominalValue), 'lost': dollars(nominalValue - realValue), rough: `${formatNumber(inputs.nominal - inputs.inflation)}%`, 'break-even': `${formatNumber(inputs.inflation)}%`,
        message: real < 0 ? 'Your money grows more slowly than prices do, so it buys less each year.' : '',
      },
      labels: { 'real-value': `Worth in ${span}, today's dollars`, 'nominal-value': `Account balance in ${span}` },
      states: { message: 'warning' },
      chart: {
        title: 'Account balance and what it can buy', description: `After ${span} the balance reads ${dollars(nominalValue)} and buys what ${dollars(realValue)} buys today.`, years,
        series: [{ key: 'real', label: "In today's dollars", values: years.map((year) => inputs.amount * (1 + real / 100) ** year), lineStyle: 'solid', color: 'primary' }, { key: 'nominal', label: 'Account balance', values: years.map((year) => inputs.amount * (1 + inputs.nominal / 100) ** year), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('Inflation-Adjusted Return Calculator', '/real-return-calculator/', [`${formatNumber(inputs.nominal)}% return, ${formatNumber(inputs.inflation)}% inflation`, `Return after inflation: ${formatPercent(real / 100)} a year`, `${dollars(inputs.amount)} after ${span}: ${dollars(nominalValue)} on paper, ${dollars(realValue)} in today's dollars`]),
    };
  },
};
