import { describe, expect, it } from 'vitest';
import type { CalculatorDefinition, FormState } from './fields';
import { calculator as drip } from './drip';
import { calculator as dividend } from './dividend';
import { calculator as monthlyIncome } from './monthly-income';
import { calculator as liveOff } from './live-off-dividends';
import { calculator as portfolio } from './portfolio-yield';
import { calculator as stockDividend } from './stock-dividend';
import { calculator as dividendGrowth } from './dividend-growth';
import { calculator as yieldOnCost } from './yield-on-cost';
import { calculator as dca } from './dca';
import { calculator as compound } from './compound-interest';
import { calculator as averageCost } from './average-cost';
import { calculator as stockSplit } from './stock-split';
import { calculator as stockProfit } from './stock-profit';
import { calculator as realReturn } from './real-return';
import { calculator as fire } from './fire';
import { calculator as coast } from './coast-fire';
import { calculator as barista } from './barista-fire';
import { calculator as fat } from './fat-fire';
import { calculator as withdrawal } from './safe-withdrawal';
import { calculator as retirement401k, limitAt } from './401k';
import { calculator as trump } from './trump-account';
import { fundCalculator } from './fund';

const fund = fundCalculator({ ticker: 'SCHD', pathname: '/schd-dividend-calculator/', paymentsPerYear: 4, defaults: {
  startWith: 'amount', amount: '10000', shares: '100', monthlyAdd: '0', price: '34.52', annualDps: '1.0557', priceGrowth: '5', dividendGrowth: '5', years: '10', tax: '0',
} });
const all: CalculatorDefinition<any, any>[] = [fund, drip, dividend, monthlyIncome, liveOff, portfolio, stockDividend, dividendGrowth, yieldOnCost, dca, compound, averageCost, stockSplit, stockProfit, realReturn, fire, coast, barista, fat, withdrawal, retirement401k, trump];

function run<I, R>(calculator: CalculatorDefinition<I, R>, changes: FormState = {}) {
  const parsed = calculator.parse({ ...calculator.defaults, ...changes });
  expect(parsed.errors).toEqual({});
  const result = calculator.calculate(parsed.inputs!);
  return { inputs: parsed.inputs!, result, view: calculator.createView(parsed.inputs!, result) };
}
const errorsOf = (calculator: CalculatorDefinition<any, any>, changes: FormState) => calculator.parse({ ...calculator.defaults, ...changes }).errors;
/** Payments at the end of each period. */
const annuity = (payment: number, rate: number, periods: number) => payment * (((1 + rate) ** periods - 1) / rate);

describe.each(all.map((calculator) => [calculator.toolId, calculator] as const))('%s', (_, calculator) => {
  const check = (changes: FormState) => {
    const parsed = calculator.parse({ ...calculator.defaults, ...changes });
    if (!parsed.isValid) return;
    const view = calculator.createView(parsed.inputs, calculator.calculate(parsed.inputs));
    const text = [...Object.values(view.values), ...Object.values(view.labels ?? {}), view.copyText, view.chart?.description ?? ''].join(' ');
    expect(text).not.toMatch(/NaN|Infinity|undefined|null|\$-|\b1 years\b/);
    expect(view.chart?.series.every((series) => series.values.length === view.chart!.years.length && series.values.every(Number.isFinite)) ?? true).toBe(true);
  };

  it('starts with values that pass its own checks', () => {
    run(calculator);
    check({});
  });
  it('never shows a broken number, whatever single field is changed', () => {
    for (const [field, start] of Object.entries(calculator.defaults)) {
      if (typeof start === 'boolean') { check({ [field]: !start }); continue; }
      for (const value of ['', '0', '1', '0.0001', '-10', '-50', '100', '99999999', 'abc', '17', '66']) check({ [field]: value });
    }
  });
  it('rejects empty and non-numeric input with a message', () => {
    const number = Object.entries(calculator.defaults).find(([, value]) => typeof value === 'string' && Number(value) > 0)![0];
    expect(Object.values(errorsOf(calculator, { [number]: 'abc' })).every(Boolean)).toBe(true);
  });
});

