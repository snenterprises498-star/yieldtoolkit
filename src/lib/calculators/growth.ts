/** Clamps a possibly non-finite numeric input into a defensive engine range. */
export function clampFinite(value: number, min: number, max: number, fallback = min): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, value));
}

/**
 * Ordinary-annuity future value: payments arrive at the end of each period.
 * At a zero periodic rate this reduces exactly to payment × periods.
 */
export function futureValueOfOrdinaryAnnuity(
  periodicRate: number,
  periods: number,
  payment: number,
): number {
  const count = Math.max(0, Math.floor(periods));
  if (count === 0 || payment === 0) return 0;
  if (periodicRate === 0) return payment * count;
  const growth = (1 + periodicRate) ** count;
  return payment * ((growth - 1) / periodicRate);
}
