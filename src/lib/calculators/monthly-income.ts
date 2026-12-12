import { parseSafeNumber } from '../parse';
import {
  hasFieldErrors,
  validateNumericValue,
  type FieldErrors,
  type NumberValidationRules,
} from '../validation';

/** Static planning defaults for illustration, not a yield recommendation. Last updated Dec 2026. */
export const MONTHLY_INCOME_DATA_LAST_UPDATED = 'Dec 2026';

export type MonthlyIncomeMode = 'target' | 'investment';
export type MonthlyIncomeNumericField = 'targetMonthly' | 'investment' | 'annualYieldPercent';
export type MonthlyIncomeFieldErrors = FieldErrors<MonthlyIncomeNumericField>;
export type MonthlyIncomeFormState = Record<MonthlyIncomeNumericField, string> & {
  useInvestmentMode: boolean;
};

export interface MonthlyIncomeInputs {
  mode: MonthlyIncomeMode;
  targetMonthly: number;
  investment: number;
  annualYieldPercent: number;
}

export interface MonthlyIncomeResult {
  mode: MonthlyIncomeMode;
  investment: number;
  requiredInvestment: number;
  monthlyIncome: number;
  annualIncome: number;
  quarterlyIncome: number;
  annualYieldPercent: number;
  /** Required capital divided by annual income; 25× at a 4% yield. */
  annualIncomeMultiple: number;
  annualIncomePer10000: number;
}

export interface MonthlyIncomeParseResult {
  isValid: boolean;
  errors: MonthlyIncomeFieldErrors;
  inputs: MonthlyIncomeInputs | null;
}

export const MONTHLY_INCOME_DEFAULT_INPUTS: Readonly<MonthlyIncomeInputs> = {
  mode: 'target',
  targetMonthly: 500,
  investment: 150000,
  annualYieldPercent: 4,
};

export const MONTHLY_INCOME_DEFAULT_FORM_STATE: Readonly<MonthlyIncomeFormState> = {
  targetMonthly: '500',
  investment: '150000',
  annualYieldPercent: '4',
  useInvestmentMode: false,
};

const RULES: Record<MonthlyIncomeNumericField, NumberValidationRules> = {
  targetMonthly: {
    label: 'a monthly income goal',
    min: 0,
    max: 1e9,
    emptyMessage: 'Enter your target monthly dividend income.',
    minMessage: 'Monthly income cannot be negative.',
    maxMessage: 'Enter a monthly goal of $1 billion or less.',
  },
  investment: {
    label: 'an investment amount',
    min: 0,
    max: 1e12,
    emptyMessage: 'Enter the amount you plan to invest.',
    minMessage: 'Investment amount cannot be negative.',
    maxMessage: 'Enter an investment of $1 trillion or less.',
  },
  annualYieldPercent: {
    label: 'an annual dividend yield',
    exclusiveMin: 0,
    max: 100,
    emptyMessage: 'Enter the expected annual dividend yield.',
    minMessage: 'Yield must be greater than 0',
    maxMessage: 'Enter a yield of 100% or less.',
  },
};

function nonNegativeFinite(value: number, maximum = 1e12): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(maximum, Math.max(0, value));
}

export function parseMonthlyIncomeForm(state: MonthlyIncomeFormState): MonthlyIncomeParseResult {
  const useInvestmentMode = Boolean(state.useInvestmentMode);
  const values = {
    targetMonthly: parseSafeNumber(state.targetMonthly),
    investment: parseSafeNumber(state.investment),
    annualYieldPercent: parseSafeNumber(state.annualYieldPercent),
  };
  const errors: MonthlyIncomeFieldErrors = {};
  const activeFields: MonthlyIncomeNumericField[] = [
    useInvestmentMode ? 'investment' : 'targetMonthly',
    'annualYieldPercent',
  ];
  for (const field of activeFields) {
    const message = validateNumericValue(values[field], RULES[field]);
    if (message) errors[field] = message;
  }
  if (hasFieldErrors(errors)) return { isValid: false, errors, inputs: null };
  return {
    isValid: true,
    errors,
    inputs: {
      mode: useInvestmentMode ? 'investment' : 'target',
      targetMonthly: values.targetMonthly ?? 0,
      investment: values.investment ?? 0,
      annualYieldPercent: values.annualYieldPercent!,
    },
  };
}

/** Formula: required investment = target monthly income × 12 ÷ (annual yield ÷ 100). */
export function calculateRequiredInvestment(targetMonthly: number, annualYieldPercent: number): number {
  const target = nonNegativeFinite(targetMonthly, 1e9);
  const yieldDecimal = Number.isFinite(annualYieldPercent) && annualYieldPercent > 0
    ? annualYieldPercent / 100
    : 0;
  if (yieldDecimal === 0) return 0;
  const needed = (target * 12) / yieldDecimal;
  return Number.isFinite(needed) ? needed : 0;
}

/** Formula: annual income = investment × (annual yield ÷ 100); monthly average = annual ÷ 12. */
export function calculateIncomeFromInvestment(investment: number, annualYieldPercent: number) {
  const principal = nonNegativeFinite(investment);
  const safeYield = Number.isFinite(annualYieldPercent) && annualYieldPercent > 0
    ? Math.min(100, annualYieldPercent)
    : 0;
  const annual = principal * (safeYield / 100);
  return { annual, quarterly: annual / 4, monthly: annual / 12 };
}

export function calculateMonthlyIncome(inputs: MonthlyIncomeInputs): MonthlyIncomeResult {
  const mode: MonthlyIncomeMode = inputs.mode === 'investment' ? 'investment' : 'target';
  const targetMonthly = nonNegativeFinite(inputs.targetMonthly, 1e9);
  const enteredInvestment = nonNegativeFinite(inputs.investment);
  const annualYieldPercent = Number.isFinite(inputs.annualYieldPercent) && inputs.annualYieldPercent > 0
    ? Math.min(100, inputs.annualYieldPercent)
    : 0;
  const requiredInvestment = calculateRequiredInvestment(targetMonthly, annualYieldPercent);
  const fromInvestment = calculateIncomeFromInvestment(enteredInvestment, annualYieldPercent);
  const annualIncome = mode === 'target' ? targetMonthly * 12 : fromInvestment.annual;

  return {
    mode,
    investment: mode === 'target' ? requiredInvestment : enteredInvestment,
    requiredInvestment,
    monthlyIncome: annualIncome / 12,
    annualIncome,
    quarterlyIncome: annualIncome / 4,
    annualYieldPercent,
    annualIncomeMultiple: annualYieldPercent > 0 ? 100 / annualYieldPercent : 0,
    annualIncomePer10000: annualYieldPercent * 100,
  };
}