describe('dividend income', () => {
  it('SCHD: income uses the last four payouts added up', () => {
    const { view, inputs } = run(fund);
    expect(inputs.shares).toBeCloseTo(10000 / 34.52, 8);
    expect(view.values['primary-value']).toBe('$25.49');
    expect(view.values.annual).toBe('$305.82');
  });
  it('DRIP: 100 shares at $25 paying $1, 5% price growth, flat dividend', () => {
    const { result } = run(drip, { dividendGrowth: '0' });
    let shares = 100;
    for (let quarter = 1; quarter <= 40; quarter += 1) shares += shares * 0.25 / (25 * 1.05 ** (quarter / 4));
    expect(result.end.reinvest.shares).toBeCloseTo(shares, 8);
    expect(result.end.cash.dividendsTotal).toBeCloseTo(1000, 8);
  });
  it('DRIP: a falling price is allowed, and says when cash wins', () => {
    const { result, view } = run(drip, { priceGrowth: '-6', dividendGrowth: '-6' });
    expect(result.end.price).toBeCloseTo(25 * 0.94 ** 10, 8);
    expect(view.values.message).toContain('Taking the cash comes out ahead');
  });
  it('year 10 means money received during year 10, in every tool', () => {
    const shared = { years: '10', dividendGrowth: '6', tax: '0', monthlyAdd: '0' };
    const expected = 400 * 1.06 ** 9;
    expect(run(dividend, { ...shared, amount: '10000', yieldPercent: '4', drip: false }).result.end.cash.dividendsThisYear).toBeCloseTo(expected, 6);
    expect(run(drip, { ...shared, shares: '400', annualDps: '1' }).result.end.cash.dividendsThisYear).toBeCloseTo(expected, 6);
    expect(run(dividendGrowth, { dps: '4', growth: '6', years: '10', shares: '100' }).view.values['primary-value']).toBe('$675.79');
  });
  it('monthly additions and tax', () => {
    const { result } = run(dividend, { yieldPercent: '0', priceGrowth: '0', monthlyAdd: '100' });
    expect(result.end.cash.value).toBeCloseTo(22000, 6);
    expect(run(dividend, { drip: false, dividendGrowth: '0', tax: '25' }).result.end.cash.dividendsTotal).toBeCloseTo(3000, 6);
  });
  it('monthly income in both directions', () => {
    expect(run(monthlyIncome).result.amount).toBeCloseTo(300000, 6);
    expect(run(monthlyIncome, { mode: 'amount', amount: '300000' }).view.values['primary-value']).toBe('$1,000.00');
    expect(run(monthlyIncome, { tax: '20' }).result.amount).toBeCloseTo(375000, 6);
  });
  it('live off dividends: (4,000 - 1,000) x 12, 15% tax, 3.5% yield', () => {
    expect(run(liveOff, { otherIncome: '1000' }).result.needed).toBeCloseTo(36000 / 0.85 / 0.035, 6);
    expect(run(liveOff, { portfolio: '5000000' }).view.values.time).toBe('You are there');
  });
  it('portfolio: adds the rows, and needs every cost for yield on cost', () => {
    const { view } = run(portfolio);
    expect(view.values['primary-value']).toBe('4.00%');
    expect(view.values['yield-on-cost']).toBe('3.43%');
    expect(run(portfolio, { cost1: '' }).view.values['yield-on-cost']).toBe('Add every cost');
    expect(errorsOf(portfolio, { value1: '' })).toHaveProperty('value1');
  });
  it('stock dividend: a quarterly payout becomes a yearly one', () => {
    expect(run(stockDividend).view.values).toMatchObject({ yield: '4.00%', 'primary-value': '$400.00', payment: '$100.00' });
    expect(run(stockDividend, { payout: '0.1', perYear: '12' }).result.annualDps).toBeCloseTo(1.2, 10);
  });
  it('dividend growth from two payouts', () => {
    expect(run(dividendGrowth, { mode: 'rate' }).result.rate).toBeCloseTo((1.0557 / 0.4194) ** 0.1 - 1, 12);
  });
  it('yield on cost', () => {
    const { view } = run(yieldOnCost);
    expect(view.values['primary-value']).toBe('4.80%');
    expect(view.values.market).toBe('3.00%');
    expect(run(yieldOnCost).result.at(10)).toBeCloseTo(0.048 * 1.06 ** 10, 12);
  });
});

