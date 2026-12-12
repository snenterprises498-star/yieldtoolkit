import { describe, expect, it } from 'vitest';
import { formatCompactCurrency, formatCurrency, formatPercent } from '../format';
import { parseSafeNumber } from '../parse';
import {
  SCHD_DEFAULT_FORM_STATE,
  SCHD_DEFAULT_INPUTS,
  calculateDividendIncome,
  calculateSchdProjection,
  parseSchdForm,
  validateSchdInputs,
  type SchdInputs,
  type SchdNumericField,
} from './schd';

function expectFiniteTree(value: unknown): void {
  if (typeof value === 'number') {
    expect(Number.isFinite(value)).toBe(true);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach(expectFiniteTree);
    return;
  }
  if (value && typeof value === 'object') {
    Object.values(value).forEach(expectFiniteTree);
  }
}

describe('SCHD dividend calculator engine', () => {
  it('100 shares × $1.12 DPS returns $112/year, $28/quarter, and $9.3333/month', () => {
    const income = calculateDividendIncome(100, 1.12);
    expect(income.annual).toBeCloseTo(112, 2);
    expect(income.quarterly).toBeCloseTo(28, 2);
    expect(income.monthly).toBeCloseTo(9.3333, 2);
    expect(Math.abs(income.monthly - 9.3333)).toBeLessThanOrEqual(0.01);
  });

  it('compounds fixed-price DRIP on current shares each quarter: 104.060401 shares and $2,601.51', () => {
    const result = calculateSchdProjection({
      shares: 100,
      pricePerShare: 25,
      annualDps: 1,
      annualPriceGrowthPercent: 0,
      annualDividendGrowthPercent: 0,
      years: 1,
      drip: true,
    });

    // Q1–Q4 dividends: $25, $25.25, $25.5025, $25.757525.
    expect(result.drip.endingShares).toBeCloseTo(104.060401, 6);
    expect(result.drip.endingPortfolioValue).toBeCloseTo(2601.51, 2);
    expect(Math.abs(result.drip.endingPortfolioValue - 2601.51)).toBeLessThanOrEqual(0.01);
    expect(result.drip.totalDividends).toBeCloseTo(101.510025, 6);
  });

  it('non-DRIP: 100 shares at $34.50 with 5% price growth for 10 years ends at $5,619.69', () => {
    const result = calculateSchdProjection({
      ...SCHD_DEFAULT_INPUTS,
      drip: false,
    });
    expect(result.nonDrip.endingPortfolioValue).toBeCloseTo(5619.69, 2);
    expect(Math.abs(result.nonDrip.endingPortfolioValue - 5619.69)).toBeLessThanOrEqual(1);
    expect(result.nonDrip.endingShares).toBe(100);
    expect(result.nonDrip.totalDividends).toBeCloseTo(1120, 2);
    expect(result.nonDrip.totalValueIncludingCash).toBeCloseTo(6739.69, 2);
  });

  it('grows $1.12 DPS at 6% for 10 years to approximately $2.005', () => {
    const result = calculateSchdProjection({
      ...SCHD_DEFAULT_INPUTS,
      annualDividendGrowthPercent: 6,
    });
    expect(result.futureDps).toBeCloseTo(2.00575, 4);
    expect(Math.abs(result.futureDps - 2.005)).toBeLessThanOrEqual(0.01);
    expect(result.nonDrip.finalIncome.annual).toBeCloseTo(200.57, 2);
  });

  it('zero shares produce zero financial outputs and a finite zero-filled chart series', () => {
    const result = calculateSchdProjection({ ...SCHD_DEFAULT_INPUTS, shares: 0 });
    expect(result.currentIncome).toEqual({ annual: 0, quarterly: 0, monthly: 0 });
    expect(result.futureDps).toBe(0);
    expect(result.endingPrice).toBe(0);
    expect(result.drip.endingShares).toBe(0);
    expect(result.drip.endingPortfolioValue).toBe(0);
    expect(result.drip.totalDividends).toBe(0);
    expect(result.nonDrip.endingPortfolioValue).toBe(0);
    expect(result.nonDrip.endingCashBalance).toBe(0);
    expect(result.nonDrip.totalValueIncludingCash).toBe(0);
    expect(result.yearly).toHaveLength(11);
    result.yearly.forEach((point) => {
      expect(point.dripValue).toBe(0);
      expect(point.nonDripValue).toBe(0);
      expect(point.dripShares).toBe(0);
    });
    expectFiniteTree(result);
  });

  it('validator rejects negative inputs and fractional projection years', () => {
    const negativeFields: SchdNumericField[] = [
      'shares',
      'pricePerShare',
      'annualDps',
      'annualPriceGrowthPercent',
      'annualDividendGrowthPercent',
      'years',
    ];
    for (const field of negativeFields) {
      const candidate: SchdInputs = { ...SCHD_DEFAULT_INPUTS, [field]: -1 };
      const validation = validateSchdInputs(candidate);
      expect(validation.isValid).toBe(false);
      expect(validation.errors[field]).toBeTruthy();
    }
    expect(validateSchdInputs({ ...SCHD_DEFAULT_INPUTS, years: 2.5 }).errors.years).toBe(
      'Enter a whole number of years from 1 to 50.',
    );
  });

  it('empty and malformed input return readable errors without NaN or a crash', () => {
    expect(parseSafeNumber('')).toBeNull();
    expect(parseSafeNumber('   ')).toBeNull();
    expect(parseSafeNumber('abc')).toBeNull();
    expect(parseSafeNumber('Infinity')).toBeNull();
    expect(parseSafeNumber('1,00')).toBeNull();

    const parsed = parseSchdForm({ ...SCHD_DEFAULT_FORM_STATE, shares: '' });
    expect(parsed.isValid).toBe(false);
    expect(parsed.inputs).toBeNull();
    expect(parsed.errors.shares).toBe('Enter the number of SCHD shares.');
    expect(Number.isNaN(parsed.errors.shares)).toBe(false);
  });

  it('accepts conventional pasted numbers and percentages safely', () => {
    expect(parseSafeNumber('$1,000.50')).toBe(1000.5);
    expect(parseSafeNumber('5%')).toBe(5);
    expect(parseSafeNumber('.75')).toBe(0.75);
    const parsed = parseSchdForm({
      ...SCHD_DEFAULT_FORM_STATE,
      shares: '1,000',
      pricePerShare: '$34.50',
      annualPriceGrowthPercent: '5%',
    });
    expect(parsed.isValid).toBe(true);
    expect(parsed.inputs?.shares).toBe(1000);
  });

  it('1e9 shares remain finite and format with correct USD grouping', () => {
    const result = calculateSchdProjection({
      ...SCHD_DEFAULT_INPUTS,
      shares: 1e9,
    });
    expectFiniteTree(result);
    expect(result.currentIncome.annual).toBe(1.12e9);
    expect(formatCurrency(result.currentIncome.annual)).toBe('$1,120,000,000.00');
    expect(formatCompactCurrency(result.drip.endingPortfolioValue)).toMatch(/^\$\d/);
    expect(formatCurrency(result.drip.endingPortfolioValue)).not.toMatch(/NaN|Infinity/);
  });

  it('returns Year 0 through Year N and matching final chart endpoints', () => {
    const result = calculateSchdProjection(SCHD_DEFAULT_INPUTS);
    expect(result.yearly.map((point) => point.year)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
    const finalPoint = result.yearly.at(-1)!;
    expect(finalPoint.dripValue).toBeCloseTo(result.drip.endingPortfolioValue, 8);
    expect(finalPoint.nonDripValue).toBeCloseTo(result.nonDrip.endingPortfolioValue, 8);
  });

  it('formatting helpers never expose NaN or Infinity to the UI', () => {
    expect(formatCurrency(Number.NaN)).toBe('$0.00');
    expect(formatCurrency(Number.POSITIVE_INFINITY)).toBe('$0.00');
    expect(formatPercent(0.035)).toBe('3.50%');
    expect(formatPercent(Number.NaN)).toBe('0.00%');
  });
});
