import { parseSafeNumber } from '../parse';
import {
  hasFieldErrors,
  validateNumericValue,
  type FieldErrors,
  type NumberValidationRules,
} from '../validation';
import {
  SCHD_LIMITS,
  calculateSchdProjection,
  type SchdProjection,
} from './schd';

/** Static educational assumptions; no security quote or distribution API is used. Last updated Dec 2026. */
export const DRIP_DATA_LAST_UPDATED = 'Dec 2026';

export type DripStartMode = 'shares' | 'investment';

export interface DripInputs {
  startMode: DripStartMode;
  initialShares: number;
  initialInvestment: number;
  pricePerShare: number;
  annualDps: number;
  annualPriceGrowthPercent: number;
  years: number;
}

export type DripNumericField = Exclude<keyof DripInputs, 'startMode'>;
export type DripFieldErrors = FieldErrors<DripNumericField>;
export type DripFormState = Record<DripNumericField, string> & { useInvestment: boolean };

export interface DripProjection extends SchdProjection {
  startMode: DripStartMode;
  initialShares: number;
  initialInvestment: number;
  startingYieldPercent: number;
  /** DRIP portfolio value minus no-DRIP share value and accumulated cash dividends. */
  extraValueFromDrip: number;
}

export interface DripParseResult {
  isValid: boolean;
  errors: DripFieldErrors;
  inputs: DripInputs | null;
}

export const DRIP_DEFAULT_INPUTS: Readonly<DripInputs> = {
  startMode: 'shares',
  initialShares: 100,
  initialInvestment: 2500,
  pricePerShare: 25,
  annualDps: 1,
  annualPriceGrowthPercent: 5,
  years: 10,
};

export const DRIP_DEFAULT_FORM_STATE: Readonly<DripFormState> = {
  initialShares: '100',
  initialInvestment: '2500',
  pricePerShare: '25',
  annualDps: '1.00',
  annualPriceGrowthPercent: '5',
  years: '10',
  useInvestment: false,
};

const FIELDS: DripNumericField[] = [
  'initialShares',
  'initialInvestment',
  'pricePerShare',
  'annualDps',
  'annualPriceGrowthPercent',
  'years',
];

const RULES: Record<DripNumericField, NumberValidationRules> = {
  initialShares: {
    label: 'your starting share count',
    exclusiveMin: 0,
    max: SCHD_LIMITS.maxShares,
    emptyMessage: 'Enter your starting number of shares.',
    minMessage: 'Initial shares must be greater than 0.',
    maxMessage: 'Enter 1 trillion shares or fewer.',
  },
  initialInvestment: {
    label: 'your starting investment',
    exclusiveMin: 0,
    max: 1e12,
    emptyMessage: 'Enter your starting investment amount.',
    minMessage: 'Initial investment must be greater than 0.',
    maxMessage: 'Enter an investment of $1 trillion or less.',
  },
  pricePerShare: {
    label: 'a share price',
    exclusiveMin: 0,
    max: SCHD_LIMITS.maxPrice,
    emptyMessage: 'Enter the starting share price.',
    minMessage: 'Share price must be greater than 0.',
    maxMessage: 'Enter a share price of $10,000,000 or less.',
  },
  annualDps: {
    label: 'an annual dividend per share',
    min: 0,
    max: SCHD_LIMITS.maxDps,
    emptyMessage: 'Enter annual dividends per share (use 0 for none).',
    minMessage: 'Annual DPS cannot be negative; use 0 for no dividend.',
    maxMessage: 'Enter an annual DPS of $1,000,000 or less.',
  },
  annualPriceGrowthPercent: {
    label: 'an annual price growth rate',
    min: 0,
    max: SCHD_LIMITS.maxGrowthPercent,
    emptyMessage: 'Enter annual price growth (use 0 for none).',
    minMessage: 'Enter a price growth rate from 0 to 100%.',
    maxMessage: 'Enter a price growth rate from 0 to 100%.',
  },
  years: {
    label: 'a projection period',
    min: 1,
    max: SCHD_LIMITS.maxYears,
    integer: true,
    emptyMessage: 'Enter the number of years to project.',
    minMessage: 'Enter a whole number of years from 1 to 50.',
    maxMessage: 'Enter a whole number of years from 1 to 50.',
    integerMessage: 'Enter a whole number of years from 1 to 50.',
  },
};

function clampFinite(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.min(max, Math.max(min, value));
}

/** Validates only the active starting-mode field; an inactive hidden field never blocks calculation. */
export function parseDripForm(state: DripFormState): DripParseResult {
  const useInvestment = Boolean(state.useInvestment);
  const activeStartField: DripNumericField = useInvestment ? 'initialInvestment' : 'initialShares';
  const values = {} as Record<DripNumericField, number | null>;
  const errors: DripFieldErrors = {};

  for (const field of FIELDS) {
    values[field] = parseSafeNumber(state[field]);
    if (field === activeStartField || (field !== 'initialShares' && field !== 'initialInvestment')) {
      const message = validateNumericValue(values[field], RULES[field]);
      if (message) errors[field] = message;
    }
  }

  if (hasFieldErrors(errors)) return { isValid: false, errors, inputs: null };
  return {
    isValid: true,
    errors,
    inputs: {
      startMode: useInvestment ? 'investment' : 'shares',
      initialShares: values.initialShares ?? 0,
      initialInvestment: values.initialInvestment ?? 0,
      pricePerShare: values.pricePerShare!,
      annualDps: values.annualDps!,
      annualPriceGrowthPercent: values.annualPriceGrowthPercent!,
      years: values.years!,
    },
  };
}

/**
 * Generic DRIP projection using the locked Step 2 quarterly engine. Starting shares are either
 * entered directly or calculated as investment ÷ price. Each quarter reinvests current shares'
 * dividend at that quarter's price; no-DRIP payouts accumulate as non-interest-bearing cash.
 */
export function calculateDripProjection(inputs: DripInputs): DripProjection {
  const price = clampFinite(inputs.pricePerShare, 0, SCHD_LIMITS.maxPrice);
  const startMode: DripStartMode = inputs.startMode === 'investment' ? 'investment' : 'shares';
  const enteredShares = clampFinite(inputs.initialShares, 0, SCHD_LIMITS.maxShares);
  const enteredInvestment = clampFinite(inputs.initialInvestment, 0, 1e12);
  const rawShares = startMode === 'investment'
    ? (price > 0 ? enteredInvestment / price : 0)
    : enteredShares;
  const initialShares = clampFinite(rawShares, 0, SCHD_LIMITS.maxShares);
  const annualDps = clampFinite(inputs.annualDps, 0, SCHD_LIMITS.maxDps);
  const annualPriceGrowthPercent = clampFinite(
    inputs.annualPriceGrowthPercent,
    0,
    SCHD_LIMITS.maxGrowthPercent,
  );
  const years = Math.floor(clampFinite(inputs.years, 0, SCHD_LIMITS.maxYears));

  const projection = calculateSchdProjection({
    shares: initialShares,
    pricePerShare: price,
    annualDps,
    annualPriceGrowthPercent,
    annualDividendGrowthPercent: 0,
    years,
    drip: true,
  });

  return {
    ...projection,
    startMode,
    initialShares,
    initialInvestment: initialShares * price,
    startingYieldPercent: price > 0 ? (annualDps / price) * 100 : 0,
    extraValueFromDrip:
      projection.drip.endingPortfolioValue - projection.nonDrip.totalValueIncludingCash,
  };
}
