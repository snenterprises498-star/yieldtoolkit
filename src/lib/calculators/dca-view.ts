import { formatCurrency, formatNumber, formatPercent } from '../format';
import { DCA_DATA_LAST_UPDATED, type DcaInputs, type DcaResult } from './dca';
import type { CalculatorViewModel } from './view-model';

const FREQUENCY = {
  weekly: { label: 'Weekly', adjective: 'Weekly' },
  biweekly: { label: 'Biweekly', adjective: 'Biweekly' },
  monthly: { label: 'Monthly', adjective: 'Monthly' },
} as const;

export function createDcaViewModel(inputs: DcaInputs, result: DcaResult): CalculatorViewModel {
  const frequency = FREQUENCY[inputs.frequency];
  const recurringInvested = result.totalInvested - inputs.startingAmount;
  const gainOnInvested = result.totalInvested > 0 ? result.gains / result.totalInvested : 0;
  const contributionCount = result.contributionsPerYear * inputs.years;
  return {
    values: {
      'primary-label': `Projected value after ${inputs.years} ${inputs.years === 1 ? 'year' : 'years'}`,
      'primary-value': formatCurrency(result.futureValue),
      'primary-note': `${formatCurrency(inputs.periodicAmount)} ${inputs.frequency === 'biweekly' ? 'every two weeks' : inputs.frequency} · ${formatNumber(inputs.annualReturnPercent, 2)}% expected annual return`,
      'total-invested': formatCurrency(result.totalInvested),
      gains: formatCurrency(result.gains),
      'gain-on-invested': formatPercent(gainOnInvested),
      'frequency-badge': `${frequency.label} · end of period`,
      'starting-amount': formatCurrency(inputs.startingAmount),
      'periodic-contributions': formatCurrency(recurringInvested),
      'periodic-amount': formatCurrency(inputs.periodicAmount),
      'contribution-count': formatNumber(contributionCount, 0),
      'annual-return': `${formatNumber(inputs.annualReturnPercent, 2)}% annual`,
    },
    labels: {
      'periodic-amount': `${frequency.adjective} investment`,
    },
    chart: {
      title: `${inputs.years}-year DCA: invested capital vs. value`,
      description: `${contributionCount} ${frequency.label.toLowerCase()} investments plus ${formatCurrency(inputs.startingAmount)} starting capital total ${formatCurrency(result.totalInvested)} invested. At a ${formatNumber(inputs.annualReturnPercent, 2)}% annual return, projected value is ${formatCurrency(result.futureValue)} with ${formatCurrency(result.gains)} in gains.`,
      years: result.yearly.map((point) => point.year),
      format: 'currency',
      series: [
        { key: 'value', label: 'Portfolio value', values: result.yearly.map((point) => point.futureValue), lineStyle: 'solid', color: 'primary' },
        { key: 'invested', label: 'Total invested', values: result.yearly.map((point) => point.totalInvested), lineStyle: 'dashed', color: 'secondary' },
      ],
    },
    copyText: [
      'YieldToolkit — Dollar Cost Averaging Calculator',
      '',
      `Plan: ${formatCurrency(inputs.periodicAmount)} ${inputs.frequency === 'biweekly' ? 'every two weeks' : inputs.frequency} · ${formatCurrency(inputs.startingAmount)} starting amount · ${inputs.years} years · ${formatNumber(inputs.annualReturnPercent, 2)}% annual return`,
      `Total invested: ${formatCurrency(result.totalInvested)} (${contributionCount} scheduled contributions plus starting amount)`,
      `Projected future value: ${formatCurrency(result.futureValue)}`,
      `Projected gains: ${formatCurrency(result.gains)} (${formatPercent(gainOnInvested)} on invested capital)`,
      '',
      `Static illustrative assumptions; data last updated ${DCA_DATA_LAST_UPDATED}. Contributions occur at each period end.`,
      'Educational only — not investment advice.',
      'https://yieldtoolkit.com/dca-calculator/',
    ].join('\n'),
  };
}
