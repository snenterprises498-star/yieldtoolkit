import { describe, expect, it } from 'vitest';
import {
  SAFE_WITHDRAWAL_DEFAULT_FORM_STATE,
  SAFE_WITHDRAWAL_DEFAULT_INPUTS,
  calculateSafeWithdrawal,
  parseSafeWithdrawalForm,
} from './safe-withdrawal';

describe('safe withdrawal rate engine', () => {
  it('calculates $40,000 initial annual income and $3,333.33 monthly', () => {
    const result = calculateSafeWithdrawal(SAFE_WITHDRAWAL_DEFAULT_INPUTS);
    expect(result.yearlyIncome).toBe(40000);
    expect(Math.abs(result.monthlyIncome - 3333.33)).toBeLessThanOrEqual(0.01);
    expect(result.yearly).toHaveLength(30);
  });

  it('grows the Year-2 nominal withdrawal to exactly $41,000 after crediting Year-1 return', () => {
    const result = calculateSafeWithdrawal(SAFE_WITHDRAWAL_DEFAULT_INPUTS);
    expect(result.yearly[0]?.endingBalance).toBeCloseTo(1030000, 6);
    expect(result.yearly[1]?.withdrawal).toBe(41000);
    expect(result.yearly[1]?.endingBalance).toBeCloseTo(1061100, 6);
  });

  it('does not deplete the default corpus over 30 years', () => {
    const result = calculateSafeWithdrawal(SAFE_WITHDRAWAL_DEFAULT_INPUTS);
    expect(result.lastsFullHorizon).toBe(true);
    expect(result.depletionYear).toBeNull();
    expect(result.finalBalance).toBeGreaterThan(0);
    expect(result.finalBalance).toBeCloseTo(2710310.63, 2);
    expect(result.finalWithdrawal).toBeCloseTo(81856.30, 2);
  });

  it('flags a 100% withdrawal rate as depleted in Year 2', () => {
    const result = calculateSafeWithdrawal({ ...SAFE_WITHDRAWAL_DEFAULT_INPUTS, withdrawalRatePercent: 100 });
    expect(result.lastsFullHorizon).toBe(false);
    expect(result.depletionYear).toBe(2);
    expect(result.finalBalance).toBe(0);
    expect(result.yearly.slice(1).every((year) => year.depleted && year.endingBalance === 0)).toBe(true);
  });

  it('rejects zero withdrawal and invalid returns but permits a finite negative-return stress test', () => {
    expect(parseSafeWithdrawalForm({ ...SAFE_WITHDRAWAL_DEFAULT_FORM_STATE, withdrawalRatePercent: '0' }).errors.withdrawalRatePercent).toBeTruthy();
    expect(parseSafeWithdrawalForm({ ...SAFE_WITHDRAWAL_DEFAULT_FORM_STATE, annualReturnPercent: '' }).errors.annualReturnPercent).toBeTruthy();
    expect(parseSafeWithdrawalForm({ ...SAFE_WITHDRAWAL_DEFAULT_FORM_STATE, annualReturnPercent: '-100' }).errors.annualReturnPercent).toBeTruthy();
    const stress = parseSafeWithdrawalForm({ ...SAFE_WITHDRAWAL_DEFAULT_FORM_STATE, annualReturnPercent: '-5' });
    expect(stress.isValid).toBe(true);
    expect(JSON.stringify(calculateSafeWithdrawal(stress.inputs!))).not.toMatch(/NaN|Infinity/);
  });
});
