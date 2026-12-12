import { formatCurrency, formatNumber, formatPercent } from '../format';
import {
  PORTFOLIO_YIELD_DATA_LAST_UPDATED,
  type PortfolioYieldInputs,
  type PortfolioYieldResult,
} from './portfolio-yield';
import type { CalculatorViewModel } from './view-model';

function benchmarkSentence(result: PortfolioYieldResult): string {
  const yieldText = formatPercent(result.currentYieldPercent / 100);
  if (result.benchmarkPosition === 'below') {
    return `This portfolio yields ${yieldText} — below the 3–4% common benchmark range.`;
  }
  if (result.benchmarkPosition === 'above') {
    return `This portfolio yields ${yieldText} — above the 3–4% common benchmark range.`;
  }
  if (Math.abs(result.currentYieldPercent - 4) < 1e-9) {
    return `This portfolio yields ${yieldText} — at the top of the 3–4% common benchmark range.`;
  }
  return `This portfolio yields ${yieldText} — within the 3–4% common benchmark range.`;
}

/** Pure display model for current yield, yield on cost, and optional holding-period context. */
export function createPortfolioYieldViewModel(
  inputs: PortfolioYieldInputs,
  result: PortfolioYieldResult,
): CalculatorViewModel {
  const hasCost = result.yieldOnCostPercent !== null && inputs.costBasis !== null;
  const hasPeriod = result.holdingPeriod !== null;
  const period = result.holdingPeriod;

  return {
    values: {
      'primary-label': 'Current portfolio dividend yield',
      'primary-value': formatPercent(result.currentYieldPercent / 100),
      'primary-note': `${formatCurrency(result.annualIncome)} annual dividends ÷ ${formatCurrency(inputs.portfolioValue)} current portfolio value`,
      'annual-income': formatCurrency(result.annualIncome),
      'monthly-income': formatCurrency(result.monthlyIncome),
      'quarterly-income': formatCurrency(result.quarterlyIncome),
      'annual-dividends': formatCurrency(result.annualIncome),
      'portfolio-value': formatCurrency(inputs.portfolioValue),
      'cost-basis': hasCost ? formatCurrency(inputs.costBasis!) : 'Not provided',
      'yield-on-cost': hasCost ? formatPercent(result.yieldOnCostPercent! / 100) : 'Add cost basis',
      'holding-months': period ? `${formatNumber(period.months, 0)} months` : 'Not provided',
      'holding-monthly': period ? `${formatCurrency(period.monthlyAverage)} / month` : 'Not provided',
      'holding-annualized-yield': period ? formatPercent(period.annualizedYieldPercent / 100) : 'Not provided',
      verdict: benchmarkSentence(result),
    },
    rowVisibility: {
      'cost-basis': hasCost,
      'yield-on-cost': hasCost,
      'holding-months': hasPeriod,
      'holding-monthly': hasPeriod,
      'holding-annualized-yield': hasPeriod,
    },
    copyText: [
      'YieldToolkit — Portfolio Dividend Yield Calculator',
      '',
      `Portfolio: ${formatCurrency(inputs.portfolioValue)} current value · ${formatCurrency(result.annualIncome)} annual dividends`,
      `Current yield: ${formatPercent(result.currentYieldPercent / 100)}`,
      `Income: ${formatCurrency(result.monthlyIncome)}/month average · ${formatCurrency(result.quarterlyIncome)}/quarter average · ${formatCurrency(result.annualIncome)}/year`,
      hasCost
        ? `Yield on cost: ${formatPercent(result.yieldOnCostPercent! / 100)} on ${formatCurrency(inputs.costBasis!)} cost basis`
        : 'Yield on cost: cost basis not provided',
      period
        ? `Optional ${period.months}-month payout period: ${formatCurrency(period.monthlyAverage)}/month · ${formatPercent(period.annualizedYieldPercent / 100)} annualized pace`
        : '',
      benchmarkSentence(result),
      'The 3–4% range is an educational reference, not a target or a measure of dividend safety.',
      '',
      `Static assumptions; data last updated ${PORTFOLIO_YIELD_DATA_LAST_UPDATED}.`,
      'Educational only — not investment advice.',
      'https://yieldtoolkit.com/portfolio-dividend-yield-calculator/',
    ].filter((line, index, lines) => line !== '' || lines[index - 1] !== '').join('\n'),
  };
}
