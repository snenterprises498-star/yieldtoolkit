import { parseSafeNumber } from '../parse';
import { hasFieldErrors, validateNumericValue, type FieldErrors, type NumberValidationRules } from '../validation';
import { clampFinite } from './growth';

/** Static educational planning assumptions, not a retirement forecast. Last updated Dec 2026. */
export const FIRE_DATA_LAST_UPDATED = 'Dec 2026';
export const FIRE_MAX_MONTHS = 1200;

export type FireField = 'annualExpenses' | 'currentSavings' | 'monthlySavings' | 'annualReturnPercent' | 'withdrawalRatePercent';
export type FireFormState = Record<FireField, string>;
export type FireFieldErrors = FieldErrors<FireField>;

export interface FireInputs {
  annualExpenses: number;
  currentSavings: number;
  monthlySavings: number;
  annualReturnPercent: number;
  withdrawalRatePercent: number;
}

export interface FireChartPoint {
  year: number;
  balance: number;
}

export interface FireMilestone {
  percent: number;
  month: number | null;
}

export interface FireResult {
  fireNumber: number;
  progressPercent: number;
  /** Null when the target is not reached within the 100-year simulation cap. */
  monthsToFire: number | null;
  alreadyAchieved: boolean;
  projectedBalance: number;
  totalSavedAtFire: number;
  milestones: FireMilestone[];
  chartPoints: FireChartPoint[];
}

export interface FireParseResult {
  isValid: boolean;
  errors: FireFieldErrors;
  inputs: FireInputs | null;
}

export const FIRE_DEFAULT_INPUTS: Readonly<FireInputs> = {
  annualExpenses: 40000,
  currentSavings: 100000,
  monthlySavings: 2500,
  annualReturnPercent: 7,
  withdrawalRatePercent: 4,
};

export const FIRE_DEFAULT_FORM_STATE: Readonly<FireFormState> = {
  annualExpenses: '40000',
  currentSavings: '100000',
  monthlySavings: '2500',
  annualReturnPercent: '7',
  withdrawalRatePercent: '4',
};

const RULES: Record<FireField, NumberValidationRules> = {
  annualExpenses: {
    label: 'your annual retirement expenses', exclusiveMin: 0, max: 1e12,
    emptyMessage: 'Enter your expected annual retirement expenses.',
    minMessage: 'Annual expenses must be greater than 0.',
    maxMessage: 'Enter annual expenses of $1 trillion or less.',
  },
  currentSavings: {
    label: 'your current invested savings', min: 0, max: 1e15,
    emptyMessage: 'Enter current savings (use 0 if starting from scratch).',
    minMessage: 'Current savings cannot be negative.',
    maxMessage: 'Enter current savings of $1 quadrillion or less.',
  },
  monthlySavings: {
    label: 'your monthly savings', min: 0, max: 1e12,
    emptyMessage: 'Enter monthly savings (use 0 for no new contributions).',
    minMessage: 'Monthly savings cannot be negative.',
    maxMessage: 'Enter monthly savings of $1 trillion or less.',
  },
  annualReturnPercent: {
    label: 'an expected annual return', min: 0, max: 100,
    emptyMessage: 'Enter an expected annual return (use 0 for none).',
    minMessage: 'Expected annual return cannot be negative.',
    maxMessage: 'Enter an expected annual return from 0 to 100%.',
  },
  withdrawalRatePercent: {
    label: 'a withdrawal rate', exclusiveMin: 0, max: 100,
    emptyMessage: 'Enter your planned withdrawal rate.',
    minMessage: 'Withdrawal rate must be greater than 0.',
    maxMessage: 'Enter a withdrawal rate of 100% or less.',
  },
};

