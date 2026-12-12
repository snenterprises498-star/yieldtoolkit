import { formatCurrency, formatNumber, formatPercent } from '../format';
import { COMPOUND_INTEREST_DATA_LAST_UPDATED, type CompoundInterestInputs, type CompoundInterestResult } from './compound-interest';
import type { CalculatorViewModel } from './view-model';

const FREQUENCY_LABELS = { monthly: 'Monthly', quarterly: 'Quarterly', annual: 'Annual' } as const;

export function createCompoundInterestViewModel(
  inputs: CompoundInterestInputs,
  result: CompoundInterestResult,
): CalculatorViewModel {
  const frequency = FREQUENCY_LABELS[inputs.frequency];
  const recurringContributions = inputs.monthlyContribution * 12 * inputs.years;
  const interestShare = result.futureValue > 0 ? result.interest / result.futureValue * 100 : 0;
  return {
    values: {
      'primary-label': `Future value after ${inputs.years} ${inputs.years === 1 ? 'year' : 'years'}`,
      'primary-value': formatCurrency(result.futureValue),
      'primary-note': `${frequency} compounding at ${formatNumber(inputs.annualRatePercent, 2)}% · contributions at each period end`,
      'total-contributions': formatCurrency(result.totalContributions),
      'total-interest': formatCurrency(result.interest),
      'interest-share': formatPercent(interestShare / 100),
      'frequency-badge': `${frequency} · end of period`,
      principal: formatCurrency(inputs.principal),
      'recurring-contributions': formatCurrency(recurringContributions),
      'period-contribution': formatCurrency(result.periodContribution),
      'compounding-periods': formatNumber(result.periodsPerYear * inputs.years, 0),
      'annual-rate': `${formatNumber(inputs.annualRatePercent, 2)}% nominal`,
    },
    chart: {
      title: `${inputs.years}-year growth: contributions vs. interest`,
      description: `Starting with ${formatCurrency(inputs.principal)} and adding ${formatCurrency(inputs.monthlyContribution)} per month, total contributions reach ${formatCurrency(result.totalContributions)} and cumulative interest reaches ${formatCurrency(result.interest)}. Together they equal ${formatCurrency(result.futureValue)}.`,
      years: result.yearly.map((point) => point.year),
      format: 'currency',
      series: [
        { key: 'contributions', label: 'Principal + contributions', values: result.yearly.map((point) => point.totalContributions), lineStyle: 'solid', color: 'primary' },
        { key: 'interest', label: 'Interest earned', values: result.yearly.map((point) => point.interest), lineStyle: 'dashed', color: 'secondary' },
      ],
    },
    copyText: [
      'YieldToolkit — Compound Interest Calculator',
      '',
      `Inputs: ${formatCurrency(inputs.principal)} principal · ${formatNumber(inputs.annualRatePercent, 2)}% annual rate · ${frequency.toLowerCase()} compounding · ${inputs.years} years`,
      `Monthly contribution: ${formatCurrency(inputs.monthlyContribution)} (${formatCurrency(result.periodContribution)} at each compounding period end)`,
      `Future value: ${formatCurrency(result.futureValue)}`,
      `Total contributions (principal + deposits): ${formatCurrency(result.totalContributions)}`,
      `Total interest: ${formatCurrency(result.interest)} (${formatPercent(interestShare / 100)} of ending value)`,
      '',
      `Static illustrative assumptions; data last updated ${COMPOUND_INTEREST_DATA_LAST_UPDATED}.`,
      'Educational only — not investment advice.',
      'https://yieldtoolkit.com/compound-interest-calculator/',
    ].join('\n'),
  };
}
