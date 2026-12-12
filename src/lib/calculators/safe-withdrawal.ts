import { parseSafeNumber } from '../parse';
import { hasFieldErrors, validateNumericValue, type FieldErrors, type NumberValidationRules } from '../validation';
import { clampFinite } from './growth';

/** Static educational assumptions; the 4% rule is a historical guideline, not a guarantee. Last updated Dec 2026. */
export const SAFE_WITHDRAWAL_DATA_LAST_UPDATED = 'Dec 2026';

export type SafeWithdrawalField = 'corpus' | 'withdrawalRatePercent' | 'years' | 'inflationPercent' | 'annualReturnPercent';
export type SafeWithdrawalFormState = Record<SafeWithdrawalField, string>;
export type SafeWithdrawalFieldErrors = FieldErrors<SafeWithdrawalField>;

export interface SafeWithdrawalInputs {
  corpus: number;
  withdrawalRatePercent: number;
  years: number;
  inflationPercent: number;
  annualReturnPercent: number;
}

export interface WithdrawalYear {
  year: number;
  withdrawal: number;
  endingBalance: number;
  depleted: boolean;
}

export interface SafeWithdrawalResult {
  initialCorpus: number;
  yearlyIncome: number;
  monthlyIncome: number;
  finalWithdrawal: number;
  finalBalance: number;
  depletionYear: number | null;
  lastsFullHorizon: boolean;
  yearly: WithdrawalYear[];
}

export interface SafeWithdrawalParseResult {
  isValid: boolean;
  errors: SafeWithdrawalFieldErrors;
  inputs: SafeWithdrawalInputs | null;
}

export const SAFE_WITHDRAWAL_DEFAULT_INPUTS: Readonly<SafeWithdrawalInputs> = {
  corpus: 1000000,
  withdrawalRatePercent: 4,
  years: 30,
  inflationPercent: 2.5,
  annualReturnPercent: 7,
};

export const SAFE_WITHDRAWAL_DEFAULT_FORM_STATE: Readonly<SafeWithdrawalFormState> = {
  corpus: '1000000',
  withdrawalRatePercent: '4',
  years: '30',
  inflationPercent: '2.5',
  annualReturnPercent: '7',
};

const RULES: Record<SafeWithdrawalField, NumberValidationRules> = {
  corpus: {
    label: 'a retirement corpus', exclusiveMin: 0, max: 1e15,
    emptyMessage: 'Enter your retirement corpus.',
    minMessage: 'Retirement corpus must be greater than 0.',
    maxMessage: 'Enter a retirement corpus of $1 quadrillion or less.',
  },
  withdrawalRatePercent: {
    label: 'an initial withdrawal rate', exclusiveMin: 0, max: 100,
    emptyMessage: 'Enter your initial withdrawal rate.',
    minMessage: 'Withdrawal rate must be greater than 0.',
    maxMessage: 'Enter a withdrawal rate of 100% or less.',
  },
  years: {
    label: 'a retirement horizon', min: 1, max: 50, integer: true,
    emptyMessage: 'Enter the number of retirement years to model.',
    minMessage: 'Enter a whole number of years from 1 to 50.',
    maxMessage: 'Enter a whole number of years from 1 to 50.',
    integerMessage: 'Enter a whole number of years from 1 to 50.',
  },
  inflationPercent: {
    label: 'an inflation assumption', min: 0, max: 25,
    emptyMessage: 'Enter annual inflation (use 0 for level nominal withdrawals).',
    minMessage: 'Inflation cannot be negative in this illustration.',
    maxMessage: 'Enter an inflation rate from 0 to 25%.',
  },
  annualReturnPercent: {
    label: 'an annual portfolio return', exclusiveMin: -100, max: 100,
    emptyMessage: 'Enter an assumed annual portfolio return.',
    minMessage: 'Annual return must be greater than -100%.',
    maxMessage: 'Enter an annual return of 100% or less.',
  },
};

export function parseSafeWithdrawalForm(state: SafeWithdrawalFormState): SafeWithdrawalParseResult {
  const errors: SafeWithdrawalFieldErrors = {};
  const values = {
    corpus: parseSafeNumber(state.corpus),
    withdrawalRatePercent: parseSafeNumber(state.withdrawalRatePercent),
    years: parseSafeNumber(state.years),
    inflationPercent: parseSafeNumber(state.inflationPercent),
    annualReturnPercent: parseSafeNumber(state.annualReturnPercent),
  };
  for (const field of Object.keys(RULES) as SafeWithdrawalField[]) {
    const message = validateNumericValue(values[field], RULES[field]);
    if (message) errors[field] = message;
  }
  if (hasFieldErrors(errors)) return { isValid: false, errors, inputs: null };
  return {
    isValid: true,
    errors,
    inputs: {
      corpus: values.corpus!,
      withdrawalRatePercent: values.withdrawalRatePercent!,
      years: values.years!,
      inflationPercent: values.inflationPercent!,
      annualReturnPercent: values.annualReturnPercent!,
    },
  };
}

/**
 * Year t: end balance = start balance × (1 + annual return) − scheduled withdrawal.
 * Year-1 withdrawal is corpus × rate; each later withdrawal grows by inflation to preserve real value.
 */
export function calculateSafeWithdrawal(inputs: SafeWithdrawalInputs): SafeWithdrawalResult {
  const corpus = clampFinite(inputs.corpus, 0, 1e15);
  const withdrawalRatePercent = clampFinite(inputs.withdrawalRatePercent, 0, 100);
  const years = Math.floor(clampFinite(inputs.years, 0, 50));
  const inflationPercent = clampFinite(inputs.inflationPercent, 0, 25);
  const annualReturnPercent = clampFinite(inputs.annualReturnPercent, -99.999999, 100, 0);
  const firstWithdrawal = corpus * withdrawalRatePercent / 100;
  let balance = corpus;
  let withdrawal = firstWithdrawal;
  let depletionYear: number | null = null;
  const yearly: WithdrawalYear[] = [];

  for (let year = 1; year <= years; year += 1) {
    if (depletionYear !== null) {
      yearly.push({ year, withdrawal, endingBalance: 0, depleted: true });
    } else {
      const rawBalance = balance * (1 + annualReturnPercent / 100) - withdrawal;
      if (rawBalance <= 0) {
        balance = 0;
        depletionYear = year;
        yearly.push({ year, withdrawal, endingBalance: 0, depleted: true });
      } else {
        balance = rawBalance;
        yearly.push({ year, withdrawal, endingBalance: balance, depleted: false });
      }
    }
    withdrawal *= 1 + inflationPercent / 100;
  }

  return {
    initialCorpus: corpus,
    yearlyIncome: firstWithdrawal,
    monthlyIncome: firstWithdrawal / 12,
    finalWithdrawal: yearly.at(-1)?.withdrawal ?? firstWithdrawal,
    finalBalance: balance,
    depletionYear,
    lastsFullHorizon: depletionYear === null,
    yearly,
  };
}
