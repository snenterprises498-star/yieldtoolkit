import { formatNumber } from '../format';
import type { FieldErrors } from '../validation';
import { change, money, parseNumbers, percent, positive, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, dollars, durationText, firstMonth, growMonthly, realReturn } from './shared';

interface Inputs { age: number; savings: number; monthlyAdd: number; spending: number; partTime: number; insurance: number; stopAge: number; pension: number; annualReturn: number; inflation: number; withdrawalRate: number }
interface Result { simple: number; numberAt: (age: number) => number; full: number; months: number | null; fullMonths: number | null; startAge: number; balances: number[]; leftAtStop: number; neededAtStop: number }

const MAX_MONTHS = 60 * 12;
const MEDICARE_AGE = 65;
const RULES = {
  age: wholeYears('your age', 16, 80), savings: money('what you have saved'), monthlyAdd: money('what you save each month', 1e8), spending: positive('your yearly spending', 1e9), partTime: money('your part-time pay', 1e9), insurance: money('your health insurance cost', 1e8),
  stopAge: wholeYears('the age you stop part-time work', 30, 90), pension: money('your Social Security or pension', 1e8), annualReturn: change('a yearly return', 30), inflation: percent('inflation', 0, 20), withdrawalRate: { ...percent('a withdrawal rate', 1, 15), emptyMessage: 'Enter a withdrawal rate.' },
};

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'barista-fire',
  defaults: { age: '35', savings: '200000', monthlyAdd: '2000', spending: '48000', partTime: '24000', insurance: '6000', stopAge: '67', pension: '22000', annualReturn: '7', inflation: '3', withdrawalRate: '4' },
  parse(state) {
    const parsed = parseNumbers(state, RULES);
    const errors: FieldErrors<string> = { ...parsed.errors };
    if (!errors.age && !errors.stopAge && parsed.values.stopAge <= parsed.values.age) errors.stopAge = 'Pick an age later than your age now.';
    const isValid = Object.keys(errors).length === 0;
    return { isValid, errors, inputs: isValid ? parsed.values : null };
  },
  calculate(inputs) {
    const real = realReturn(inputs.annualReturn, inputs.inflation);
    const rate = inputs.withdrawalRate / 100;
    const insuranceYears = (age: number) => Math.max(0, MEDICARE_AGE - age);
    const simple = Math.max(0, inputs.spending - inputs.partTime) / rate;
    const numberAt = (age: number) => Math.max(0, inputs.spending - inputs.partTime) / rate + inputs.insurance * insuranceYears(age);
    const full = inputs.spending / rate;
    const balances = growMonthly(inputs.savings, inputs.monthlyAdd, real, MAX_MONTHS);
    const months = firstMonth(balances, (balance, month) => balance >= numberAt(inputs.age + month / 12));
    const fullMonths = firstMonth(balances, (balance, month) => balance >= full + inputs.insurance * insuranceYears(inputs.age + month / 12));
    const startAge = inputs.age + (months ?? 0) / 12;
    // Part-time years: take the year's gap out first, then grow what is left.
    let left = balances[months ?? 0]!;
    for (let age = startAge; age < inputs.stopAge; age += 1) {
      const part = Math.min(1, inputs.stopAge - age);
      const draw = (inputs.spending - inputs.partTime + (age < MEDICARE_AGE ? inputs.insurance : 0)) * part;
      left = Math.max(0, left - draw) * (1 + real / 100) ** part;
    }
    return { simple, numberAt, full, months, fullMonths, startAge, balances, leftAtStop: left, neededAtStop: Math.max(0, inputs.spending - inputs.pension) / rate };
  },
  createView(inputs, result) {
    const { months, fullMonths } = result;
    const when = months === null ? 'Not within 60 years' : months === 0 ? 'Now' : durationText(months);
    const number = result.numberAt(result.startAge);
    const reachable = months !== null && result.startAge < inputs.stopAge;
    const enough = result.leftAtStop >= result.neededAtStop;
    const lastYear = Math.max(1, Math.ceil((fullMonths ?? months ?? 40 * 12) / 12));
    const years = Array.from({ length: lastYear + 1 }, (_, year) => year);
    return {
      values: {
        'primary-label': 'Your Barista FIRE number', 'primary-value': dollars(number), 'primary-note': months === null ? 'You do not reach it with these savings' : months === 0 ? 'You already have enough to go part-time' : `You reach it in ${when}, at age ${Math.floor(result.startAge)}`,
        full: dollars(result.full), sooner: months !== null && fullMonths !== null ? durationText(fullMonths - months) : 'N/A', gap: dollars(Math.max(0, inputs.spending - inputs.partTime)),
        simple: dollars(result.simple), insurance: dollars(number - result.simple), 'left-at-stop': reachable ? dollars(result.leftAtStop) : 'N/A', 'needed-at-stop': dollars(result.neededAtStop),
        message: !reachable ? 'These savings do not get you to part-time work before the age you plan to stop. Lower the spending, raise the part-time pay or save more each month.'
          : enough ? `When part-time work ends at ${inputs.stopAge}, your savings still cover the rest of your life at a ${formatNumber(inputs.withdrawalRate)}% withdrawal rate.`
            : `When part-time work ends at ${inputs.stopAge}, you would be ${dollars(result.neededAtStop - result.leftAtStop)} short. Work a little longer, save past the Barista number, or spend less.`,
      },
      labels: { 'left-at-stop': `Savings left at ${inputs.stopAge}`, 'needed-at-stop': `Savings you need at ${inputs.stopAge}` },
      states: { message: reachable && enough ? 'good' : 'warning' },
      chart: {
        title: "Your savings against both numbers, in today's dollars", description: `The Barista FIRE number is ${dollars(number)}. Full FIRE needs ${dollars(result.full)} plus health insurance until 65.`, years,
        series: [{ key: 'savings', label: 'Your savings', values: years.map((year) => result.balances[year * 12]!), lineStyle: 'solid', color: 'primary' }, { key: 'barista', label: 'Barista FIRE number', values: years.map((year) => result.numberAt(inputs.age + year)), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('Barista FIRE Calculator', '/barista-fire-calculator/', [
        `Spending ${dollars(inputs.spending)} a year, part-time pay ${dollars(inputs.partTime)}, health insurance ${dollars(inputs.insurance)} a year until 65`, `Barista FIRE number: ${dollars(number)}`, `Time to reach it: ${when}`, `Full FIRE number: ${dollars(result.full)}`,
      ]),
    };
  },
};
