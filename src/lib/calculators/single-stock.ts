import { parseSafeNumber } from '../parse';
import {
  hasFieldErrors,
  validateNumericValue,
  type FieldErrors,
  type NumberValidationRules,
} from '../validation';
import { calculateDividendIncome, type DividendIncome } from './income';

/** Static educational defaults; not a live security quote. Last updated Dec 2026. */
export const SINGLE_STOCK_DATA_LAST_UPDATED = 'Dec 2026';

export type SingleStockField = 'pricePerShare' | 'annualDps' | 'investment';
export type SingleStockFormState = Record<SingleStockField, string>;
export type SingleStockFieldErrors = FieldErrors<SingleStockField>;
export type SingleStockInputs = Record<SingleStockField, number>;

export interface SingleStockResult {
  sharesBought: number;
  quarterlyDps: number;
  yieldPercent: number;
  income: DividendIncome;
  annualIncomePer1000: number;
}

export interface SingleStockParseResult {
  isValid: boolean;
  errors: SingleStockFieldErrors;
  inputs: SingleStockInputs | null;
}

export const SINGLE_STOCK_DEFAULT_INPUTS: Readonly<SingleStockInputs> = {
  pricePerShare: 50,
  annualDps: 2,
  investment: 10000,
};

export const SINGLE_STOCK_DEFAULT_FORM_STATE: Readonly<SingleStockFormState> = {
  pricePerShare: '50',
  annualDps: '2.00',
  investment: '10000',
};

const RULES: Record<SingleStockField, NumberValidationRules> = {
  pricePerShare: {
    label: 'a share price',
    exclusiveMin: 0,
    max: 1e7,
    emptyMessage: 'Enter the share price.',
    minMessage: 'Price must be greater than 0',
    maxMessage: 'Enter a share price of $10,000,000 or less.',
  },
  annualDps: {
    label: 'an annual dividend per share',
    min: 0,
    max: 1e6,
    emptyMessage: 'Enter annual dividends per share (use 0 for none).',
    minMessage: 'Annual DPS cannot be negative; use 0 for no dividend.',
    maxMessage: 'Enter an annual DPS of $1,000,000 or less.',
  },
  investment: {
    label: 'an investment amount',
    min: 0,
    max: 1e12,
    emptyMessage: 'Enter the amount you plan to invest.',
    minMessage: 'Investment amount cannot be negative.',
    maxMessage: 'Enter an investment of $1 trillion or less.',
  },
};

export function parseSingleStockForm(state: SingleStockFormState): SingleStockParseResult {
  const values = {
    pricePerShare: parseSafeNumber(state.pricePerShare),
    annualDps: parseSafeNumber(state.annualDps),
    investment: parseSafeNumber(state.investment),
  };
  const errors: SingleStockFieldErrors = {};
  for (const field of Object.keys(RULES) as SingleStockField[]) {
    const message = validateNumericValue(values[field], RULES[field]);
    if (message) errors[field] = message;
  }
  if (hasFieldErrors(errors)) return { isValid: false, errors, inputs: null };
  return {
    isValid: true,
    errors,
    inputs: {
      pricePerShare: values.pricePerShare!,
      annualDps: values.annualDps!,
      investment: values.investment!,
    },
  };
}

/**
 * Formula: fractional shares = investment ÷ price; dividend yield % = annual DPS ÷ price × 100;
 * income per $1,000 = 1,000 × annual DPS ÷ price. Price ≤ 0 safely returns zero financial outputs.
 */
export function calculateSingleStockDividend(inputs: SingleStockInputs): SingleStockResult {
  const price = Number.isFinite(inputs.pricePerShare) && inputs.pricePerShare > 0
    ? Math.min(1e7, inputs.pricePerShare)
    : 0;
  const annualDps = Number.isFinite(inputs.annualDps)
    ? Math.min(1e6, Math.max(0, inputs.annualDps))
    : 0;
  const investment = Number.isFinite(inputs.investment)
    ? Math.min(1e12, Math.max(0, inputs.investment))
    : 0;
  const sharesBought = price > 0 ? investment / price : 0;
  const yieldPercent = price > 0 ? (annualDps / price) * 100 : 0;

  return {
    sharesBought,
    quarterlyDps: annualDps / 4,
    yieldPercent,
    income: calculateDividendIncome(sharesBought, annualDps),
    annualIncomePer1000: (yieldPercent / 100) * 1000,
  };
}
