import { describe, expect, it } from 'vitest';
import {
  SINGLE_STOCK_DEFAULT_FORM_STATE,
  SINGLE_STOCK_DEFAULT_INPUTS,
  calculateSingleStockDividend,
  parseSingleStockForm,
} from './single-stock';

describe('single stock dividend engine', () => {
  it('$10,000 at $50 buys 200 shares and $2 DPS pays $400/year, $100/quarter at 4%', () => {
    const result = calculateSingleStockDividend(SINGLE_STOCK_DEFAULT_INPUTS);
    expect(result.sharesBought).toBe(200);
    expect(result.income.annual).toBe(400);
    expect(result.income.quarterly).toBe(100);
    expect(result.income.monthly).toBeCloseTo(33.3333, 4);
    expect(result.yieldPercent).toBeCloseTo(4, 2);
    expect(result.quarterlyDps).toBe(0.5);
  });

  it('calculates $40 annual income per $1,000 invested at the confirmed 4% yield', () => {
    expect(calculateSingleStockDividend(SINGLE_STOCK_DEFAULT_INPUTS).annualIncomePer1000).toBe(40);
  });

  it('price 0 returns the exact validation error and finite direct-engine outputs', () => {
    const parsed = parseSingleStockForm({ ...SINGLE_STOCK_DEFAULT_FORM_STATE, pricePerShare: '0' });
    expect(parsed.isValid).toBe(false);
    expect(parsed.errors.pricePerShare).toBe('Price must be greater than 0');
    const result = calculateSingleStockDividend({ ...SINGLE_STOCK_DEFAULT_INPUTS, pricePerShare: 0 });
    expect(result.sharesBought).toBe(0);
    expect(result.yieldPercent).toBe(0);
    expect(result.income.annual).toBe(0);
    expect(Number.isFinite(result.annualIncomePer1000)).toBe(true);
  });

  it('supports fractional shares, zero investment, and zero DPS safely', () => {
    const fractional = calculateSingleStockDividend({ pricePerShare: 40, annualDps: 1, investment: 100 });
    expect(fractional.sharesBought).toBe(2.5);
    expect(fractional.income.annual).toBe(2.5);
    expect(calculateSingleStockDividend({ ...SINGLE_STOCK_DEFAULT_INPUTS, investment: 0 }).income.annual).toBe(0);
    expect(calculateSingleStockDividend({ ...SINGLE_STOCK_DEFAULT_INPUTS, annualDps: 0 }).yieldPercent).toBe(0);
    expect(parseSingleStockForm({ ...SINGLE_STOCK_DEFAULT_FORM_STATE, annualDps: '' }).errors.annualDps).toBeTruthy();
  });
});
