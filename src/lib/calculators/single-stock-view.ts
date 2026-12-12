import { formatCurrency, formatNumber, formatPercent, formatShares } from '../format';
import {
  SINGLE_STOCK_DATA_LAST_UPDATED,
  type SingleStockInputs,
  type SingleStockResult,
} from './single-stock';
import type { CalculatorViewModel } from './view-model';

/** Pure display model for single-stock yield, fractional shares, and cash income. */
export function createSingleStockViewModel(
  inputs: SingleStockInputs,
  result: SingleStockResult,
): CalculatorViewModel {
  const yieldText = formatPercent(result.yieldPercent / 100);
  return {
    values: {
      'primary-label': 'Estimated annual dividend income',
      'primary-value': formatCurrency(result.income.annual),
      'primary-note': `${formatShares(result.sharesBought)} shares × ${formatCurrency(inputs.annualDps)} annual DPS · fractional shares allowed`,
      'annual-income': formatCurrency(result.income.annual),
      'quarterly-income': formatCurrency(result.income.quarterly),
      'monthly-income': formatCurrency(result.income.monthly),
      'yield-badge': `${yieldText} dividend yield`,
      'dividend-yield': yieldText,
      'shares-bought': formatShares(result.sharesBought),
      'income-per-1000': `${formatCurrency(result.annualIncomePer1000)} / year`,
      'quarterly-dps': formatCurrency(result.quarterlyDps),
      investment: formatCurrency(inputs.investment),
      verdict: `At ${formatCurrency(inputs.pricePerShare)} per share, a ${formatCurrency(inputs.annualDps)} annual payout is a ${yieldText} yield. Each $1,000 invested represents ${formatCurrency(result.annualIncomePer1000)} in annual dividends at that price and payout.`,
    },
    derivedFields: {
      'quarterly-dps-input': formatNumber(result.quarterlyDps, 4, 2),
    },
    copyText: [
      'YieldToolkit — Single Stock Dividend Calculator',
      '',
      `Assumptions: ${formatCurrency(inputs.pricePerShare)}/share · ${formatCurrency(inputs.annualDps)} annual DPS (${formatCurrency(result.quarterlyDps)}/quarter) · ${formatCurrency(inputs.investment)} investment`,
      `Shares bought: ${formatShares(result.sharesBought)} (fractional shares allowed)`,
      `Dividend yield: ${yieldText}`,
      `Income: ${formatCurrency(result.income.annual)}/year · ${formatCurrency(result.income.quarterly)}/quarter · ${formatCurrency(result.income.monthly)}/month average`,
      `Annual income per $1,000 invested: ${formatCurrency(result.annualIncomePer1000)}`,
      '',
      `Static illustrative defaults; data last updated ${SINGLE_STOCK_DATA_LAST_UPDATED}.`,
      'Educational only — not investment advice.',
      'https://yieldtoolkit.com/single-stock-dividend-calculator/',
    ].join('\n'),
  };
}
