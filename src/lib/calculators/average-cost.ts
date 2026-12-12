import { parseSafeNumber } from '../parse';
import { hasFieldErrors, validateNumericValue, type FieldErrors, type NumberValidationRules } from '../validation';
import { clampFinite } from './growth';

/** Static lot examples; no ticker or brokerage data is fetched. Last updated Dec 2026. */
export const AVERAGE_COST_DATA_LAST_UPDATED = 'Dec 2026';
export const AVERAGE_COST_MAX_LOTS = 50;

/** Dynamic keys are lotShares0 / lotPrice0, lotShares1 / lotPrice1, … plus currentPrice. */
export type AverageCostFormState = Record<string, string>;
export type AverageCostFieldErrors = FieldErrors<string>;

export interface PurchaseLot {
  shares: number;
  pricePerShare: number;
}

export interface AverageCostInputs {
  lots: PurchaseLot[];
  currentPrice: number | null;
}

export interface AverageCostResult {
  totalShares: number;
  totalCost: number;
  averageCostPerShare: number;
  currentValue: number | null;
  unrealizedGain: number | null;
  gainPercent: number | null;
}

export interface AverageCostParseResult {
  isValid: boolean;
  errors: AverageCostFieldErrors;
  inputs: AverageCostInputs | null;
}

export const AVERAGE_COST_DEFAULT_INPUTS: Readonly<AverageCostInputs> = {
  lots: [
    { shares: 10, pricePerShare: 50 },
    { shares: 5, pricePerShare: 60 },
  ],
  currentPrice: 55,
};

export const AVERAGE_COST_DEFAULT_FORM_STATE: Readonly<AverageCostFormState> = {
  lotShares0: '10',
  lotPrice0: '50',
  lotShares1: '5',
  lotPrice1: '60',
  currentPrice: '55',
};

const SHARES_RULES: NumberValidationRules = {
  label: 'the shares in this purchase', exclusiveMin: 0, max: 1e12,
  emptyMessage: 'Enter the shares bought in this row.',
  minMessage: 'Shares must be greater than 0.',
  maxMessage: 'Enter 1 trillion shares or fewer per row.',
};

const PRICE_RULES: NumberValidationRules = {
  label: 'the purchase price per share', exclusiveMin: 0, max: 1e7,
  emptyMessage: 'Enter the purchase price per share.',
  minMessage: 'Purchase price must be greater than 0.',
  maxMessage: 'Enter a purchase price of $10,000,000 or less.',
};

const CURRENT_PRICE_RULES: NumberValidationRules = {
  label: 'the current share price', min: 0, max: 1e7,
  emptyMessage: 'Enter a current price, or leave it blank.',
  minMessage: 'Current price cannot be negative.',
  maxMessage: 'Enter a current price of $10,000,000 or less.',
};

export function parseAverageCostForm(state: AverageCostFormState): AverageCostParseResult {
  const errors: AverageCostFieldErrors = {};
  const indices = [...new Set(Object.keys(state)
    .map((key) => /^lotShares(\d+)$/.exec(key)?.[1])
    .filter((index): index is string => Boolean(index)))]
    .map(Number)
    .sort((a, b) => a - b);
  if (indices.length === 0) errors.lots = 'Add at least one purchase row.';
  if (indices.length > AVERAGE_COST_MAX_LOTS) errors.lots = `Use ${AVERAGE_COST_MAX_LOTS} purchase rows or fewer.`;

  const lots: PurchaseLot[] = [];
  for (const index of indices) {
    const sharesKey = `lotShares${index}`;
    const priceKey = `lotPrice${index}`;
    const shares = parseSafeNumber(state[sharesKey]);
    const pricePerShare = parseSafeNumber(state[priceKey]);
    const sharesError = validateNumericValue(shares, SHARES_RULES);
    const priceError = validateNumericValue(pricePerShare, PRICE_RULES);
    if (sharesError) errors[sharesKey] = sharesError;
    if (priceError) errors[priceKey] = priceError;
    if (!sharesError && !priceError) lots.push({ shares: shares!, pricePerShare: pricePerShare! });
  }
  const currentPrice = (state.currentPrice ?? '').trim() ? parseSafeNumber(state.currentPrice) : null;
  if ((state.currentPrice ?? '').trim()) {
    const priceError = validateNumericValue(currentPrice, CURRENT_PRICE_RULES);
    if (priceError) errors.currentPrice = priceError;
  }
  if (hasFieldErrors(errors)) return { isValid: false, errors, inputs: null };
  return { isValid: true, errors, inputs: { lots, currentPrice } };
}

/** Weighted cost basis: average = Σ(shares × purchase price) ÷ Σshares. Zero shares safely return zero. */
export function calculateAverageCost(inputs: AverageCostInputs): AverageCostResult {
  const lots = Array.isArray(inputs.lots) ? inputs.lots : [];
  let totalShares = 0;
  let totalCost = 0;
  for (const lot of lots) {
    const shares = clampFinite(lot.shares, 0, 1e12);
    const price = clampFinite(lot.pricePerShare, 0, 1e7);
    totalShares += shares;
    totalCost += shares * price;
  }
  const averageCostPerShare = totalShares > 0 ? totalCost / totalShares : 0;
  const hasCurrentPrice = inputs.currentPrice !== null && Number.isFinite(inputs.currentPrice) && inputs.currentPrice >= 0;
  const currentPrice = hasCurrentPrice ? Math.min(1e7, inputs.currentPrice!) : null;
  const currentValue = currentPrice !== null ? totalShares * currentPrice : null;
  const unrealizedGain = currentValue !== null ? currentValue - totalCost : null;
  const gainPercent = unrealizedGain !== null && totalCost > 0 ? unrealizedGain / totalCost * 100 : null;
  return { totalShares, totalCost, averageCostPerShare, currentValue, unrealizedGain, gainPercent };
}
