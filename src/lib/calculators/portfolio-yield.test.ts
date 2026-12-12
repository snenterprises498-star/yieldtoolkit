import { describe, expect, it } from 'vitest';
import {
  PORTFOLIO_YIELD_DEFAULT_FORM_STATE,
  PORTFOLIO_YIELD_DEFAULT_INPUTS,
  calculatePortfolioYield,
  getYieldBenchmarkPosition,
  parsePortfolioYieldForm,
} from './portfolio-yield';

describe('portfolio dividend yield engine', () => {
  it('$1,200 on $30,000 yields 4.00% and $100/month', () => {
    const result = calculatePortfolioYield(PORTFOLIO_YIELD_DEFAULT_INPUTS);
    expect(Math.abs(result.currentYieldPercent - 4)).toBeLessThanOrEqual(0.01);
    expect(result.monthlyIncome).toBeCloseTo(100, 2);
    expect(result.quarterlyIncome).toBeCloseTo(300, 2);
    expect(result.benchmarkPosition).toBe('within');
  });

  it('uses $35,000 cost basis for 3.4286% yield on cost', () => {
    const result = calculatePortfolioYield(PORTFOLIO_YIELD_DEFAULT_INPUTS);
    expect(result.yieldOnCostPercent).not.toBeNull();
    expect(Math.abs(result.yieldOnCostPercent! - 3.4286)).toBeLessThanOrEqual(0.01);
  });

  it('portfolio value 0 is a readable validation error, never infinite yield', () => {
    const parsed = parsePortfolioYieldForm({ ...PORTFOLIO_YIELD_DEFAULT_FORM_STATE, portfolioValue: '0' });
    expect(parsed.isValid).toBe(false);
    expect(parsed.errors.portfolioValue).toBe('Portfolio value must be greater than 0.');
    const result = calculatePortfolioYield({ ...PORTFOLIO_YIELD_DEFAULT_INPUTS, portfolioValue: 0 });
    expect(result.currentYieldPercent).toBe(0);
    expect(Number.isFinite(result.currentYieldPercent)).toBe(true);
  });

  it('cost basis is optional, but a supplied zero/negative basis is rejected', () => {
    const blank = parsePortfolioYieldForm({ ...PORTFOLIO_YIELD_DEFAULT_FORM_STATE, costBasis: '' });
    expect(blank.isValid).toBe(true);
    expect(blank.inputs?.costBasis).toBeNull();
    expect(calculatePortfolioYield(blank.inputs!).yieldOnCostPercent).toBeNull();
    expect(parsePortfolioYieldForm({ ...PORTFOLIO_YIELD_DEFAULT_FORM_STATE, costBasis: '0' }).errors.costBasis).toBeTruthy();
  });

  it('optional months held adds a separate annualized pace and benchmark boundaries work', () => {
    const parsed = parsePortfolioYieldForm({ ...PORTFOLIO_YIELD_DEFAULT_FORM_STATE, monthsHeld: '6' });
    expect(parsed.isValid).toBe(true);
    const result = calculatePortfolioYield(parsed.inputs!);
    expect(result.currentYieldPercent).toBe(4);
    expect(result.holdingPeriod?.monthlyAverage).toBe(200);
    expect(result.holdingPeriod?.annualizedYieldPercent).toBe(8);
    expect(getYieldBenchmarkPosition(2.99)).toBe('below');
    expect(getYieldBenchmarkPosition(3)).toBe('within');
    expect(getYieldBenchmarkPosition(4)).toBe('within');
    expect(getYieldBenchmarkPosition(4.01)).toBe('above');
  });
});