describe('growth and trading', () => {
  it('DCA: a 7% year is 7% however often you invest', () => {
    expect(run(dca).result.yearly.at(-1)!.value).toBeCloseTo(annuity(500, 1.07 ** (1 / 12) - 1, 240), 4);
    expect(run(dca, { amount: '0', start: '1000', perYear: '52', years: '1' }).result.yearly.at(-1)!.value).toBeCloseTo(1070, 8);
    expect(run(dca, { annualReturn: '-10' }).view.labels!.gain).toBe('Loss');
  });
  it('compound interest: bank-style compounding, deposits monthly', () => {
    expect(run(compound, { monthlyAdd: '0', rate: '12', years: '1' }).view.values['primary-value']).toBe('$11,268.25');
    expect(run(compound, { principal: '0', monthlyAdd: '100', rate: '0', years: '2' }).view.values['primary-value']).toBe('$2,400.00');
    expect(run(compound, { principal: '0', monthlyAdd: '500', rate: '10', perYear: '1', years: '1' }).result.balances.at(-1)!).toBeGreaterThan(6000);
  });
  it('average down: shares needed really give the target average', () => {
    const { result } = run(averageCost);
    expect(result.average).toBeCloseTo(7000 / 150, 10);
    expect(result.toBuy).toBeCloseTo(100, 8);
    expect((7000 + 100 * 35) / 250).toBe(42);
    expect(run(averageCost, { target: '30' }).view.values.message).toContain('cannot bring your average down');
    expect(run(averageCost, { currentPrice: '', target: '' }).view.rowVisibility!['to-buy']).toBe(false);
    expect(run(averageCost, { fees: '15' }).result.average).toBeCloseTo(7015 / 150, 10);
  });
  it('splits keep value and total cost', () => {
    expect(run(stockSplit).view.values).toMatchObject({ 'primary-value': '15', price: '$20.00', cash: '$10.00', 'cost-before': '$4.00', 'cost-after': '$40.00', 'value-after': '$310.00' });
    expect(run(stockSplit, { newShares: '3', oldShares: '1', shares: '10', price: '90', cost: '300' }).view.values).toMatchObject({ 'primary-value': '30', price: '$30.00', 'cost-after': '$10.00' });
    expect(run(stockSplit, { leftover: 'up' }).result.held).toBe(16);
    expect(run(stockSplit, { leftover: 'keep' }).result.held).toBeCloseTo(15.5, 10);
    expect(run(stockSplit, { shares: '5' }).view.values.message).toContain('paid out in cash');
  });
  it('stock profit with fees, dividends and dates', () => {
    const { view } = run(stockProfit);
    expect(view.values).toMatchObject({ 'primary-value': '$1,500.00', total: '50.00%', yearly: '22.47%' });
    expect(run(stockProfit, { fees: '100', dividends: '50' }).result.profit).toBeCloseTo(1450, 8);
    expect(run(stockProfit, { held: 'dates' }).inputs.years).toBeCloseTo(2, 2);
    expect(errorsOf(stockProfit, { held: 'dates', sellDate: '2020-01-01' })).toHaveProperty('sellDate');
    expect(run(stockProfit, { years: '0.5' }).view.values.yearly).toBe('Under a year');
    expect(run(stockProfit, { sell: '20' }).view.values['primary-label']).toBe('Loss');
  });
  it('real return uses the exact formula', () => {
    expect(run(realReturn).result.real).toBeCloseTo((1.08 / 1.03 - 1) * 100, 10);
  });
});

