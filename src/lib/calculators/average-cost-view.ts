import { formatCurrency, formatNumber, formatPercent, formatShares } from '../format';
import { AVERAGE_COST_DATA_LAST_UPDATED, type AverageCostInputs, type AverageCostResult } from './average-cost';
import type { CalculatorViewModel } from './view-model';

export function createAverageCostViewModel(inputs: AverageCostInputs, result: AverageCostResult): CalculatorViewModel {
  const hasCurrentPrice = inputs.currentPrice !== null && result.unrealizedGain !== null;
  const isLoss = (result.unrealizedGain ?? 0) < 0;
  const verdict = hasCurrentPrice
    ? `At ${formatCurrency(inputs.currentPrice!)}, your ${formatShares(result.totalShares)} shares are worth ${formatCurrency(result.currentValue!)}—an unrealized ${isLoss ? 'loss' : 'gain'} of ${formatCurrency(Math.abs(result.unrealizedGain!))} (${formatPercent(Math.abs(result.gainPercent ?? 0) / 100)}).`
    : `Add an optional current price to compare market value with your ${formatCurrency(result.totalCost)} cost basis. Market movement does not change historical average cost.`;
  const lotLines = inputs.lots.map((lot, index) => `Lot ${index + 1}: ${formatShares(lot.shares)} shares @ ${formatCurrency(lot.pricePerShare)} = ${formatCurrency(lot.shares * lot.pricePerShare)}`);
  return {
    values: {
      'primary-label': 'Weighted average cost per share',
      'primary-value': formatCurrency(result.averageCostPerShare, 4),
      'primary-note': `${formatShares(result.totalShares)} total shares · ${formatCurrency(result.totalCost)} total cost · rounded quote comparison ${formatCurrency(result.averageCostPerShare, 2)}`,
      'total-shares': formatShares(result.totalShares),
      'total-cost': formatCurrency(result.totalCost),
      'average-rounded': formatCurrency(result.averageCostPerShare, 2),
      'lot-count': `${formatNumber(inputs.lots.length, 0)} purchase ${inputs.lots.length === 1 ? 'row' : 'rows'}`,
      'average-exact': formatCurrency(result.averageCostPerShare, 4),
      'current-price': hasCurrentPrice ? `${formatCurrency(inputs.currentPrice!)} / share` : 'Not provided',
      'current-value': hasCurrentPrice ? formatCurrency(result.currentValue!) : 'Not provided',
      'unrealized-gain': hasCurrentPrice ? formatCurrency(result.unrealizedGain!) : 'Not provided',
      'gain-percent': hasCurrentPrice ? formatPercent(result.gainPercent! / 100) : 'Not provided',
      verdict,
      'precision-badge': '4-decimal basis · 2-decimal display',
    },
    labels: {
      'unrealized-gain': isLoss ? 'Unrealized loss' : 'Unrealized gain',
      'gain-percent': isLoss ? 'Unrealized loss %' : 'Unrealized gain %',
    },
    rowVisibility: {
      'current-price': hasCurrentPrice,
      'current-value': hasCurrentPrice,
      'unrealized-gain': hasCurrentPrice,
      'gain-percent': hasCurrentPrice,
    },
    copyText: [
      'YieldToolkit — Average Cost Calculator',
      '',
      ...lotLines,
      `Total shares: ${formatShares(result.totalShares)}`,
      `Total cost basis: ${formatCurrency(result.totalCost)}`,
      `Average cost per share: ${formatCurrency(result.averageCostPerShare, 4)} (rounded: ${formatCurrency(result.averageCostPerShare, 2)})`,
      hasCurrentPrice
        ? `At ${formatCurrency(inputs.currentPrice!)} current price: ${formatCurrency(result.currentValue!)} value · ${formatCurrency(result.unrealizedGain!)} unrealized gain/loss · ${formatPercent(result.gainPercent! / 100)}`
        : 'Current price: not provided',
      '',
      `Static lot entries; data last updated ${AVERAGE_COST_DATA_LAST_UPDATED}. Fees, taxes, wash sales, and corporate actions are excluded.`,
      'Educational only — not investment advice.',
      'https://yieldtoolkit.com/average-cost-calculator/',
      verdict,
    ].join('\n'),
  };
}
