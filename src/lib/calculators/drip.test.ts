import { describe, expect, it } from 'vitest';
import {
  DRIP_DEFAULT_FORM_STATE,
  DRIP_DEFAULT_INPUTS,
  calculateDripProjection,
  parseDripForm,
  type DripInputs,
} from './drip';

const fixedInputs: DripInputs = {
  startMode: 'shares',
  initialShares: 100,
  initialInvestment: 2500,
  pricePerShare: 25,
  annualDps: 1,
  annualPriceGrowthPercent: 0,
  years: 1,
};

describe('generic DRIP calculator engine', () => {
  it('uses current shares each quarter: 104.060401 shares and $2,601.51', () => {
    const result = calculateDripProjection(fixedInputs);
    expect(Math.abs(result.drip.endingShares - 104.060401)).toBeLessThanOrEqual(1e-6);
    expect(Math.abs(result.drip.endingPortfolioValue - 2601.51)).toBeLessThanOrEqual(0.01);
    expect(result.drip.totalDividends).toBeCloseTo(101.510025, 6);
  });

  it('compares against $100 cash + $2,500 stock = $2,600 without DRIP', () => {
    const result = calculateDripProjection(fixedInputs);
    expect(result.nonDrip.totalDividends).toBeCloseTo(100, 2);
    expect(result.nonDrip.endingPortfolioValue).toBeCloseTo(2500, 2);
    expect(result.nonDrip.totalValueIncludingCash).toBeCloseTo(2600, 2);
    expect(result.drip.endingPortfolioValue).toBeGreaterThan(result.nonDrip.totalValueIncludingCash);
    expect(result.extraValueFromDrip).toBeCloseTo(1.510025, 6);
  });

  it('with 0% growth and a $0 payout, DRIP value stays equal to initial principal', () => {
    const result = calculateDripProjection({
      ...DRIP_DEFAULT_INPUTS,
      annualDps: 0,
      annualPriceGrowthPercent: 0,
    });
    expect(result.drip.endingPortfolioValue).toBe(2500);
    expect(result.nonDrip.totalValueIncludingCash).toBe(2500);
    expect(result.drip.endingShares).toBe(100);
    expect(result.extraValueFromDrip).toBe(0);
  });

  it('converts a $2,500 investment at $25 into the same 100-share projection', () => {
    const byShares = calculateDripProjection(DRIP_DEFAULT_INPUTS);
    const byInvestment = calculateDripProjection({ ...DRIP_DEFAULT_INPUTS, startMode: 'investment' });
    expect(byInvestment.initialShares).toBe(100);
    expect(byInvestment.drip.endingPortfolioValue).toBeCloseTo(byShares.drip.endingPortfolioValue, 8);
  });

  it('handles zero shares or investment with finite zero outputs', () => {
    for (const inputs of [
      { ...DRIP_DEFAULT_INPUTS, initialShares: 0 },
      { ...DRIP_DEFAULT_INPUTS, startMode: 'investment' as const, initialInvestment: 0 },
    ]) {
      const result = calculateDripProjection(inputs);
      expect(result.initialShares).toBe(0);
      expect(result.initialInvestment).toBe(0);
      expect(result.drip.endingPortfolioValue).toBe(0);
      expect(result.nonDrip.totalValueIncludingCash).toBe(0);
      expect(result.yearly.every((point) => point.dripValue === 0 && point.nonDripValue === 0)).toBe(true);
    }
  });

  it('rejects negatives and empty active fields without NaN, while ignoring inactive mode input', () => {
    expect(parseDripForm({ ...DRIP_DEFAULT_FORM_STATE, initialShares: '-1' }).errors.initialShares).toBeTruthy();
    expect(parseDripForm({ ...DRIP_DEFAULT_FORM_STATE, initialShares: '' }).errors.initialShares).toBeTruthy();
    const investmentMode = parseDripForm({
      ...DRIP_DEFAULT_FORM_STATE,
      useInvestment: true,
      initialShares: '',
      initialInvestment: '2500',
    });
    expect(investmentMode.isValid).toBe(true);
    expect(investmentMode.inputs?.initialShares).toBe(0);
  });

  it('DPS 0 follows a pure price-growth path with no dividends or extra shares', () => {
    const result = calculateDripProjection({ ...DRIP_DEFAULT_INPUTS, annualDps: 0 });
    expect(result.drip.endingShares).toBe(100);
    expect(result.nonDrip.endingShares).toBe(100);
    expect(result.drip.totalDividends).toBe(0);
    expect(result.nonDrip.totalDividends).toBe(0);
    expect(result.drip.endingPortfolioValue).toBeCloseTo(2500 * 1.05 ** 10, 8);
    expect(result.drip.endingPortfolioValue).toBeCloseTo(result.nonDrip.endingPortfolioValue, 8);
  });
});
