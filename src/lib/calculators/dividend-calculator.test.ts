import { describe, expect, it } from 'vitest';
import {
  calculateDividendProjection,
  DIVIDEND_CALCULATOR_DEFAULT_INPUTS,
  DIVIDEND_CALCULATOR_DEFAULT_FORM_STATE,
  parseDividendCalculatorForm,
} from './dividend-calculator';

const inputs = (overrides: Partial<typeof DIVIDEND_CALCULATOR_DEFAULT_INPUTS> = {}) => ({
  ...DIVIDEND_CALCULATOR_DEFAULT_INPUTS,
  investment: 10_000,
  dividendYieldPercent: 4,
  years: 10,
  dividendGrowthPercent: 0,
  drip: false,
  ...overrides,
});
const cents = (amount: number) => amount.toFixed(2);

describe('generic Dividend Calculator binding cases', () => {
  it('A: flat payout, no DRIP', () => {
    const result = calculateDividendProjection(inputs());
    expect(cents(result.yearOneIncome)).toBe('400.00');
    expect(cents(result.finalYearIncome)).toBe('400.00');
    expect(cents(result.totalDividends)).toBe('4000.00');
    expect(cents(result.endingPortfolioValue)).toBe('10000.00');
  });

  it('B: 5% dividend growth, no DRIP', () => {
    const result = calculateDividendProjection(inputs({ dividendGrowthPercent: 5 }));
    expect(cents(result.yearOneIncome)).toBe('400.00');
    expect(cents(result.finalYearIncome)).toBe('620.53');
    expect(cents(result.totalDividends)).toBe('5031.16');
    expect(cents(result.endingPortfolioValue)).toBe('10000.00');
    expect(result.yieldOnCostPercent.toFixed(4)).toBe('6.2053');
  });

  it('C: flat payout, DRIP on', () => {
    const result = calculateDividendProjection(inputs({ drip: true }));
    expect(cents(result.totalDividends)).toBe('4802.44');
    expect(cents(result.endingPortfolioValue)).toBe('14802.44');
  });

  it('D: 5% dividend growth, DRIP on', () => {
    const result = calculateDividendProjection(inputs({ dividendGrowthPercent: 5, drip: true }));
    expect(cents(result.yearOneIncome)).toBe('400.00');
    expect(cents(result.finalYearIncome)).toBe('954.34');
    expect(cents(result.totalDividends)).toBe('6333.68');
    expect(cents(result.endingPortfolioValue)).toBe('16333.68');
  });

  it('E: 3% dividend growth, DRIP on', () => {
    const result = calculateDividendProjection(inputs({ dividendGrowthPercent: 3, drip: true }));
    expect(cents(result.endingPortfolioValue)).toBe('15656.22');
    expect(cents(result.totalDividends)).toBe('5656.22');
    expect(cents(result.finalYearIncome)).toBe('776.58');
  });
});

describe('Dividend Calculator form parsing', () => {
  it('accepts the default form and DRIP on', () => {
    const parsed = parseDividendCalculatorForm(DIVIDEND_CALCULATOR_DEFAULT_FORM_STATE);
    expect(parsed.isValid).toBe(true);
    expect(parsed.inputs).toEqual(DIVIDEND_CALCULATOR_DEFAULT_INPUTS);
  });

  it('allows zero yield and negative dividend-growth scenarios above -100%', () => {
    const parsed = parseDividendCalculatorForm({ ...DIVIDEND_CALCULATOR_DEFAULT_FORM_STATE, dividendYieldPercent: '0', dividendGrowthPercent: '-10' });
    expect(parsed.isValid).toBe(true);
    expect(parsed.inputs?.dividendYieldPercent).toBe(0);
  });

  it('rejects blank required fields and non-whole holding periods', () => {
    expect(parseDividendCalculatorForm({ ...DIVIDEND_CALCULATOR_DEFAULT_FORM_STATE, investment: '' }).isValid).toBe(false);
    expect(parseDividendCalculatorForm({ ...DIVIDEND_CALCULATOR_DEFAULT_FORM_STATE, years: '1.5' }).errors.years).toBeTruthy();
  });
});
