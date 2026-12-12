import { formatCurrency, formatNumber } from '../format';
import { SAFE_WITHDRAWAL_DATA_LAST_UPDATED, type SafeWithdrawalInputs, type SafeWithdrawalResult } from './safe-withdrawal';
import type { CalculatorViewModel } from './view-model';

export function createSafeWithdrawalViewModel(
  inputs: SafeWithdrawalInputs,
  result: SafeWithdrawalResult,
): CalculatorViewModel {
  const verdict = result.lastsFullHorizon
    ? `Corpus lasts ${inputs.years} years ✓`
    : `Projected depletion in Year ${result.depletionYear}`;
  const verdictDetail = result.lastsFullHorizon
    ? `Under these constant assumptions, Year ${inputs.years} ends with ${formatCurrency(result.finalBalance)} after the scheduled ${formatCurrency(result.finalWithdrawal)} withdrawal.`
    : `The schedule exhausts the illustrated balance in Year ${result.depletionYear}; later rows show a $0 balance and the unpaid nominal schedule for reference.`;
  const chartYears = [0, ...result.yearly.map((row) => row.year)];
  return {
    values: {
      'primary-label': 'Initial retirement income · Year 1',
      'primary-value': formatCurrency(result.yearlyIncome),
      'primary-note': `${formatCurrency(inputs.corpus)} corpus × ${formatNumber(inputs.withdrawalRatePercent, 2)}% · withdrawals adjust ${formatNumber(inputs.inflationPercent, 2)}% yearly for inflation`,
      'monthly-income': `${formatCurrency(result.monthlyIncome)} / mo`,
      'final-balance': formatCurrency(result.finalBalance),
      'final-withdrawal': formatCurrency(result.finalWithdrawal),
      'initial-corpus': formatCurrency(inputs.corpus),
      'withdrawal-rate': `${formatNumber(inputs.withdrawalRatePercent, 2)}% initial`,
      'annual-return': `${formatNumber(inputs.annualReturnPercent, 2)}% annual`,
      inflation: `${formatNumber(inputs.inflationPercent, 2)}% annual`,
      'year-2-withdrawal': formatCurrency(result.yearly[1]?.withdrawal ?? result.yearlyIncome * (1 + inputs.inflationPercent / 100)),
      verdict,
      'verdict-detail': verdictDetail,
      'horizon-badge': `${inputs.years}-year schedule`,
    },
    labels: {
      'final-balance': `Year ${inputs.years} balance`,
      'final-withdrawal': `Year ${inputs.years} withdrawal`,
    },
    chart: {
      title: `${inputs.years}-year withdrawal and corpus schedule`,
      description: `${verdict}. Year 1 withdraws ${formatCurrency(result.yearlyIncome)}; withdrawals rise with ${formatNumber(inputs.inflationPercent, 2)}% inflation while the remaining corpus earns ${formatNumber(inputs.annualReturnPercent, 2)}% before each withdrawal. Final illustrated balance: ${formatCurrency(result.finalBalance)}.`,
      years: chartYears,
      tableStartIndex: 1,
      format: 'currency',
      series: [
        { key: 'balance', label: 'Year-end corpus', values: [result.initialCorpus, ...result.yearly.map((row) => row.endingBalance)], lineStyle: 'solid', color: 'primary' },
        { key: 'withdrawal', label: 'Scheduled withdrawal', values: [0, ...result.yearly.map((row) => row.withdrawal)], lineStyle: 'dashed', color: 'secondary' },
      ],
    },
    copyText: [
      'YieldToolkit — Safe Withdrawal Rate Calculator',
      '',
      `Inputs: ${formatCurrency(inputs.corpus)} corpus · ${formatNumber(inputs.withdrawalRatePercent, 2)}% initial withdrawal · ${inputs.years} years · ${formatNumber(inputs.inflationPercent, 2)}% inflation · ${formatNumber(inputs.annualReturnPercent, 2)}% annual return`,
      `Initial income: ${formatCurrency(result.yearlyIncome)}/year · ${formatCurrency(result.monthlyIncome)}/month`,
      `Year 2 nominal withdrawal: ${formatCurrency(result.yearly[1]?.withdrawal ?? result.yearlyIncome * (1 + inputs.inflationPercent / 100))}`,
      `Year ${inputs.years} scheduled withdrawal: ${formatCurrency(result.finalWithdrawal)}`,
      `Year ${inputs.years} ending balance: ${formatCurrency(result.finalBalance)}`,
      `Longevity verdict: ${verdict}`,
      '',
      `Static planning assumptions; data last updated ${SAFE_WITHDRAWAL_DATA_LAST_UPDATED}. Returns are smoothed annual illustrations, not a market sequence forecast.`,
      'Educational only — not investment advice. Not financial advice; consult a professional.',
      'https://yieldtoolkit.com/safe-withdrawal-rate-calculator/',
    ].join('\n'),
  };
}
