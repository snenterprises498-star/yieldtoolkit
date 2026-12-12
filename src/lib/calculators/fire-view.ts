import { formatCompactCurrency, formatCurrency, formatNumber, formatPercent } from '../format';
import { FIRE_DATA_LAST_UPDATED, type FireInputs, type FireResult } from './fire';
import type { CalculatorViewModel } from './view-model';

export function formatFireDuration(months: number | null, compact = false): string {
  if (months === 0) return '0 months — FIRE achieved';
  if (months === null) return compact ? '> 100 years' : 'Not reached within 100 years';
  const years = Math.floor(months / 12);
  const remainder = months % 12;
  if (compact) return years > 0 ? `${years}y ${remainder ? `${remainder}m` : ''}`.trim() : `${remainder}m`;
  const yearText = years > 0 ? `${years} ${years === 1 ? 'year' : 'years'}` : '';
  const monthText = remainder > 0 ? `${remainder} ${remainder === 1 ? 'month' : 'months'}` : '';
  return [yearText, monthText].filter(Boolean).join(', ') || '0 months';
}

function milestoneMonth(month: number | null): string {
  if (month === 0) return 'achieved';
  if (month === null) return 'beyond 100y';
  return `Mo ${month}`;
}

export function createFireViewModel(inputs: FireInputs, result: FireResult): CalculatorViewModel {
  const duration = formatFireDuration(result.monthsToFire);
  const investmentGrowth = result.projectedBalance - result.totalSavedAtFire;
  const milestoneLine = result.alreadyAchieved
    ? '0 months — FIRE achieved. Every milestone is already funded.'
    : result.milestones.map((milestone) => `${milestone.percent}% ${milestoneMonth(milestone.month)}`).join(' · ');
  const targetLabel = `FIRE target · ${formatCompactCurrency(result.fireNumber)}`;
  const crossingLabel = result.monthsToFire === null ? 'Balance after 100 years' : result.alreadyAchieved ? 'Current funded balance' : `Balance at Month ${result.monthsToFire}`;
  return {
    values: {
      'primary-label': `Your FIRE number · ${formatNumber(inputs.withdrawalRatePercent, 2)}% withdrawal rate`,
      'primary-value': formatCurrency(result.fireNumber),
      'primary-note': result.alreadyAchieved ? '0 months — FIRE achieved' : `${formatCurrency(inputs.annualExpenses)} annual expenses ÷ ${formatNumber(inputs.withdrawalRatePercent, 2)}% · ${duration} to FIRE`,
      progress: formatPercent(result.progressPercent / 100),
      'time-short': formatFireDuration(result.monthsToFire, true),
      'current-savings-compact': formatCompactCurrency(inputs.currentSavings),
      'time-to-fire': duration,
      'projected-balance': formatCurrency(result.projectedBalance),
      'total-saved': formatCurrency(result.totalSavedAtFire),
      'investment-growth': formatCurrency(investmentGrowth),
      'annual-expenses': formatCurrency(inputs.annualExpenses),
      'monthly-savings': formatCurrency(inputs.monthlySavings),
      'return-badge': `${formatNumber(inputs.annualReturnPercent, 2)}% return · monthly simulation`,
      'milestone-line': milestoneLine,
    },
    labels: {
      'projected-balance': crossingLabel,
    },
    chart: {
      title: 'Savings trajectory vs. your FIRE target',
      description: result.alreadyAchieved
        ? `Current savings of ${formatCurrency(inputs.currentSavings)} already meet the ${formatCurrency(result.fireNumber)} FIRE target. 0 months — FIRE achieved.`
        : `Monthly compounding and ${formatCurrency(inputs.monthlySavings)} end-of-month savings reach the ${formatCurrency(result.fireNumber)} dashed FIRE line in ${duration}.`,
      years: result.chartPoints.map((point) => point.year),
      format: 'currency',
      series: [
        { key: 'savings', label: 'Projected savings', values: result.chartPoints.map((point) => point.balance), lineStyle: 'solid', color: 'primary' },
        { key: 'fire-target', label: targetLabel, values: result.chartPoints.map(() => result.fireNumber), lineStyle: 'dashed', color: 'secondary' },
      ],
    },
    copyText: [
      'YieldToolkit — FIRE Calculator',
      '',
      `Annual expenses: ${formatCurrency(inputs.annualExpenses)} · withdrawal rate: ${formatNumber(inputs.withdrawalRatePercent, 2)}%`,
      `FIRE number: ${formatCurrency(result.fireNumber)}`,
      `Current savings: ${formatCurrency(inputs.currentSavings)} (${formatPercent(result.progressPercent / 100)} funded)`,
      `Savings plan: ${formatCurrency(inputs.monthlySavings)}/month · ${formatNumber(inputs.annualReturnPercent, 2)}% annual return compounded monthly`,
      `Time to FIRE: ${duration}`,
      `${crossingLabel}: ${formatCurrency(result.projectedBalance)}`,
      `Milestones: ${milestoneLine}`,
      '',
      `Static planning assumptions; data last updated ${FIRE_DATA_LAST_UPDATED}. Taxes, fees, and changing expenses are excluded.`,
      'Educational only — not investment advice. Not financial advice; consult a professional.',
      'https://yieldtoolkit.com/fire-calculator/',
    ].join('\n'),
  };
}
