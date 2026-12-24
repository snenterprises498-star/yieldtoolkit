import { formatNumber } from '../format';
import { change, money, parseNumbers, percent, positive, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, dollars, durationText, growMonthly, realReturn, yearsText } from './shared';

interface Inputs { age: number; spending: number; tax: number; otherIncome: number; brokerage: number; brokerageAdd: number; retirement: number; retirementAdd: number; annualReturn: number; inflation: number; withdrawalRate: number }
interface Result { number: number; beforeTax: number; months: number | null; brokerage: number[]; retirement: number[]; bridgeYears: number; bridgeNeed: number; bridgeHave: number }

const MAX_MONTHS = 60 * 12;
const OPEN_AGE = 59.5;
const RULES = {
  age: wholeYears('your age', 16, 80), spending: positive('your yearly spending', 1e9), tax: percent('a tax rate', 0, 60), otherIncome: money('your other yearly income', 1e9),
  brokerage: money('your brokerage balance'), brokerageAdd: money('your monthly brokerage savings', 1e8), retirement: money('your 401(k) and IRA balance'), retirementAdd: money('your monthly 401(k) and IRA savings', 1e8),
  annualReturn: change('a yearly return', 30), inflation: percent('inflation', 0, 20), withdrawalRate: { ...percent('a withdrawal rate', 1, 15), emptyMessage: 'Enter a withdrawal rate.' },
};

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'fat-fire',
  defaults: { age: '38', spending: '150000', tax: '20', otherIncome: '0', brokerage: '600000', brokerageAdd: '7000', retirement: '500000', retirementAdd: '3000', annualReturn: '7', inflation: '3', withdrawalRate: '3.5' },
  parse(state) {
    const { errors, values, isValid } = parseNumbers(state, RULES);
    return { isValid, errors, inputs: isValid ? values : null };
  },
  calculate(inputs) {
    const real = realReturn(inputs.annualReturn, inputs.inflation);
    const beforeTax = Math.max(0, inputs.spending - inputs.otherIncome) / (1 - inputs.tax / 100);
    const number = beforeTax / (inputs.withdrawalRate / 100);
    const brokerage = growMonthly(inputs.brokerage, inputs.brokerageAdd, real, MAX_MONTHS);
    const retirement = growMonthly(inputs.retirement, inputs.retirementAdd, real, MAX_MONTHS);
    const month = brokerage.findIndex((value, index) => value + retirement[index]! >= number);
    const months = month === -1 ? null : month;
    const bridgeYears = months === null ? 0 : Math.max(0, OPEN_AGE - inputs.age - months / 12);
    // Cost of the bridge years, each withdrawal discounted because the rest stays invested.
    let bridgeNeed = 0;
    for (let year = 0; year < bridgeYears; year += 1) bridgeNeed += beforeTax * Math.min(1, bridgeYears - year) / (1 + real / 100) ** year;
    return { number, beforeTax, months, brokerage, retirement, bridgeYears, bridgeNeed, bridgeHave: brokerage[months ?? 0]! };
  },
  createView(inputs, result) {
    const { months, number } = result;
    const when = months === null ? 'Not within 60 years' : months === 0 ? 'You are there' : durationText(months);
    const lastYear = Math.max(1, Math.ceil((months ?? 40 * 12) / 12));
    const years = Array.from({ length: lastYear + 1 }, (_, year) => year);
    const bridge = result.bridgeYears > 0;
    const covered = result.bridgeHave >= result.bridgeNeed;
    return {
      values: {
        'primary-label': 'Your Fat FIRE number', 'primary-value': dollars(number), 'primary-note': `pays ${dollars(result.beforeTax)} a year before tax at a ${formatNumber(inputs.withdrawalRate)}% withdrawal rate`,
        time: when, age: months === null ? 'N/A' : formatNumber(inputs.age + Math.floor(months / 12), 0), progress: `${formatNumber(number > 0 ? Math.min(100, (inputs.brokerage + inputs.retirement) / number * 100) : 100, 1)}%`,
        tax: dollars(result.beforeTax - Math.max(0, inputs.spending - inputs.otherIncome)), 'bridge-years': yearsText(Math.round(result.bridgeYears * 10) / 10), 'bridge-need': dollars(result.bridgeNeed), 'bridge-have': dollars(result.bridgeHave),
        message: !bridge ? '' : covered ? 'Your brokerage account can carry you to 59½, when 401(k) and IRA money opens up without the extra 10% tax.' : `Your brokerage account would run ${dollars(result.bridgeNeed - result.bridgeHave)} short before 59½. Send more of your monthly savings there, or read about 72(t) payments and Roth conversions.`,
      },
      states: { message: covered ? 'good' : 'warning' },
      rowVisibility: { tax: inputs.tax > 0, 'bridge-years': bridge, 'bridge-need': bridge, 'bridge-have': bridge },
      chart: {
        title: "Your savings against your Fat FIRE number, in today's dollars", description: `The target is ${dollars(number)}. Time to reach it: ${when.toLowerCase()}.`, years,
        series: [{ key: 'savings', label: 'All your savings', values: years.map((year) => result.brokerage[year * 12]! + result.retirement[year * 12]!), lineStyle: 'solid', color: 'primary' }, { key: 'target', label: 'Fat FIRE number', values: years.map(() => number), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('Fat FIRE Calculator', '/fat-fire-calculator/', [`Spending ${dollars(inputs.spending)} a year after ${formatNumber(inputs.tax)}% tax, ${formatNumber(inputs.withdrawalRate)}% withdrawal rate`, `Fat FIRE number: ${dollars(number)}`, `Time to reach it: ${when}`]),
    };
  },
};
