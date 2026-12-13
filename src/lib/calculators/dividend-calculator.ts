import { parseSafeNumber } from '../parse';
import {
  hasFieldErrors,
  validateNumericValue,
  type FieldErrors,
  type NumberValidationRules,
} from '../validation';

export const DIVIDEND_CALCULATOR_DATA_LAST_UPDATED = 'Dec 2026';

export type DividendCalculatorField = 'investment' | 'dividendYieldPercent' | 'years' | 'dividendGrowthPercent';
export type DividendCalculatorFormState = Record<DividendCalculatorField, string> & { drip: boolean };
export interface DividendCalculatorInputs {
  investment: number;
  dividendYieldPercent: number;
  years: number;
  dividendGrowthPercent: number;
  drip: boolean;
}
export interface DividendYear {
  year: number;
  dividendShareIndex: number;
  income: number;
  cumulativeDividends: number;
  sharesAtYearEnd: number;
}
export interface DividendCalculatorResult {
  yearOneIncome: number;
  finalYearIncome: number;
  totalDividends: number;
  endingPortfolioValue: number;
  yieldOnCostPercent: number;
  years: DividendYear[];
}
export interface DividendCalculatorParseResult {
  isValid: boolean;
  errors: FieldErrors<DividendCalculatorField>;
  inputs: DividendCalculatorInputs | null;
}

export const DIVIDEND_CALCULATOR_DEFAULT_INPUTS: Readonly<DividendCalculatorInputs> = {
  investment: 10_000,
  dividendYieldPercent: 4,
  years: 10,
  dividendGrowthPercent: 3,
  drip: true,
};
export const DIVIDEND_CALCULATOR_DEFAULT_FORM_STATE: Readonly<DividendCalculatorFormState> = {
  investment: '10000',
  dividendYieldPercent: '4',
  years: '10',
  dividendGrowthPercent: '3',
  drip: true,
};

const rules: Record<DividendCalculatorField, NumberValidationRules> = {
  investment: {
    label: 'an investment amount',
    exclusiveMin: 0,
    max: 1e12,
    emptyMessage: 'Enter an investment amount greater than zero.',
    minMessage: 'Investment must be greater than zero.',
    maxMessage: 'Enter an investment of $1 trillion or less.',
  },
  dividendYieldPercent: {
    label: 'a dividend yield',
    min: 0,
    max: 100,
    emptyMessage: 'Enter a dividend yield from 0% to 100%.',
    minMessage: 'Dividend yield must be from 0% to 100%.',
    maxMessage: 'Dividend yield must be from 0% to 100%.',
  },
  years: {
    label: 'a holding period',
    min: 1,
    max: 50,
    integer: true,
    emptyMessage: 'Enter a holding period from 1 to 50 years.',
    minMessage: 'Holding period must be from 1 to 50 whole years.',
    maxMessage: 'Holding period must be from 1 to 50 whole years.',
  },
  dividendGrowthPercent: {
    label: 'a dividend growth rate',
    min: -99.99,
    max: 100,
    emptyMessage: 'Enter a dividend growth rate from -99.99% to 100%.',
    minMessage: 'Growth must be above -100% and no more than 100%.',
    maxMessage: 'Growth must be above -100% and no more than 100%.',
  },
};

export function parseDividendCalculatorForm(state: DividendCalculatorFormState): DividendCalculatorParseResult {
  const values = {
    investment: parseSafeNumber(state.investment),
    dividendYieldPercent: parseSafeNumber(state.dividendYieldPercent),
    years: parseSafeNumber(state.years),
    dividendGrowthPercent: parseSafeNumber(state.dividendGrowthPercent),
  };
  const errors: FieldErrors<DividendCalculatorField> = {};
  for (const field of Object.keys(rules) as DividendCalculatorField[]) {
    const message = validateNumericValue(values[field], rules[field]);
    if (message) errors[field] = message;
  }
  if (hasFieldErrors(errors)) return { isValid: false, errors, inputs: null };
  return {
    isValid: true,
    errors,
    inputs: {
      investment: values.investment!,
      dividendYieldPercent: values.dividendYieldPercent!,
      years: values.years!,
      dividendGrowthPercent: values.dividendGrowthPercent!,
      drip: state.drip,
    },
  };
}

/**
 * Constant-price model with price normalized to 1. Year t's dividend/share index is
 * (1 + g)^(t - 1). DRIP reinvests each full annual payout into fractional shares.
 */
export function calculateDividendProjection(inputs: DividendCalculatorInputs): DividendCalculatorResult {
  const investment = Number.isFinite(inputs.investment) ? Math.max(0, Math.min(1e12, inputs.investment)) : 0;
  const yieldRate = Number.isFinite(inputs.dividendYieldPercent)
    ? Math.max(0, Math.min(100, inputs.dividendYieldPercent)) / 100
    : 0;
  const yearsCount = Number.isFinite(inputs.years) ? Math.floor(Math.max(1, Math.min(50, inputs.years))) : 1;
  const growthRate = Number.isFinite(inputs.dividendGrowthPercent)
    ? Math.max(-99.99, Math.min(100, inputs.dividendGrowthPercent)) / 100
    : 0;
  const growthFactor = 1 + growthRate;
  let shares = investment;
  let cumulativeDividends = 0;
  const years: DividendYear[] = [];

  for (let year = 1; year <= yearsCount; year += 1) {
    const dividendShareIndex = growthFactor ** (year - 1);
    const income = shares * yieldRate * dividendShareIndex;
    cumulativeDividends += income;
    if (inputs.drip) shares += income;
    years.push({
      year,
      dividendShareIndex,
      income,
      cumulativeDividends,
      sharesAtYearEnd: shares,
    });
  }

  const finalYearIncome = years.at(-1)?.income ?? 0;
  return {
    yearOneIncome: years[0]?.income ?? 0,
    finalYearIncome,
    totalDividends: !inputs.drip && growthRate === 0 ? investment * yieldRate * yearsCount : cumulativeDividends,
    endingPortfolioValue: inputs.drip ? shares : investment,
    yieldOnCostPercent: investment > 0 ? (finalYearIncome / investment) * 100 : 0,
    years,
  };
}