export function parseFireForm(state: FireFormState): FireParseResult {
  const errors: FireFieldErrors = {};
  const values = {
    annualExpenses: parseSafeNumber(state.annualExpenses),
    currentSavings: parseSafeNumber(state.currentSavings),
    monthlySavings: parseSafeNumber(state.monthlySavings),
    annualReturnPercent: parseSafeNumber(state.annualReturnPercent),
    withdrawalRatePercent: parseSafeNumber(state.withdrawalRatePercent),
  };
  for (const field of Object.keys(RULES) as FireField[]) {
    const message = validateNumericValue(values[field], RULES[field]);
    if (message) errors[field] = message;
  }
  if (hasFieldErrors(errors)) return { isValid: false, errors, inputs: null };
  return {
    isValid: true,
    errors,
    inputs: {
      annualExpenses: values.annualExpenses!,
      currentSavings: values.currentSavings!,
      monthlySavings: values.monthlySavings!,
      annualReturnPercent: values.annualReturnPercent!,
      withdrawalRatePercent: values.withdrawalRatePercent!,
    },
  };
}

/**
 * FIRE number = annual expenses ÷ withdrawal-rate ratio. Savings earn return/12 monthly and the
 * monthly contribution arrives at each month end, stopping on the first month balance ≥ target.
 */
export function calculateFire(inputs: FireInputs): FireResult {
  const annualExpenses = clampFinite(inputs.annualExpenses, 0, 1e12);
  const currentSavings = clampFinite(inputs.currentSavings, 0, 1e15);
  const monthlySavings = clampFinite(inputs.monthlySavings, 0, 1e12);
  const annualReturnPercent = clampFinite(inputs.annualReturnPercent, 0, 100);
  const withdrawalRatePercent = clampFinite(inputs.withdrawalRatePercent, 0, 100);
  const fireNumber = annualExpenses > 0 && withdrawalRatePercent > 0
    ? annualExpenses / (withdrawalRatePercent / 100)
    : 0;
  const progressPercent = fireNumber > 0 ? currentSavings / fireNumber * 100 : 100;
  if (currentSavings >= fireNumber) {
    return {
      fireNumber,
      progressPercent,
      monthsToFire: 0,
      alreadyAchieved: true,
      projectedBalance: currentSavings,
      totalSavedAtFire: currentSavings,
      milestones: [25, 50, 75, 100].map((percent) => ({ percent, month: 0 })),
      chartPoints: [{ year: 0, balance: currentSavings }],
    };
  }

  const monthlyRate = annualReturnPercent / 100 / 12;
  const milestones: FireMilestone[] = [];
  const thresholds = [25, 50, 75, 100];
  let milestoneIndex = 0;
  while (milestoneIndex < thresholds.length && currentSavings >= fireNumber * thresholds[milestoneIndex]! / 100) {
    milestones.push({ percent: thresholds[milestoneIndex]!, month: 0 });
    milestoneIndex += 1;
  }

  let balance = currentSavings;
  let monthsToFire: number | null = null;
  const chartPoints: FireChartPoint[] = [{ year: 0, balance }];
  for (let month = 1; month <= FIRE_MAX_MONTHS; month += 1) {
    balance = balance * (1 + monthlyRate) + monthlySavings;
    while (milestoneIndex < thresholds.length && balance >= fireNumber * thresholds[milestoneIndex]! / 100) {
      milestones.push({ percent: thresholds[milestoneIndex]!, month });
      milestoneIndex += 1;
    }
    if (month % 12 === 0) chartPoints.push({ year: month / 12, balance });
    if (balance >= fireNumber) {
      monthsToFire = month;
      if (month % 12 !== 0) chartPoints.push({ year: Math.round(month / 12 * 100) / 100, balance });
      break;
    }
  }
  for (const percent of thresholds) {
    if (!milestones.some((milestone) => milestone.percent === percent)) milestones.push({ percent, month: null });
  }
  milestones.sort((a, b) => a.percent - b.percent);
  return {
    fireNumber,
    progressPercent,
    monthsToFire,
    alreadyAchieved: false,
    projectedBalance: balance,
    totalSavedAtFire: currentSavings + monthlySavings * (monthsToFire ?? FIRE_MAX_MONTHS),
    milestones,
    chartPoints,
  };
}
