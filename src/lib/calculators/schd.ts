import { parseSafeNumber } from '../parse';
import { calculateDividendIncome, type DividendIncome } from './income';

export { calculateDividendIncome } from './income';
export type { DividendIncome } from './income';
import {
  hasFieldErrors,
  validateNumericValue,
  type FieldErrors,
  type NumberValidationRules,
} from '../validation';

/** Static reference-note date. Defaults are illustrative constants, not a live SCHD market-data feed. */
export const SCHD_DATA_LAST_UPDATED = 'Dec 2026';

export const SCHD_LIMITS = {
  maxShares: 1e12,
  maxPrice: 1e7,
  maxDps: 1e6,
  maxGrowthPercent: 100,
  maxYears: 50,
} as const;

export interface SchdInputs {
  shares: number;
  pricePerShare: number;
  annualDps: number;
  /** Annual percentage points: 5 means 5%, not 0.05. */
  annualPriceGrowthPercent: number;
  /** Annual percentage points: 6 means 6%, not 0.06. */
  annualDividendGrowthPercent: number;
  /** Whole projection years. */
  years: number;
  drip: boolean;
}

export type SchdNumericField = Exclude<keyof SchdInputs, 'drip'>;
export type SchdFieldErrors = FieldErrors<SchdNumericField>;
export type SchdFormState = Record<SchdNumericField, string> & { drip: boolean };

export interface SchdModeOutput {
  endingShares: number;
  endingPrice: number;
  /** Market value of shares held. For no-DRIP, cash payouts are reported separately. */
  endingPortfolioValue: number;
  /** Cash received over the full period; reinvested in full for DRIP. */
  totalDividends: number;
  finalIncome: DividendIncome;
}

export interface SchdNonDripOutput extends SchdModeOutput {
  endingCashBalance: number;
  totalValueIncludingCash: number;
}

export interface SchdYearPoint {
  year: number;
  pricePerShare: number;
  annualDps: number;
  dripShares: number;
  dripValue: number;
  nonDripValue: number;
  nonDripCash: number;
  dripAnnualIncome: number;
  nonDripAnnualIncome: number;
  cumulativeDripDividends: number;
  cumulativeNonDripDividends: number;
}

export interface SchdProjection {
  currentIncome: DividendIncome;
  futureDps: number;
  endingPrice: number;
  drip: SchdModeOutput;
  nonDrip: SchdNonDripOutput;
  yearly: SchdYearPoint[];
}

export interface SchdValidationResult {
  isValid: boolean;
  errors: SchdFieldErrors;
}

export interface SchdParseResult extends SchdValidationResult {
  inputs: SchdInputs | null;
}

export const SCHD_DEFAULT_INPUTS: Readonly<SchdInputs> = {
  shares: 100,
  pricePerShare: 34.5,
  annualDps: 1.12,
  annualPriceGrowthPercent: 5,
  annualDividendGrowthPercent: 0,
  years: 10,
  drip: true,
};

export const SCHD_DEFAULT_FORM_STATE: Readonly<SchdFormState> = {
  shares: '100',
  pricePerShare: '34.50',
  annualDps: '1.12',
  annualPriceGrowthPercent: '5',
  annualDividendGrowthPercent: '0',
  years: '10',
  drip: true,
};

const NUMERIC_FIELDS: SchdNumericField[] = [
  'shares',
  'pricePerShare',
  'annualDps',
  'annualPriceGrowthPercent',
  'annualDividendGrowthPercent',
  'years',
];

