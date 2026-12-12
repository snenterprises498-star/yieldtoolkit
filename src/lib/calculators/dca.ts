import { parseSafeNumber } from '../parse';
import { hasFieldErrors, validateNumericValue, type FieldErrors, type NumberValidationRules } from '../validation';
import { clampFinite, futureValueOfOrdinaryAnnuity } from './growth';

/** Static educational return assumptions; no price history API is used. Last updated Dec 2026. */
export const DCA_DATA_LAST_UPDATED = 'Dec 2026';

export type DcaFrequency = 'weekly' | 'biweekly' | 'monthly';
export type DcaField = 'periodicAmount' | 'frequency' | 'years' | 'annualReturnPercent' | 'startingAmount';
export type DcaFormState = Record<DcaField, string>;
export type DcaFieldErrors = FieldErrors<DcaField>;

export interface DcaInputs {
  periodicAmount: number;
  frequency: DcaFrequency;
  years: number;
  annualReturnPercent: number;
  startingAmount: number;
}

export interface DcaGrowthPoint {
  year: number;
  totalInvested: number;
  futureValue: number;
  gains: number;
}

export interface DcaResult extends DcaGrowthPoint {
  contributionsPerYear: number;
  yearly: DcaGrowthPoint[];
}

export interface DcaParseResult {
  isValid: boolean;
  errors: DcaFieldErrors;
  inputs: DcaInputs | null;
}

export const DCA_DEFAULT_INPUTS: Readonly<DcaInputs> = {
  periodicAmount: 500,
  frequency: 'monthly',
  years: 20,
  annualReturnPercent: 7,
  startingAmount: 0,
};

export const DCA_DEFAULT_FORM_STATE: Readonly<DcaFormState> = {
  periodicAmount: '500',
  frequency: 'monthly',
  years: '20',
  annualReturnPercent: '7',
  startingAmount: '0',
};

const RULES: Record<Exclude<DcaField, 'frequency'>, NumberValidationRules> = {
  periodicAmount: {
    label: 'a periodic investment', min: 0, max: 1e12,
    emptyMessage: 'Enter the amount invested each period (use 0 for none).',
    minMessage: 'Periodic investment cannot be negative.',
    maxMessage: 'Enter a periodic investment of $1 trillion or less.',
  },
  years: {
    label: 'an investment period', min: 0, max: 50, integer: true,
    emptyMessage: 'Enter the number of years (use 0 for starting amount only).',
    minMessage: 'Enter a whole number of years from 0 to 50.',
    maxMessage: 'Enter a whole number of years from 0 to 50.',
    integerMessage: 'Enter a whole number of years from 0 to 50.',
  },
  annualReturnPercent: {
    label: 'an expected annual return', min: 0, max: 100,
    emptyMessage: 'Enter an expected annual return (use 0 for none).',
    minMessage: 'Expected annual return cannot be negative.',
    maxMessage: 'Enter an expected annual return from 0 to 100%.',
  },
  startingAmount: {
    label: 'a starting amount', min: 0, max: 1e15,
    emptyMessage: 'Enter a starting amount, or leave it blank for $0.',
    minMessage: 'Starting amount cannot be negative.',
    maxMessage: 'Enter a starting amount of $1 quadrillion or less.',
  },
};

export function contributionsForFrequency(frequency: DcaFrequency): number {
  if (frequency === 'weekly') return 52;
  if (frequency === 'biweekly') return 26;
  return 12;
}

export function parseDcaForm(state: DcaFormState): DcaParseResult {
  const errors: DcaFieldErrors = {};
  const values = {
    periodicAmount: parseSafeNumber(state.periodicAmount),
    years: parseSafeNumber(state.years),
    annualReturnPercent: parseSafeNumber(state.annualReturnPercent),
    startingAmount: state.startingAmount.trim() ? parseSafeNumber(state.startingAmount) : 0,
  };
  for (const field of Object.keys(RULES) as Array<keyof typeof RULES>) {
    const message = validateNumericValue(values[field], RULES[field]);
    if (message) errors[field] = message;
  }
  if (!['weekly', 'biweekly', 'monthly'].includes(state.frequency)) {
    errors.frequency = 'Choose weekly, biweekly, or monthly investing.';
  }
  if (hasFieldErrors(errors)) return { isValid: false, errors, inputs: null };
  return {
    isValid: true,
    errors,
    inputs: {
      periodicAmount: values.periodicAmount!,
      frequency: state.frequency as DcaFrequency,
      years: values.years!,
      annualReturnPercent: values.annualReturnPercent!,
      startingAmount: values.startingAmount!,
    },
  };
}

/** Ordinary-annuity DCA with f contributions/year and periodic rate r/f; starting principal also compounds. */
export function calculateDca(inputs: DcaInputs): DcaResult {
  const periodicAmount = clampFinite(inputs.periodicAmount, 0, 1e12);
  const years = Math.floor(clampFinite(inputs.years, 0, 50));
  const annualReturnPercent = clampFinite(inputs.annualReturnPercent, 0, 100);
  const startingAmount = clampFinite(inputs.startingAmount, 0, 1e15);
  const contributionsPerYear = contributionsForFrequency(inputs.frequency);
  const periodicRate = annualReturnPercent / 100 / contributionsPerYear;

  const pointAtYear = (year: number): DcaGrowthPoint => {
    const periods = contributionsPerYear * year;
    const totalInvested = startingAmount + periodicAmount * contributionsPerYear * year;
    const startingValue = startingAmount * (1 + periodicRate) ** periods;
    const futureValue = startingValue + futureValueOfOrdinaryAnnuity(periodicRate, periods, periodicAmount);
    return { year, totalInvested, futureValue, gains: Math.max(0, futureValue - totalInvested) };
  };
  const yearly = Array.from({ length: years + 1 }, (_, year) => pointAtYear(year));
  return { ...pointAtYear(years), contributionsPerYear, yearly };
}
