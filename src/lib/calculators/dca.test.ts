import { describe, expect, it } from 'vitest';
import { DCA_DEFAULT_FORM_STATE, DCA_DEFAULT_INPUTS, calculateDca, parseDcaForm } from './dca';

describe('dollar cost averaging engine', () => {
  it('matches $500/month at 7% for 20 years', () => {
    const result = calculateDca(DCA_DEFAULT_INPUTS);
    expect(Math.abs(result.futureValue - 260463)).toBeLessThanOrEqual(1);
    expect(result.futureValue).toBeCloseTo(260463.33, 2);
    expect(result.totalInvested).toBe(120000);
    expect(result.gains).toBeCloseTo(140463.33, 2);
    expect(result.yearly).toHaveLength(21);
  });

  it('matches the $100/month 10-year ordinary-annuity reference', () => {
    const result = calculateDca({ ...DCA_DEFAULT_INPUTS, periodicAmount: 100, years: 10 });
    expect(Math.abs(result.futureValue - 17308.48)).toBeLessThanOrEqual(0.5);
    expect(result.totalInvested).toBe(12000);
  });

  it('supports weekly/biweekly schedules and compounds an optional starting amount', () => {
    const weekly = calculateDca({ ...DCA_DEFAULT_INPUTS, frequency: 'weekly', years: 1, startingAmount: 1000 });
    const biweekly = calculateDca({ ...DCA_DEFAULT_INPUTS, frequency: 'biweekly', years: 1 });
    expect(weekly.contributionsPerYear).toBe(52);
    expect(weekly.totalInvested).toBe(27000);
    expect(biweekly.contributionsPerYear).toBe(26);
    expect(biweekly.totalInvested).toBe(13000);
    expect(weekly.futureValue).toBeGreaterThan(weekly.totalInvested);
  });

  it('returns invested capital exactly at 0% and starting capital only at year 0', () => {
    const zeroReturn = calculateDca({ ...DCA_DEFAULT_INPUTS, annualReturnPercent: 0, startingAmount: 1000 });
    expect(zeroReturn.futureValue).toBe(zeroReturn.totalInvested);
    expect(zeroReturn.gains).toBe(0);
    const zeroYears = calculateDca({ ...DCA_DEFAULT_INPUTS, years: 0, startingAmount: 1000 });
    expect(zeroYears.futureValue).toBe(1000);
    expect(zeroYears.totalInvested).toBe(1000);
  });

  it('rejects negatives and empty required values without NaN', () => {
    expect(parseDcaForm({ ...DCA_DEFAULT_FORM_STATE, periodicAmount: '-500' }).errors.periodicAmount).toBeTruthy();
    expect(parseDcaForm({ ...DCA_DEFAULT_FORM_STATE, annualReturnPercent: '' }).errors.annualReturnPercent).toBeTruthy();
    expect(parseDcaForm({ ...DCA_DEFAULT_FORM_STATE, startingAmount: '' }).inputs?.startingAmount).toBe(0);
    expect(JSON.stringify(calculateDca({ ...DCA_DEFAULT_INPUTS, annualReturnPercent: Number.POSITIVE_INFINITY }))).not.toMatch(/NaN|Infinity/);
  });
});
