import { formatCurrency, formatNumber, formatPercent, formatPerShare } from '../format';
import { change, money, parseNumbers, positive, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, yearsText } from './shared';

interface Inputs { mode: 'project' | 'rate'; dps: number; growth: number; years: number; shares: number; first: number; last: number; span: number }
interface Result { rate: number; perShare: number[] }

const RULES = {
  dps: positive('the dividend per share', 1e6), growth: change('a yearly growth rate'), years: wholeYears('the number of years'), shares: money('your number of shares'),
  first: positive('the older dividend', 1e6), last: positive('the newer dividend', 1e6), span: wholeYears('the years between them', 1, 60),
};
const PROJECT = ['dps', 'growth', 'years', 'shares'] as const;
const RATE = ['first', 'last', 'span'] as const;

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'dividend-growth',
  defaults: { mode: 'project', dps: '2.00', growth: '6', years: '10', shares: '100', first: '0.4194', last: '1.0557', span: '10' },
  parse(state) {
    const mode = state.mode === 'rate' ? 'rate' : 'project';
    const { errors, values, isValid } = parseNumbers(state, RULES, mode === 'rate' ? [...PROJECT] : [...RATE]);
    return { isValid, errors, inputs: isValid ? { mode, ...values } : null };
  },
  calculate(inputs) {
    if (inputs.mode === 'rate') {
      const rate = (inputs.last / inputs.first) ** (1 / inputs.span) - 1;
      return { rate, perShare: Array.from({ length: inputs.span + 1 }, (_, year) => inputs.first * (1 + rate) ** year) };
    }
    return { rate: inputs.growth / 100, perShare: Array.from({ length: inputs.years }, (_, year) => inputs.dps * (1 + inputs.growth / 100) ** year) };
  },
  createView(inputs, { rate, perShare }) {
    const project = inputs.mode === 'project';
    const total = perShare.reduce((sum, value) => sum + value, 0) * inputs.shares;
    const last = perShare[perShare.length - 1]!;
    const doubling = rate > 0 ? Math.log(2) / Math.log(1 + rate) : null;
    return {
      values: {
        'primary-label': project ? `Dividend income in year ${inputs.years}` : 'Dividend growth per year',
        'primary-value': project ? formatCurrency(last * inputs.shares) : formatPercent(rate),
        'primary-note': project ? `${formatPerShare(last)} a share on ${formatNumber(inputs.shares, 4)} shares` : `from ${formatPerShare(inputs.first)} to ${formatPerShare(inputs.last)} a share in ${yearsText(inputs.span)}`,
        'year-one': formatCurrency(inputs.dps * inputs.shares), total: formatCurrency(total), 'last-dps': formatPerShare(last),
        'total-change': formatPercent((project ? last / inputs.dps : inputs.last / inputs.first) - 1),
        doubling: doubling === null ? 'Never at this rate' : yearsText(Math.round(doubling * 10) / 10),
      },
      labels: { 'last-dps': project ? `Dividend per share in year ${inputs.years}` : 'Newer dividend per share', total: `All dividends over ${yearsText(inputs.years)}` },
      rowVisibility: { 'year-one': project, total: project },
      fieldVisibility: { ...Object.fromEntries(PROJECT.map((field) => [field, project])), ...Object.fromEntries(RATE.map((field) => [field, !project])) },
      chart: {
        title: project ? 'Dividend income each year' : 'The same growth spread evenly over the years',
        description: project ? `Income goes from ${formatCurrency(inputs.dps * inputs.shares)} in year 1 to ${formatCurrency(last * inputs.shares)} in year ${inputs.years}.` : `A steady ${formatPercent(rate)} a year takes ${formatPerShare(inputs.first)} to ${formatPerShare(inputs.last)}. Real dividends move unevenly.`,
        years: perShare.map((_, index) => (project ? index + 1 : index)),
        series: [{ key: 'income', label: project ? 'Dividend income' : 'Dividend per share', values: perShare.map((value) => value * (project ? inputs.shares : 1)), lineStyle: 'solid', color: 'primary' }],
      },
      copyText: copyLines('Dividend Growth Calculator', '/dividend-growth-calculator/', project
        ? [`${formatPerShare(inputs.dps)} a share, growing ${formatNumber(inputs.growth)}% a year, ${formatNumber(inputs.shares, 4)} shares`, `Year ${inputs.years}: ${formatCurrency(last * inputs.shares)}`, `Total over ${yearsText(inputs.years)}: ${formatCurrency(total)}`]
        : [`${formatPerShare(inputs.first)} to ${formatPerShare(inputs.last)} a share in ${yearsText(inputs.span)}`, `Growth: ${formatPercent(rate)} a year`]),
    };
  },
};