const RULES: Record<SchdNumericField, NumberValidationRules> = {
  shares: {
    label: 'your share count',
    exclusiveMin: 0,
    max: SCHD_LIMITS.maxShares,
    emptyMessage: 'Enter the number of SCHD shares.',
    minMessage: 'Enter a number greater than 0.',
    maxMessage: 'Enter 1 trillion shares or fewer.',
  },
  pricePerShare: {
    label: 'a price per share',
    exclusiveMin: 0,
    max: SCHD_LIMITS.maxPrice,
    emptyMessage: 'Enter the price per share.',
    minMessage: 'Enter a number greater than 0.',
    maxMessage: 'Enter a price of $10,000,000 or less.',
  },
  annualDps: {
    label: 'an annual dividend per share',
    min: 0,
    max: SCHD_LIMITS.maxDps,
    emptyMessage: 'Enter the annual dividend per share (use 0 for none).',
    minMessage: 'Enter 0 or a positive dividend amount.',
    maxMessage: 'Enter an annual DPS of $1,000,000 or less.',
  },
  annualPriceGrowthPercent: {
    label: 'an annual price growth rate',
    min: 0,
    max: SCHD_LIMITS.maxGrowthPercent,
    emptyMessage: 'Enter an annual price growth rate (use 0 for none).',
    minMessage: 'Enter a percentage from 0 to 100.',
    maxMessage: 'Enter a percentage from 0 to 100.',
  },
  annualDividendGrowthPercent: {
    label: 'an annual dividend growth rate',
    min: 0,
    max: SCHD_LIMITS.maxGrowthPercent,
    emptyMessage: 'Enter an annual dividend growth rate (use 0 for none).',
    minMessage: 'Enter a percentage from 0 to 100.',
    maxMessage: 'Enter a percentage from 0 to 100.',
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

function finiteAtLeast(value: number, minimum: number, maximum: number): number {
  if (!Number.isFinite(value)) return minimum;
  return Math.min(maximum, Math.max(minimum, value));
}

function normalizeInputs(inputs: SchdInputs): SchdInputs {
  return {
    shares: finiteAtLeast(inputs.shares, 0, SCHD_LIMITS.maxShares),
    pricePerShare: finiteAtLeast(inputs.pricePerShare, 0, SCHD_LIMITS.maxPrice),
    annualDps: finiteAtLeast(inputs.annualDps, 0, SCHD_LIMITS.maxDps),
    annualPriceGrowthPercent: finiteAtLeast(
      inputs.annualPriceGrowthPercent,
      0,
      SCHD_LIMITS.maxGrowthPercent,
    ),
    annualDividendGrowthPercent: finiteAtLeast(
      inputs.annualDividendGrowthPercent,
      0,
      SCHD_LIMITS.maxGrowthPercent,
    ),
    years: Math.floor(finiteAtLeast(inputs.years, 0, SCHD_LIMITS.maxYears)),
    drip: Boolean(inputs.drip),
  };
}

/** Formula: future DPS = initial annual DPS × (1 + annual dividend growth rate)^years. */
export function calculateFutureDps(
  annualDps: number,
  annualDividendGrowthPercent: number,
  years: number,
): number {
  const dps = finiteAtLeast(annualDps, 0, SCHD_LIMITS.maxDps);
  const growth = finiteAtLeast(annualDividendGrowthPercent, 0, SCHD_LIMITS.maxGrowthPercent) / 100;
  const period = Math.floor(finiteAtLeast(years, 0, SCHD_LIMITS.maxYears));
  return dps * (1 + growth) ** period;
}

/**
 * Formula: for dividend growth g, total cash = shares × DPS × years when g = 0;
 * otherwise total cash = shares × DPS × (((1 + g)^years − 1) ÷ g). Cash earns no interest.
 */
export function calculateGrowingDividendTotal(
  shares: number,
  annualDps: number,
  annualDividendGrowthPercent: number,
  years: number,
): number {
  const shareCount = finiteAtLeast(shares, 0, SCHD_LIMITS.maxShares);
  const dps = finiteAtLeast(annualDps, 0, SCHD_LIMITS.maxDps);
  const growth = finiteAtLeast(annualDividendGrowthPercent, 0, SCHD_LIMITS.maxGrowthPercent) / 100;
  const period = Math.floor(finiteAtLeast(years, 0, SCHD_LIMITS.maxYears));
  if (period === 0 || shareCount === 0 || dps === 0) return 0;
  if (growth === 0) return shareCount * dps * period;
  return shareCount * dps * (((1 + growth) ** period - 1) / growth);
}

/**
 * Formula: ending share value = shares × initial price × (1 + annual price growth)^years.
 * Dividends are summed separately as cash; totalValueIncludingCash adds both components.
 */
export function calculateNonDripProjection(inputs: SchdInputs): SchdNonDripOutput {
  const value = normalizeInputs(inputs);
  if (value.shares === 0 || value.pricePerShare === 0) {
    return {
      endingShares: 0,
      endingPrice: 0,
      endingPortfolioValue: 0,
      totalDividends: 0,
      finalIncome: { annual: 0, quarterly: 0, monthly: 0 },
      endingCashBalance: 0,
      totalValueIncludingCash: 0,
    };
  }

  const priceGrowth = value.annualPriceGrowthPercent / 100;
  const endingPrice = value.pricePerShare * (1 + priceGrowth) ** value.years;
  const futureDps = calculateFutureDps(
    value.annualDps,
    value.annualDividendGrowthPercent,
    value.years,
  );
  const endingPortfolioValue = value.shares * endingPrice;
  const endingCashBalance = calculateGrowingDividendTotal(
    value.shares,
    value.annualDps,
    value.annualDividendGrowthPercent,
    value.years,
  );

  return {
    endingShares: value.shares,
    endingPrice,
    endingPortfolioValue,
    totalDividends: endingCashBalance,
    finalIncome: calculateDividendIncome(value.shares, futureDps),
    endingCashBalance,
    totalValueIncludingCash: endingPortfolioValue + endingCashBalance,
  };
}

interface DripYearState {
  shares: number;
  price: number;
  annualDps: number;
  cumulativeDividends: number;
}

interface DripSimulation extends SchdModeOutput {
  states: DripYearState[];
}

/**
 * Formula: for each quarter q, price(q) = P0 × (1 + annual price growth)^(q/4),
 * quarter dividend = currentShares × (annual DPS for that year ÷ 4), and new shares =
 * quarter dividend ÷ price(q). New fractional shares earn dividends from the next quarter.
 */
function simulateQuarterlyDrip(inputs: SchdInputs): DripSimulation {
  const value = normalizeInputs(inputs);
  if (value.shares === 0 || value.pricePerShare === 0 || value.years === 0) {
    const shares = value.pricePerShare > 0 ? value.shares : 0;
    const income = calculateDividendIncome(shares, value.annualDps);
    return {
      endingShares: shares,
      endingPrice: shares > 0 ? value.pricePerShare : 0,
      endingPortfolioValue: shares * value.pricePerShare,
      totalDividends: 0,
      finalIncome: income,
      states: [],
    };
  }

  const priceGrowth = value.annualPriceGrowthPercent / 100;
  const dividendGrowth = value.annualDividendGrowthPercent / 100;
  let currentShares = value.shares;
  let cumulativeDividends = 0;
  const states: DripYearState[] = [];

  for (let quarter = 0; quarter < value.years * 4; quarter += 1) {
    const yearIndex = Math.floor(quarter / 4);
    const quarterPrice = value.pricePerShare * (1 + priceGrowth) ** (quarter / 4);
    const quarterAnnualDps = value.annualDps * (1 + dividendGrowth) ** yearIndex;
    const dividend = currentShares * (quarterAnnualDps / 4);
    const purchasedShares = dividend / quarterPrice;

    currentShares += purchasedShares;
    cumulativeDividends += dividend;

    if ((quarter + 1) % 4 === 0) {
      const completedYear = yearIndex + 1;
      states.push({
        shares: currentShares,
        price: value.pricePerShare * (1 + priceGrowth) ** completedYear,
        annualDps: value.annualDps * (1 + dividendGrowth) ** completedYear,
        cumulativeDividends,
      });
    }
  }

  const finalState = states[states.length - 1]!;
  return {
    endingShares: finalState.shares,
    endingPrice: finalState.price,
    endingPortfolioValue: finalState.shares * finalState.price,
    totalDividends: cumulativeDividends,
    finalIncome: calculateDividendIncome(finalState.shares, finalState.annualDps),
    states,
  };
}

function zeroProjection(years: number): SchdProjection {
  const period = Math.floor(finiteAtLeast(years, 0, SCHD_LIMITS.maxYears));
  const emptyIncome = { annual: 0, quarterly: 0, monthly: 0 };
  return {
    currentIncome: emptyIncome,
    futureDps: 0,
    endingPrice: 0,
    drip: {
      endingShares: 0,
      endingPrice: 0,
      endingPortfolioValue: 0,
      totalDividends: 0,
      finalIncome: emptyIncome,
    },
    nonDrip: {
      endingShares: 0,
      endingPrice: 0,
      endingPortfolioValue: 0,
      totalDividends: 0,
      finalIncome: emptyIncome,
      endingCashBalance: 0,
      totalValueIncludingCash: 0,
    },
    yearly: Array.from({ length: period + 1 }, (_, year) => ({
      year,
      pricePerShare: 0,
      annualDps: 0,
      dripShares: 0,
      dripValue: 0,
      nonDripValue: 0,
      nonDripCash: 0,
      dripAnnualIncome: 0,
      nonDripAnnualIncome: 0,
      cumulativeDripDividends: 0,
      cumulativeNonDripDividends: 0,
    })),
  };
}

/**
 * Runs both projections from the same assumptions. DRIP compounds quarterly on current shares;
 * no-DRIP holds share count constant and accumulates payouts as non-interest-bearing cash.
 * The returned yearly series includes Year 0 and every completed year through the horizon.
 */
export function calculateSchdProjection(inputs: SchdInputs): SchdProjection {
  const value = normalizeInputs(inputs);
  if (value.shares === 0 || value.pricePerShare === 0) return zeroProjection(value.years);

  const nonDrip = calculateNonDripProjection(value);
  const dripSimulation = simulateQuarterlyDrip(value);
  const { states, ...drip } = dripSimulation;
  const futureDps = calculateFutureDps(
    value.annualDps,
    value.annualDividendGrowthPercent,
    value.years,
  );

  const yearly: SchdYearPoint[] = Array.from({ length: value.years + 1 }, (_, year) => {
    const pricePerShare = value.pricePerShare * (1 + value.annualPriceGrowthPercent / 100) ** year;
    const annualDps = calculateFutureDps(value.annualDps, value.annualDividendGrowthPercent, year);
    const state = year === 0 ? undefined : states[year - 1]!;
    const dripShares = state?.shares ?? value.shares;
    const cumulativeNonDripDividends = calculateGrowingDividendTotal(
      value.shares,
      value.annualDps,
      value.annualDividendGrowthPercent,
      year,
    );

    return {
      year,
      pricePerShare,
      annualDps,
      dripShares,
      dripValue: dripShares * pricePerShare,
      nonDripValue: value.shares * pricePerShare,
      nonDripCash: cumulativeNonDripDividends,
      dripAnnualIncome: dripShares * annualDps,
      nonDripAnnualIncome: value.shares * annualDps,
      cumulativeDripDividends: state?.cumulativeDividends ?? 0,
      cumulativeNonDripDividends,
    };
  });

  return {
    currentIncome: calculateDividendIncome(value.shares, value.annualDps),
    futureDps,
    endingPrice: nonDrip.endingPrice,
    drip,
    nonDrip,
    yearly,
  };
}

/** Validates numeric engine inputs against positive-value, percentage, range, and whole-year rules. */
export function validateSchdInputs(inputs: SchdInputs): SchdValidationResult {
  const errors: SchdFieldErrors = {};
  for (const field of NUMERIC_FIELDS) {
    const message = validateNumericValue(inputs[field], RULES[field]);
    if (message) errors[field] = message;
  }
  return { isValid: !hasFieldErrors(errors), errors };
}

/** Parses raw form strings with `parseSafeNumber`, then applies the same SCHD validation rules. */
export function parseSchdForm(form: SchdFormState): SchdParseResult {
  const parsed: Record<SchdNumericField, number | null> = {
    shares: parseSafeNumber(form.shares),
    pricePerShare: parseSafeNumber(form.pricePerShare),
    annualDps: parseSafeNumber(form.annualDps),
    annualPriceGrowthPercent: parseSafeNumber(form.annualPriceGrowthPercent),
    annualDividendGrowthPercent: parseSafeNumber(form.annualDividendGrowthPercent),
    years: parseSafeNumber(form.years),
  };
  const errors: SchdFieldErrors = {};
  for (const field of NUMERIC_FIELDS) {
    const message = validateNumericValue(parsed[field], RULES[field]);
    if (message) errors[field] = message;
  }
  if (hasFieldErrors(errors)) return { isValid: false, inputs: null, errors };

  return {
    isValid: true,
    errors,
    inputs: {
      shares: parsed.shares!,
      pricePerShare: parsed.pricePerShare!,
      annualDps: parsed.annualDps!,
      annualPriceGrowthPercent: parsed.annualPriceGrowthPercent!,
      annualDividendGrowthPercent: parsed.annualDividendGrowthPercent!,
      years: parsed.years!,
      drip: Boolean(form.drip),
    },
  };
}
