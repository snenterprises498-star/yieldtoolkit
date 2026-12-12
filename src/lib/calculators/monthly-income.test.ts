import { describe, expect, it } from 'vitest';
import {
  MONTHLY_INCOME_DEFAULT_FORM_STATE,
  MONTHLY_INCOME_DEFAULT_INPUTS,
  calculateIncomeFromInvestment,
  calculateMonthlyIncome,
  calculateRequiredInvestment,
  parseMonthlyIncomeForm,
} from './monthly-income';

describe('monthly dividend income engine', () => {
  it('$500/month at 4% requires $150,000', () => {
    expect(calculateRequiredInvestment(500, 4)).toBeCloseTo(150000, 2);
    const result = calculateMonthlyIncome(MONTHLY_INCOME_DEFAULT_INPUTS);
    expect(result.requiredInvestment).toBeCloseTo(150000, 2);
    expect(result.annualIncome).toBe(6000);
    expect(result.annualIncomeMultiple).toBe(25);
  });

  it('reverses $150,000 at 4% into $500/month and $6,000/year', () => {
    const income = calculateIncomeFromInvestment(150000, 4);
    expect(income.monthly).toBeCloseTo(500, 2);
    expect(income.annual).toBeCloseTo(6000, 2);
    const result = calculateMonthlyIncome({ ...MONTHLY_INCOME_DEFAULT_INPUTS, mode: 'investment' });
    expect(result.monthlyIncome).toBeCloseTo(500, 2);
    expect(result.annualIncome).toBeCloseTo(6000, 2);
    expect(result.quarterlyIncome).toBeCloseTo(1500, 2);
  });

  it('$1,000/month at 6% requires $200,000', () => {
    expect(calculateRequiredInvestment(1000, 6)).toBeCloseTo(200000, 2);
  });

  it('yield 0 returns the exact inline error and never Infinity or NaN', () => {
    for (const yieldValue of ['0', '-1']) {
      const parsed = parseMonthlyIncomeForm({ ...MONTHLY_INCOME_DEFAULT_FORM_STATE, annualYieldPercent: yieldValue });
      expect(parsed.isValid).toBe(false);
      expect(parsed.inputs).toBeNull();
      expect(parsed.errors.annualYieldPercent).toBe('Yield must be greater than 0');
    }
    const result = calculateMonthlyIncome({ ...MONTHLY_INCOME_DEFAULT_INPUTS, annualYieldPercent: 0 });
    Object.values(result).forEach((value) => {
      if (typeof value === 'number') expect(Number.isFinite(value)).toBe(true);
    });
    expect(result.requiredInvestment).toBe(0);
  });

  it('supports both form modes and allows a zero goal or zero investment safely', () => {
    const target = parseMonthlyIncomeForm(MONTHLY_INCOME_DEFAULT_FORM_STATE);
    const investment = parseMonthlyIncomeForm({ ...MONTHLY_INCOME_DEFAULT_FORM_STATE, useInvestmentMode: true });
    expect(target.inputs?.mode).toBe('target');
    expect(investment.inputs?.mode).toBe('investment');
    expect(calculateMonthlyIncome({ ...MONTHLY_INCOME_DEFAULT_INPUTS, targetMonthly: 0 }).requiredInvestment).toBe(0);
    expect(calculateMonthlyIncome({ ...MONTHLY_INCOME_DEFAULT_INPUTS, mode: 'investment', investment: 0 }).monthlyIncome).toBe(0);
  });
});
