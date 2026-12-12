import { formatCurrency, formatNumber, formatPercent, formatShares } from '../format';
import { DRIP_DATA_LAST_UPDATED, type DripInputs, type DripProjection } from './drip';
import type { CalculatorViewModel } from './view-model';

/** Pure display model for the generic DRIP calculator, including total-value chart curves. */
export function createDripViewModel(inputs: DripInputs, result: DripProjection): CalculatorViewModel {
  const horizon = `Year ${inputs.years}`;
  const useInvestment = inputs.startMode === 'investment';
  const { drip, nonDrip, currentIncome } = result;
  const startDescription = useInvestment
    ? `${formatCurrency(inputs.initialInvestment)} initial investment`
    : `${formatShares(inputs.initialShares)} starting shares`;

  return {
    values: {
      'primary-label': `Projected DRIP portfolio value · ${horizon}`,
      'primary-value': formatCurrency(drip.endingPortfolioValue),
      'primary-note': `${formatShares(drip.endingShares)} shares at ${formatCurrency(drip.endingPrice)} per share · ${formatCurrency(result.initialInvestment)} starting principal`,
      'annual-income': formatCurrency(currentIncome.annual),
      'quarterly-income': formatCurrency(currentIncome.quarterly),
      'monthly-income': formatCurrency(currentIncome.monthly),
      'yield-badge': `${formatPercent(result.startingYieldPercent / 100)} starting yield`,
      'drip-value': formatCurrency(drip.endingPortfolioValue),
      'non-drip-total': formatCurrency(nonDrip.totalValueIncludingCash),
      'extra-drip-value': formatCurrency(result.extraValueFromDrip),
      'drip-dividends': formatCurrency(drip.totalDividends),
      'non-drip-dividends': formatCurrency(nonDrip.totalDividends),
      'non-drip-stock': formatCurrency(nonDrip.endingPortfolioValue),
      'ending-shares': formatShares(drip.endingShares),
      'ending-price': formatCurrency(drip.endingPrice),
      'final-annual-income': formatCurrency(drip.finalIncome.annual),
    },
    labels: {
      'drip-value': `DRIP portfolio · ${horizon}`,
      'non-drip-total': `No DRIP · shares + cash · ${horizon}`,
      'non-drip-stock': `No-DRIP share value · ${horizon}`,
      'final-annual-income': `DRIP income · ${horizon}`,
    },
    fieldVisibility: {
      initialShares: !useInvestment,
      initialInvestment: useInvestment,
    },
    chart: {
      title: `${inputs.years}-year total value: DRIP vs. cash`,
      description: `Starting from ${formatCurrency(result.initialInvestment)}, quarterly DRIP grows to ${formatCurrency(drip.endingPortfolioValue)} by ${horizon}. Taking dividends as cash produces ${formatCurrency(nonDrip.endingPortfolioValue)} in shares plus ${formatCurrency(nonDrip.endingCashBalance)} cash, totaling ${formatCurrency(nonDrip.totalValueIncludingCash)}.`,
      years: result.yearly.map((point) => point.year),
      format: 'currency',
      series: [
        {
          key: 'drip',
          label: 'DRIP portfolio',
          values: result.yearly.map((point) => point.dripValue),
          lineStyle: 'solid',
          color: 'primary',
        },
        {
          key: 'non-drip',
          label: 'No DRIP · shares + cash',
          values: result.yearly.map((point) => point.nonDripValue + point.nonDripCash),
          lineStyle: 'dashed',
          color: 'secondary',
        },
      ],
    },
    copyText: [
      'YieldToolkit — DRIP Calculator',
      '',
      `Starting point: ${startDescription} · ${formatCurrency(inputs.pricePerShare)}/share · ${formatCurrency(result.initialInvestment)} initial principal`,
      `Assumptions: ${formatCurrency(inputs.annualDps)} annual DPS · ${formatNumber(inputs.annualPriceGrowthPercent)}% annual price growth · ${inputs.years} years`,
      `Starting income: ${formatCurrency(currentIncome.annual)}/year · ${formatCurrency(currentIncome.quarterly)}/quarter · ${formatCurrency(currentIncome.monthly)}/month average`,
      `${horizon} with DRIP: ${formatCurrency(drip.endingPortfolioValue)} · ${formatShares(drip.endingShares)} shares · ${formatCurrency(drip.totalDividends)} dividends reinvested`,
      `${horizon} without DRIP: ${formatCurrency(nonDrip.endingPortfolioValue)} share value + ${formatCurrency(nonDrip.endingCashBalance)} cash = ${formatCurrency(nonDrip.totalValueIncludingCash)}`,
      `Extra value gained by DRIP: ${formatCurrency(result.extraValueFromDrip)}`,
      '',
      `Static illustrative assumptions; data last updated ${DRIP_DATA_LAST_UPDATED}.`,
      'Educational only — not investment advice.',
      'https://yieldtoolkit.com/drip-calculator/',
    ].join('\n'),
  };
}
