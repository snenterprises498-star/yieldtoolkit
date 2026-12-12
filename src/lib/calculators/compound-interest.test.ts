import { describe, expect, it } from 'vitest';
import {
  COMPOUND_INTEREST_DEFAULT_FORM_STATE,
  COMPOUND_INTEREST_DEFAULT_INPUTS,
  calculateCompoundInterest,
  parseCompoundInterestForm,
} from './compound-interest';

describe('compound interest engine', () => {
  it('matches $10,000 at 7% compounded monthly for 10 years', () => {
    const result = calculateCompoundInterest(COMPOUND_INTEREST_DEFAULT_INPUTS);
    expect(result.futureValue).toBeCloseTo(20096.61, 2);
    expect(Math.abs(result.futureValue - 20096.61)).toBeLessThanOrEqual(0.05);
    expect(result.totalContributions).toBe(10000);
    expect(result.interest).toBeCloseTo(10096.61, 2);
    expect(result.yearly).toHaveLength(11);
  });

  it('adds end-of-month $500 contributions: $106,639.01 and $70,000 invested', () => {
    const result = calculateCompoundInterest({ ...COMPOUND_INTEREST_DEFAULT_INPUTS, monthlyContribution: 500 });
    expect(Math.abs(result.futureValue - 106639.01)).toBeLessThanOrEqual(0.5);
    expect(result.totalContributions).toBe(70000);
    expect(Math.abs(result.interest - 36639.01)).toBeLessThanOrEqual(0.5);
  });

  it('matches annual compounding sanity check', () => {
    const result = calculateCompoundInterest({ ...COMPOUND_INTEREST_DEFAULT_INPUTS, frequency: 'annual' });
    expect(Math.abs(result.futureValue - 10000 * 1.07 ** 10)).toBeLessThanOrEqual(0.05);
    expect(result.futureValue).toBeCloseTo(19671.51, 2);
  });

  it('converts monthly contributions to end-of-quarter payments for quarterly compounding', () => {
    const result = calculateCompoundInterest({ ...COMPOUND_INTEREST_DEFAULT_INPUTS, frequency: 'quarterly', monthlyContribution: 500 });
    const i = 0.07 / 4;
    const expected = 10000 * (1 + i) ** 40 + 1500 * ((1 + i) ** 40 - 1) / i;
    expect(result.periodContribution).toBe(1500);
    expect(result.futureValue).toBeCloseTo(expected, 8);
  });

  it('has exact zero-rate and zero-year behavior', () => {
    const zeroRate = calculateCompoundInterest({ ...COMPOUND_INTEREST_DEFAULT_INPUTS, annualRatePercent: 0, monthlyContribution: 500 });
    expect(zeroRate.futureValue).toBe(70000);
    expect(zeroRate.interest).toBe(0);
    const zeroYears = calculateCompoundInterest({ ...COMPOUND_INTEREST_DEFAULT_INPUTS, years: 0, monthlyContribution: 500 });
    expect(zeroYears.futureValue).toBe(10000);
    expect(zeroYears.totalContributions).toBe(10000);
    expect(zeroYears.interest).toBe(0);
  });

  it('rejects negatives and malformed required values while treating blank contribution as zero', () => {
    expect(parseCompoundInterestForm({ ...COMPOUND_INTEREST_DEFAULT_FORM_STATE, annualRatePercent: '-1' }).errors.annualRatePercent).toBeTruthy();
    expect(parseCompoundInterestForm({ ...COMPOUND_INTEREST_DEFAULT_FORM_STATE, principal: '' }).errors.principal).toBeTruthy();
    expect(parseCompoundInterestForm({ ...COMPOUND_INTEREST_DEFAULT_FORM_STATE, years: '2.5' }).errors.years).toBeTruthy();
    const blankOptional = parseCompoundInterestForm({ ...COMPOUND_INTEREST_DEFAULT_FORM_STATE, monthlyContribution: '' });
    expect(blankOptional.isValid).toBe(true);
    expect(blankOptional.inputs?.monthlyContribution).toBe(0);
    const text = JSON.stringify(calculateCompoundInterest({ ...COMPOUND_INTEREST_DEFAULT_INPUTS, principal: Number.NaN }));
    expect(text).not.toMatch(/NaN|Infinity/);
  });
});
