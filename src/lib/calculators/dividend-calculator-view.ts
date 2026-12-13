import { formatCurrency, formatNumber } from '../format';
import type { CalculatorViewModel } from './view-model';
import type { DividendCalculatorInputs, DividendCalculatorResult } from './dividend-calculator';

export function createDividendCalculatorViewModel(
  inputs: DividendCalculatorInputs,
  result: DividendCalculatorResult,
): CalculatorViewModel {
  return {
    values: {
      'primary-label': `Ending portfolio value · Year ${inputs.years}`,
      'primary-value': formatCurrency(result.endingPortfolioValue),
      'primary-note': inputs.drip
        ? `${formatCurrency(result.totalDividends)} of dividends reinvested · constant share price`
        : `${formatCurrency(result.totalDividends)} of dividends received as cash · principal unchanged`,
      'year-one-income': formatCurrency(result.yearOneIncome),
      'final-year-income': formatCurrency(result.finalYearIncome),
      'total-dividends': formatCurrency(result.totalDividends),
      'ending-value': formatCurrency(result.endingPortfolioValue),
      'yield-on-cost': `${formatNumber(result.yieldOnCostPercent, 4)}%`,
      'drip-mode': inputs.drip ? 'DRIP on · dividends reinvested' : 'DRIP off · dividends paid as cash',
      'years-selected': formatNumber(inputs.years, 0),
    },
    yearlyRows: result.years.map((point) => ({
      year: formatNumber(point.year, 0),
      index: formatNumber(point.dividendShareIndex, 4),
      income: formatCurrency(point.income),
      cumulative: formatCurrency(point.cumulativeDividends),
    })),
    copyText: [
      'YieldToolkit — Dividend Calculator',
      `Assumptions: ${formatCurrency(inputs.investment)} invested · ${formatNumber(inputs.dividendYieldPercent, 2)}% yield · ${formatNumber(inputs.dividendGrowthPercent, 2)}% annual dividend growth · ${inputs.years} years · ${inputs.drip ? 'DRIP on' : 'DRIP off'}`,
      `Year 1 annual income: ${formatCurrency(result.yearOneIncome)}`,
      `Year ${inputs.years} annual income: ${formatCurrency(result.finalYearIncome)}`,
      `Total dividends: ${formatCurrency(result.totalDividends)}`,
      `Ending portfolio value: ${formatCurrency(result.endingPortfolioValue)}`,
      `Final-year yield on cost: ${formatNumber(result.yieldOnCostPercent, 4)}%`,
      'Constant-price illustration; before taxes and fees. Educational only — not investment advice.',
      'https://yieldtoolkit.com/dividend-calculator/',
    ].join('\n'),
  };
}
