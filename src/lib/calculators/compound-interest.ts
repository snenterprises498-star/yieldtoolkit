import { parseSafeNumber } from '../parse';
import { hasFieldErrors, validateNumericValue, type FieldErrors, type NumberValidationRules } from '../validation';
import { clampFinite, futureValueOfOrdinaryAnnuity } from './growth';

/** Static educational assumptions; no market return feed is used. Last updated Dec 2026. */
export const COMPOUND_INTEREST_DATA_LAST_UPDATED = 'Dec 2026';

export type CompoundingFrequency = 'monthly' | 'quarterly' | 'annual';
export type CompoundInterestField = 'principal' | 'annualRatePercent' | 'frequency' | 'years' | 'monthlyContribution';
export type CompoundInterestFormState = Record<CompoundInterestField, string>;
export type CompoundInterestFieldErrors = FieldErrors<CompoundInterestField>;

export interface CompoundInterestInputs {
  principal: number;
  annualRatePercent: number;
  frequency: CompoundingFrequency;
  years: number;
  monthlyContribution: number;
}

export interface CompoundGrowthPoint {
  year: number;
  totalContributions: number;
  interest: number;
  futureValue: number;
}

export interface CompoundInterestResult extends CompoundGrowthPoint {
  periodsPerYear: number;
  periodContribution: number;
  yearly: CompoundGrowthPoint[];
}

export interface CompoundInterestParseResult {
  isValid: boolean;
  errors: CompoundInterestFieldErrors;
  inputs: CompoundInterestInputs | null;
}

export const COMPOUND_INTEREST_DEFAULT_INPUTS: Readonly<CompoundInterestInputs> = {
  principal: 10000,
  annualRatePercent: 7,
  frequency: 'monthly',
  years: 10,
  monthlyContribution: 0,
};

export const COMPOUND_INTEREST_DEFAULT_FORM_STATE: Readonly<CompoundInterestFormState> = {
  principal: '10000',
  annualRatePercent: '7',
  frequency: 'monthly',
  years: '10',
  monthlyContribution: '0',
};

const RULES: Record<Exclude<CompoundInterestField, 'frequency'>, NumberValidationRules> = {
  principal: {
    label: 'your starting principal', min: 0, max: 1e15,
    emptyMessage: 'Enter your starting principal (use 0 for none).',
    minMessage: 'Principal cannot be negative.',
    maxMessage: 'Enter principal of $1 quadrillion or less.',
  },
  annualRatePercent: {
    label: 'an annual interest rate', min: 0, max: 100,
    emptyMessage: 'Enter the annual interest rate (use 0 for none).',
    minMessage: 'Annual interest rate cannot be negative.',
    maxMessage: 'Enter an annual interest rate from 0 to 100%.',
  },
  years: {
    label: 'a projection period', min: 0, max: 50, integer: true,
    emptyMessage: 'Enter the number of years (use 0 for principal only).',
    minMessage: 'Enter a whole number of years from 0 to 50.',
    maxMessage: 'Enter a whole number of years from 0 to 50.',
    integerMessage: 'Enter a whole number of years from 0 to 50.',
  },
  monthlyContribution: {
    label: 'a monthly contribution', min: 0, max: 1e12,
    emptyMessage: 'Enter a monthly contribution, or leave it blank for $0.',
    minMessage: 'Monthly contribution cannot be negative.',
    maxMessage: 'Enter a monthly contribution of $1 trillion or less.',
  },
};

export function periodsForFrequency(frequency: CompoundingFrequency): number {
  if (frequency === 'annual') return 1;
  if (frequency === 'quarterly') return 4;
  return 12;
}

export function parseCompoundInterestForm(state: CompoundInterestFormState): CompoundInterestParseResult {
  const errors: CompoundInterestFieldErrors = {};
  const values = {
    principal: parseSafeNumber(state.principal),
    annualRatePercent: parseSafeNumber(state.annualRatePercent),
    years: parseSafeNumber(state.years),
    monthlyContribution: state.monthlyContribution.trim() ? parseSafeNumber(state.monthlyContribution) : 0,
  };
  for (const field of Object.keys(RULES) as Array<keyof typeof RULES>) {
    const message = validateNumericValue(values[field], RULES[field]);
    if (message) errors[field] = message;
  }
  if (!['monthly', 'quarterly', 'annual'].includes(state.frequency)) {
    errors.frequency = 'Choose monthly, quarterly, or annual compounding.';
  }
  if (hasFieldErrors(errors)) return { isValid: false, errors, inputs: null };
  return {
    isValid: true,
    errors,
    inputs: {
      principal: values.principal!,
      annualRatePercent: values.annualRatePercent!,
      frequency: state.frequency as CompoundingFrequency,
      years: values.years!,
      monthlyContribution: values.monthlyContribution!,
    },
  };
}

/**
 * FV = P(1+r/n)^(nt) + C_period × [((1+r/n)^(nt)−1)/(r/n)]. Monthly contributions convert to
 * C_period = monthly × 12/n and arrive at each period end. At r=0, FV = principal + contributions.
 */
export function calculateCompoundInterest(inputs: CompoundInterestInputs): CompoundInterestResult {
  const principal = clampFinite(inputs.principal, 0, 1e15);
  const annualRatePercent = clampFinite(inputs.annualRatePercent, 0, 100);
  const years = Math.floor(clampFinite(inputs.years, 0, 50));
  const monthlyContribution = clampFinite(inputs.monthlyContribution, 0, 1e12);
  const periodsPerYear = periodsForFrequency(inputs.frequency);
  const periodicRate = annualRatePercent / 100 / periodsPerYear;
  const periodContribution = monthlyContribution * 12 / periodsPerYear;

  const pointAtYear = (year: number): CompoundGrowthPoint => {
    const periods = periodsPerYear * year;
    const growth = (1 + periodicRate) ** periods;
    const totalContributions = principal + monthlyContribution * 12 * year;
    const futureValue = principal * growth + futureValueOfOrdinaryAnnuity(periodicRate, periods, periodContribution);
    return { year, totalContributions, interest: Math.max(0, futureValue - totalContributions), futureValue };
  };
  const yearly = Array.from({ length: years + 1 }, (_, year) => pointAtYear(year));
  return { ...pointAtYear(years), periodsPerYear, periodContribution, yearly };
}
