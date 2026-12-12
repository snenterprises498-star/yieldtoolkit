import type { GrowthChartInput } from '../chart';
import { formatCurrency, formatNumber, formatPercent, formatShares } from '../format';
import {
  SCHD_DATA_LAST_UPDATED,
  type SchdInputs,
  type SchdProjection,
} from './schd';

export const SCHD_RESULT_KEYS = [
  'primary-label',
  'primary-value',
  'primary-note',
  'annual-income',
  'quarterly-income',
  'monthly-income',
  'starting-yield',
  'mode-badge',
  'drip-value',
  'non-drip-value',
  'drip-dividends',
  'non-drip-dividends',
  'non-drip-total',
  'drip-final-income',
  'non-drip-final-income',
  'ending-shares',
  'ending-price',
  'future-dps',
] as const;

export type SchdResultKey = (typeof SCHD_RESULT_KEYS)[number];
export type SchdLabelKey = 'drip-value' | 'non-drip-value' | 'drip-final-income' | 'non-drip-final-income';

export interface SchdViewModel {
  values: Record<SchdResultKey, string>;
  labels: Record<SchdLabelKey, string>;
  chart: GrowthChartInput;
  copyText: string;
}

/** Converts an unrounded engine result into all SSR/client display strings and chart data. */
export function createSchdViewModel(inputs: SchdInputs, result: SchdProjection): SchdViewModel {
  const { drip, nonDrip, currentIncome } = result;
  const selected = inputs.drip ? drip : nonDrip;
  const horizon = `Year ${inputs.years}`;
  const modeBadge = inputs.drip ? 'DRIP on · quarterly reinvestment' : 'DRIP off · cash payouts';
  const primaryNote = inputs.drip
    ? `${formatShares(drip.endingShares)} shares at ${formatCurrency(drip.endingPrice)} per share · ${formatCurrency(drip.totalDividends)} reinvested`
    : `${formatCurrency(nonDrip.endingCashBalance)} cash dividends received separately · ${formatCurrency(nonDrip.totalValueIncludingCash)} including cash`;

  const chart: GrowthChartInput = {
    title: `${inputs.years}-year value: DRIP vs. no DRIP`,
    description: `With DRIP, the illustrative share portfolio grows from ${formatCurrency(result.yearly[0]?.dripValue ?? 0)} to ${formatCurrency(drip.endingPortfolioValue)}. Without DRIP, share value grows to ${formatCurrency(nonDrip.endingPortfolioValue)}, with ${formatCurrency(nonDrip.endingCashBalance)} of cash dividends paid separately.`,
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
        label: 'No DRIP · shares only',
        values: result.yearly.map((point) => point.nonDripValue),
        lineStyle: 'dashed',
        color: 'secondary',
      },
    ],
  };

  const copyText = [
    'YieldToolkit — SCHD Dividend Calculator',
    '',
    `Assumptions: ${formatShares(inputs.shares)} shares · ${formatCurrency(inputs.pricePerShare)}/share · ${formatCurrency(inputs.annualDps)} annual DPS · ${formatNumber(inputs.annualPriceGrowthPercent)}% annual price growth · ${formatNumber(inputs.annualDividendGrowthPercent)}% annual dividend growth · ${inputs.years} years · ${inputs.drip ? 'DRIP on' : 'DRIP off'}`,
    `Current cash income (no DRIP): ${formatCurrency(currentIncome.annual)}/year · ${formatCurrency(currentIncome.quarterly)}/quarter · ${formatCurrency(currentIncome.monthly)}/month average`,
    `${horizon} DRIP: ${formatCurrency(drip.endingPortfolioValue)} portfolio · ${formatShares(drip.endingShares)} shares · ${formatCurrency(drip.totalDividends)} dividends reinvested · ${formatCurrency(drip.finalIncome.annual)}/year income run-rate`,
    `${horizon} no DRIP: ${formatCurrency(nonDrip.endingPortfolioValue)} share value · ${formatCurrency(nonDrip.endingCashBalance)} cash dividends · ${formatCurrency(nonDrip.totalValueIncludingCash)} total including cash · ${formatCurrency(nonDrip.finalIncome.annual)}/year income`,
    '',
    `Data last updated ${SCHD_DATA_LAST_UPDATED} (static reference defaults, not a live quote).`,
    'Educational only — not investment advice.',
    'https://yieldtoolkit.com/schd-dividend-calculator/',
  ].join('\n');

  return {
    values: {
      'primary-label': inputs.drip
        ? `Projected DRIP portfolio value · ${horizon}`
        : `Projected share value · ${horizon} · cash paid separately`,
      'primary-value': formatCurrency(selected.endingPortfolioValue),
      'primary-note': primaryNote,
      'annual-income': formatCurrency(currentIncome.annual),
      'quarterly-income': formatCurrency(currentIncome.quarterly),
      'monthly-income': formatCurrency(currentIncome.monthly),
      'starting-yield': `${formatPercent(inputs.annualDps / inputs.pricePerShare)} starting yield`,
      'mode-badge': modeBadge,
      'drip-value': formatCurrency(drip.endingPortfolioValue),
      'non-drip-value': formatCurrency(nonDrip.endingPortfolioValue),
      'drip-dividends': formatCurrency(drip.totalDividends),
      'non-drip-dividends': formatCurrency(nonDrip.totalDividends),
      'non-drip-total': formatCurrency(nonDrip.totalValueIncludingCash),
      'drip-final-income': formatCurrency(drip.finalIncome.annual),
      'non-drip-final-income': formatCurrency(nonDrip.finalIncome.annual),
      'ending-shares': formatShares(drip.endingShares),
      'ending-price': formatCurrency(result.endingPrice),
      'future-dps': formatCurrency(result.futureDps),
    },
    labels: {
      'drip-value': `DRIP portfolio · ${horizon}`,
      'non-drip-value': `No-DRIP share value · ${horizon}`,
      'drip-final-income': `DRIP annual income · ${horizon}`,
      'non-drip-final-income': `No-DRIP annual income · ${horizon}`,
    },
    chart,
    copyText,
  };
}
