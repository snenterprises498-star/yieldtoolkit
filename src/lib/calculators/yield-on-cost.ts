import { formatCurrency, formatNumber, formatPercent } from '../format';
import { change, money, parseNumbers, positive, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, yearsText } from './shared';

interface Inputs { cost: number; dps: number; price: number; growth: number; years: number; shares: number }
interface Result { now: number; market: number; at: (years: number) => number }

const RULES = { cost: positive('what you paid per share', 1e7), dps: money('the yearly dividend per share', 1e6), price: positive("today's share price", 1e7), growth: change('a yearly dividend growth rate'), years: wholeYears('the number of years'), shares: money('your number of shares') };

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'yield-on-cost',
  defaults: { cost: '25', dps: '1.20', price: '40', growth: '6', years: '10', shares: '100' },
  parse(state) {
    const { errors, values, isValid } = parseNumbers(state, RULES);
    return { isValid, errors, inputs: isValid ? values : null };
  },
  calculate: ({ cost, dps, price, growth }) => ({ now: dps / cost, market: dps / price, at: (years) => (dps * (1 + growth / 100) ** years) / cost }),
  createView(inputs, result) {
    const years = Array.from({ length: inputs.years + 1 }, (_, year) => year);
    const then = result.at(inputs.years);
    return {
      values: {
        'primary-label': 'Yield on cost today', 'primary-value': formatPercent(result.now),
        'primary-note': `${formatCurrency(inputs.dps)} a year on shares that cost you ${formatCurrency(inputs.cost)}`,
        market: formatPercent(result.market), later: formatPercent(then), income: formatCurrency(inputs.dps * inputs.shares),
        'in-5': formatPercent(result.at(5)), 'in-10': formatPercent(result.at(10)), 'in-20': formatPercent(result.at(20)),
        'income-later': formatCurrency(then * inputs.cost * inputs.shares), paid: formatCurrency(inputs.cost * inputs.shares),
      },
      labels: { later: `Yield on cost in ${yearsText(inputs.years)}`, 'income-later': `Income per year in ${yearsText(inputs.years)}` },
      chart: {
        title: 'Yield on cost as the dividend grows', description: `From ${formatPercent(result.now)} today to ${formatPercent(then)} in ${yearsText(inputs.years)} at ${formatNumber(inputs.growth)}% dividend growth a year.`,
        years, format: 'percent',
        series: [{ key: 'yoc', label: 'Yield on cost', values: years.map(result.at), lineStyle: 'solid', color: 'primary' }, { key: 'market', label: "Yield at today's price", values: years.map(() => result.market), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('Yield on Cost Calculator', '/yield-on-cost-calculator/', [
        `Paid ${formatCurrency(inputs.cost)}, dividend ${formatCurrency(inputs.dps)} a year, growing ${formatNumber(inputs.growth)}%`, `Yield on cost today: ${formatPercent(result.now)}`, `In ${yearsText(inputs.years)}: ${formatPercent(then)}`,
      ]),
    };
  },
};
