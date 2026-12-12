import { describe, expect, it } from 'vitest';
import {
  AVERAGE_COST_DEFAULT_FORM_STATE,
  AVERAGE_COST_DEFAULT_INPUTS,
  calculateAverageCost,
  parseAverageCostForm,
} from './average-cost';

describe('average cost engine', () => {
  it('weights default lots to 15 shares, $800 cost, and $53.3333 per share', () => {
    const result = calculateAverageCost(AVERAGE_COST_DEFAULT_INPUTS);
    expect(result.totalShares).toBe(15);
    expect(result.totalCost).toBe(800);
    expect(result.averageCostPerShare).toBeCloseTo(53.333333, 6);
  });

  it('calculates exact $25 unrealized gain and 3.125% return at a $55 current price', () => {
    const result = calculateAverageCost(AVERAGE_COST_DEFAULT_INPUTS);
    expect(result.unrealizedGain).toBe(25);
    expect(result.gainPercent).toBe(3.125);
    expect(result.currentValue).toBe(825);
  });

  it('handles one 7 @ $40 lot and optional blank current price', () => {
    const parsed = parseAverageCostForm({ lotShares0: '7', lotPrice0: '40', currentPrice: '' });
    expect(parsed.isValid).toBe(true);
    const result = calculateAverageCost(parsed.inputs!);
    expect(result.averageCostPerShare).toBe(40);
    expect(result.totalCost).toBe(280);
    expect(result.unrealizedGain).toBeNull();
    expect(result.gainPercent).toBeNull();
  });

  it('reads non-contiguous dynamic row keys after removals', () => {
    const parsed = parseAverageCostForm({ lotShares0: '10', lotPrice0: '50', lotShares2: '5', lotPrice2: '60', currentPrice: '55' });
    expect(parsed.isValid).toBe(true);
    expect(parsed.inputs?.lots).toHaveLength(2);
    expect(calculateAverageCost(parsed.inputs!).totalCost).toBe(800);
  });

  it('rejects zero/negative shares and empty prices inline while direct zero input stays finite', () => {
    expect(parseAverageCostForm({ ...AVERAGE_COST_DEFAULT_FORM_STATE, lotShares0: '0' }).errors.lotShares0).toBeTruthy();
    expect(parseAverageCostForm({ ...AVERAGE_COST_DEFAULT_FORM_STATE, lotShares1: '-2' }).errors.lotShares1).toBeTruthy();
    expect(parseAverageCostForm({ ...AVERAGE_COST_DEFAULT_FORM_STATE, lotPrice0: '' }).errors.lotPrice0).toBeTruthy();
    const zero = calculateAverageCost({ lots: [{ shares: 0, pricePerShare: 50 }], currentPrice: 55 });
    expect(zero.totalShares).toBe(0);
    expect(zero.averageCostPerShare).toBe(0);
    expect(JSON.stringify(zero)).not.toMatch(/NaN|Infinity/);
  });
});
