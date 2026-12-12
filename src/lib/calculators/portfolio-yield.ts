import { parseSafeNumber } from '../parse';
import {
  hasFieldErrors,
  validateNumericValue,
  type FieldErrors,
  type NumberValidationRules,
} from '../validation';

/** Static illustration and educational 3–4% reference range. Last updated Dec 2026; no market feed. */
export const PORTFOLIO_YIELD_DATA_LAST_UPDATED = 'Dec 2026';
export const COMMON_YIELD_BENCHMARK = { min: 3, max: 4 } as const;

export type PortfolioYieldField = 'annualDividends' | 'portfolioValue' | 'costBasis' | 'monthsHeld';
export type PortfolioYieldFormState = Record<PortfolioYieldField, string>;
export type PortfolioYieldFieldErrors = FieldErrors<PortfolioYieldField>;
export type YieldBenchmarkPosition = 'below' | 'within' | 'above';

export interface PortfolioYieldInputs {
  annualDividends: number;
  portfolioValue: number;
  costBasis: number | null;
  monthsHeld: number | null;
}

export interface PortfolioYieldResult {
  annualIncome: number;
  monthlyIncome: number;
  quarterlyIncome: number;
  currentYieldPercent: number;
  yieldOnCostPercent: number | null;
  benchmarkPosition: YieldBenchmarkPosition;
  /** Optional context when the entered dividends represent a specific holding period. */
  holdingPeriod: {
    months: number;
    monthlyAverage: number;
    annualizedYieldPercent: number;
  } | null;
}

export interface PortfolioYieldParseResult {
  isValid: boolean;
  errors: PortfolioYieldFieldErrors;
  inputs: PortfolioYieldInputs | null;
}

export const PORTFOLIO_YIELD_DEFAULT_INPUTS: Readonly<PortfolioYieldInputs> = {
  annualDividends: 1200,
  portfolioValue: 30000,
  costBasis: 35000,
  monthsHeld: null,
};

export const PORTFOLIO_YIELD_DEFAULT_FORM_STATE: Readonly<PortfolioYieldFormState> = {
  annualDividends: '1200',
  portfolioValue: '30000',
  costBasis: '35000',
  monthsHeld: '',
};

const RULES: Record<PortfolioYieldField, NumberValidationRules> = {
  annualDividends: {
    label: 'your annual dividends',
    min: 0,
    max: 1e12,
    emptyMessage: 'Enter total annual dividends (use 0 for none).',
    minMessage: 'Annual dividends cannot be negative.',
    maxMessage: 'Enter annual dividends of $1 trillion or less.',
  },
  portfolioValue: {
    label: 'your current portfolio value',
    exclusiveMin: 0,
    max: 1e15,
    emptyMessage: 'Enter the current portfolio value.',
    minMessage: 'Portfolio value must be greater than 0.',
    maxMessage: 'Enter a portfolio value of $1 quadrillion or less.',
  },
  costBasis: {
    label: 'your portfolio cost basis',
    exclusiveMin: 0,
    max: 1e15,
    emptyMessage: 'Enter a cost basis, or leave the field blank.',
    minMessage: 'Cost basis must be greater than 0.',
    maxMessage: 'Enter a cost basis of $1 quadrillion or less.',
  },
  monthsHeld: {
    label: 'the months held',
    min: 1,
    max: 600,
    integer: true,
    emptyMessage: 'Enter months held, or leave the field blank.',
    minMessage: 'Enter whole months from 1 to 600, or leave it blank.',
    maxMessage: 'Enter whole months from 1 to 600, or leave it blank.',
    integerMessage: 'Enter whole months from 1 to 600, or leave it blank.',
  },
};

function optionalNumber(raw: string, rules: NumberValidationRules, errors: PortfolioYieldFieldErrors, field: PortfolioYieldField): number | null {
  if (!raw.trim()) return null;
  const value = parseSafeNumber(raw);
  const message = validateNumericValue(value, rules);
  if (message) errors[field] = message;
  return value;
}

export function parsePortfolioYieldForm(state: PortfolioYieldFormState): PortfolioYieldParseResult {
  const errors: PortfolioYieldFieldErrors = {};
  const annualDividends = parseSafeNumber(state.annualDividends);
  const portfolioValue = parseSafeNumber(state.portfolioValue);
  const dividendError = validateNumericValue(annualDividends, RULES.annualDividends);
  const valueError = validateNumericValue(portfolioValue, RULES.portfolioValue);
  if (dividendError) errors.annualDividends = dividendError;
  if (valueError) errors.portfolioValue = valueError;
  const costBasis = optionalNumber(state.costBasis, RULES.costBasis, errors, 'costBasis');
  const monthsHeld = optionalNumber(state.monthsHeld, RULES.monthsHeld, errors, 'monthsHeld');

  if (hasFieldErrors(errors)) return { isValid: false, errors, inputs: null };
  return {
    isValid: true,
    errors,
    inputs: {
      annualDividends: annualDividends!,
      portfolioValue: portfolioValue!,
      costBasis,
      monthsHeld,
    },
  };
}

export function getYieldBenchmarkPosition(yieldPercent: number): YieldBenchmarkPosition {
  if (!Number.isFinite(yieldPercent) || yieldPercent < COMMON_YIELD_BENCHMARK.min) return 'below';
  if (yieldPercent > COMMON_YIELD_BENCHMARK.max) return 'above';
  return 'within';
}

/**
 * Formula: current yield % = annual dividends ÷ current value × 100; yield on cost substitutes
 * cost basis for current value. Optional months held annualizes a shorter payout period separately
 * without changing the primary trailing-annual yield calculation.
 */
export function calculatePortfolioYield(inputs: PortfolioYieldInputs): PortfolioYieldResult {
  const annualIncome = Number.isFinite(inputs.annualDividends)
    ? Math.min(1e12, Math.max(0, inputs.annualDividends))
    : 0;
  const value = Number.isFinite(inputs.portfolioValue) && inputs.portfolioValue > 0
    ? Math.min(1e15, inputs.portfolioValue)
    : 0;
  const cost = inputs.costBasis !== null && Number.isFinite(inputs.costBasis) && inputs.costBasis > 0
    ? Math.min(1e15, inputs.costBasis)
    : 0;
  const currentYieldPercent = value > 0 ? (annualIncome / value) * 100 : 0;
  const months = inputs.monthsHeld !== null && Number.isFinite(inputs.monthsHeld)
    ? Math.floor(inputs.monthsHeld)
    : 0;

  return {
    annualIncome,
    monthlyIncome: annualIncome / 12,
    quarterlyIncome: annualIncome / 4,
    currentYieldPercent,
    yieldOnCostPercent: cost > 0 ? (annualIncome / cost) * 100 : null,
    benchmarkPosition: getYieldBenchmarkPosition(currentYieldPercent),
    holdingPeriod: months >= 1 && months <= 600 && value > 0
      ? {
          months,
          monthlyAverage: annualIncome / months,
          annualizedYieldPercent: ((annualIncome / months) * 12 / value) * 100,
        }
      : null,
  };
}
