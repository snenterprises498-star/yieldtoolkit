import { describe, expect, it } from 'vitest';
import { FIRE_DEFAULT_FORM_STATE, FIRE_DEFAULT_INPUTS, FIRE_MAX_MONTHS, calculateFire, parseFireForm } from './fire';

describe('FIRE engine', () => {
  it('calculates an exact $1,000,000 target and 10.00% starting progress', () => {
    const result = calculateFire(FIRE_DEFAULT_INPUTS);
    expect(result.fireNumber).toBe(1000000);
    expect(result.progressPercent).toBeCloseTo(10, 8);
  });

  it('reaches FIRE in 171 end-of-month simulation steps', () => {
    const result = calculateFire(FIRE_DEFAULT_INPUTS);
    expect(result.monthsToFire).not.toBeNull();
    expect(result.monthsToFire!).toBeGreaterThanOrEqual(170);
    expect(result.monthsToFire!).toBeLessThanOrEqual(172);
    expect(result.monthsToFire).toBe(171);
    expect(result.projectedBalance).toBeCloseTo(1000499.54, 2);
    expect(result.chartPoints.at(-1)?.year).toBe(14.25);
  });

  it('recognizes an already-funded plan immediately', () => {
    const result = calculateFire({ ...FIRE_DEFAULT_INPUTS, currentSavings: 1000000 });
    expect(result.monthsToFire).toBe(0);
    expect(result.alreadyAchieved).toBe(true);
    expect(result.chartPoints).toEqual([{ year: 0, balance: 1000000 }]);
  });

  it('guards zero expenses and zero withdrawal rate while allowing a 0% investment return', () => {
    expect(parseFireForm({ ...FIRE_DEFAULT_FORM_STATE, annualExpenses: '0' }).errors.annualExpenses).toBeTruthy();
    expect(parseFireForm({ ...FIRE_DEFAULT_FORM_STATE, withdrawalRatePercent: '0' }).errors.withdrawalRatePercent).toBe('Withdrawal rate must be greater than 0.');
    const linear = calculateFire({ ...FIRE_DEFAULT_INPUTS, annualReturnPercent: 0 });
    expect(linear.monthsToFire).toBe(360);
  });

  it('caps unreachable plans safely at 100 years', () => {
    const result = calculateFire({ ...FIRE_DEFAULT_INPUTS, currentSavings: 0, monthlySavings: 0, annualReturnPercent: 0 });
    expect(result.monthsToFire).toBeNull();
    expect(result.projectedBalance).toBe(0);
    expect(result.chartPoints).toHaveLength(FIRE_MAX_MONTHS / 12 + 1);
    expect(JSON.stringify(result)).not.toMatch(/NaN|Infinity/);
  });
});