describe('financial independence', () => {
  const real = 1.07 / 1.03;
  it('FIRE: number, and time with inflation taken off', () => {
    const { result } = run(fire);
    expect(result.number).toBeCloseTo(1_000_000, 6);
    const rate = real ** (1 / 12) - 1;
    const at = (months: number) => 100000 * real ** (months / 12) + annuity(2500, rate, months);
    expect(at(result.months!)).toBeGreaterThanOrEqual(1_000_000);
    expect(at(result.months! - 1)).toBeLessThan(1_000_000);
    expect(run(fire, { otherIncome: '20000' }).result.number).toBeCloseTo(500_000, 6);
    expect(run(fire, { savings: '0', monthlyAdd: '0' }).view.values.time).toBe('Not within 70 years');
  });
  it('Coast FIRE: discounts the target back to today', () => {
    const { result } = run(coast, { income: '0' });
    expect(result.target).toBeCloseTo(1_500_000, 6);
    expect(result.coastNow).toBeCloseTo(1_500_000 / real ** 30, 4);
    expect(run(coast, { savings: '900000' }).result.months).toBe(0);
    expect(errorsOf(coast, { retireAge: '35' })).toHaveProperty('retireAge');
  });
  it('Coast FIRE: a pension that starts later still has to be bridged', () => {
    const { result } = run(coast, { income: '24000', incomeAge: '67' });
    expect(result.target).toBeCloseTo(36000 / 0.04 + 24000 + 24000 / real, 4);
    expect(run(coast, { income: '24000', incomeAge: '65' }).result.target).toBeCloseTo(900_000, 6);
  });
  it('Coast FIRE: a couple adds both savings and uses each start age', () => {
    const { inputs, result } = run(coast, { planFor: 'couple', income: '24000', incomeAge: '65', partnerIncome: '12000', partnerAge: '33', partnerIncomeAge: '65' });
    expect(inputs.savings).toBe(200000);
    expect(result.target).toBeCloseTo(24000 / 0.04 + 12000 + 12000 / real, 4);
  });
  it('Barista FIRE: gap over the withdrawal rate, plus insurance until 65', () => {
    const { result } = run(barista);
    expect(result.simple).toBeCloseTo(600_000, 6);
    expect(result.numberAt(45)).toBeCloseTo(720_000, 6);
    expect(result.numberAt(65)).toBeCloseTo(600_000, 6);
    expect(result.months!).toBeLessThan(result.fullMonths!);
    expect(run(barista, { partTime: '60000', insurance: '0' }).result.months).toBe(0);
  });
  it('Fat FIRE: spending before tax, and the years before 59½', () => {
    const { result, inputs } = run(fat);
    expect(result.number).toBeCloseTo(150000 / 0.8 / 0.035, 4);
    expect(result.bridgeYears).toBeCloseTo(59.5 - inputs.age - result.months! / 12, 10);
    expect(run(fat, { age: '62' }).view.rowVisibility!['bridge-years']).toBe(false);
  });
  it('withdrawals: start of year is harder than end of year', () => {
    const flat = run(withdrawal, { annualReturn: '0', inflation: '0', rate: '10', years: '10' });
    expect(flat.result.runsOut).toBeNull();
    expect(flat.result.balances.at(-1)!).toBeCloseTo(0, 6);
    expect(run(withdrawal, { annualReturn: '0', inflation: '0', rate: '10', years: '11' }).result.runsOut).toBe(11);
    const start = run(withdrawal, { annualReturn: '7', inflation: '2.5' });
    const end = run(withdrawal, { annualReturn: '7', inflation: '2.5', timing: 'end' });
    expect(start.result.balances.at(-1)! / 1e6).toBeCloseTo(2.37, 2);
    expect(end.result.balances.at(-1)! / 1e6).toBeCloseTo(2.71, 2);
    expect(run(withdrawal, { crash: '30' }).result.highestRate).toBeLessThan(run(withdrawal).result.highestRate);
  });
  it('withdrawals: the highest rate lasts, a little more does not', () => {
    const { result } = run(withdrawal);
    expect(run(withdrawal, { rate: String(result.highestRate - 0.001) }).result.runsOut).toBeNull();
    expect(run(withdrawal, { rate: String(result.highestRate + 0.01) }).result.runsOut).toBe(30);
  });
  it('401(k): match, IRS limit by age, one simple year', () => {
    const { result } = run(retirement401k, { retireAge: '31', annualReturn: '0' });
    expect(result.years.at(-1)!.balance).toBeCloseTo(50000 + 8000 + 4000, 6);
    expect([49, 50, 60, 63, 64].map(limitAt)).toEqual([25500, 34000, 37250, 37250, 34000]);
    expect(run(retirement401k, { contribution: '50' }).result.own).toBe(25500);
    expect(run(retirement401k, { contribution: '3' }).result.missed).toBeCloseTo(1600, 6);
    expect(run(retirement401k, { matchRate: '50', matchUpTo: '6' }).result.match).toBeCloseTo(2400, 6);
  });
  it('Trump Account: $1,000, 17 years left for a child born in 2026, $5,000 limit', () => {
    const { result } = run(trump);
    expect(result.years).toBe(17);
    expect(result.at18).toBeCloseTo(1000 * 1.07 ** 17 + annuity(100, 1.07 ** (1 / 12) - 1, 204), 4);
    expect(run(trump, { birthYear: '2020' }).result.seeded).toBe(false);
    expect(run(trump, { birthYear: '2028' }).result.years).toBe(18);
    expect(errorsOf(trump, { monthly: '420' })).toHaveProperty('monthly');
    expect(errorsOf(trump, { employer: '2600' })).toHaveProperty('employer');
  });
});
