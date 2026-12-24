import { formatNumber } from '../format';
import { change, money, parseNumbers, percent, positive, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, dollars, durationText, firstMonth, growMonthly, realReturn } from './shared';

interface Inputs { spending: number; otherIncome: number; savings: number; monthlyAdd: number; annualReturn: number; inflation: number; withdrawalRate: number; age: number }
interface Result { number: number; months: number | null; real: number; balances: number[]; milestones: (number | null)[] }

const MAX_MONTHS = 70 * 12;
const RULES = {
  spending: positive('your yearly spending', 1e9), otherIncome: money('your other yearly income', 1e9), savings: money('what you have saved'), monthlyAdd: money('what you save each month', 1e8),
  annualReturn: change('a yearly return', 30), inflation: percent('inflation', 0, 20), withdrawalRate: { ...percent('a withdrawal rate', 1, 15), emptyMessage: 'Enter a withdrawal rate.' }, age: wholeYears('your age', 10, 90),
};

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'fire',
  defaults: { spending: '40000', otherIncome: '0', savings: '100000', monthlyAdd: '2500', age: '35', annualReturn: '7', inflation: '3', withdrawalRate: '4' },
  parse(state) {
    const { errors, values, isValid } = parseNumbers(state, RULES);
    return { isValid, errors, inputs: isValid ? values : null };
  },
  calculate(inputs) {
    const number = Math.max(0, inputs.spending - inputs.otherIncome) / (inputs.withdrawalRate / 100);
    const real = realReturn(inputs.annualReturn, inputs.inflation);
    const balances = growMonthly(inputs.savings, inputs.monthlyAdd, real, MAX_MONTHS);
    const reach = (part: number) => firstMonth(balances, (balance) => balance >= number * part);
    return { number, real, balances, months: reach(1), milestones: [0.25, 0.5, 0.75].map(reach) };
  },
  createView(inputs, result) {
    const { months, number } = result;
    const when = (month: number | null) => (month === null ? 'Not reached' : month === 0 ? 'Done' : durationText(month));
    const lastYear = Math.max(1, Math.ceil((months ?? 40 * 12) / 12));
    const years = Array.from({ length: lastYear + 1 }, (_, year) => year);
    return {
      values: {
        'primary-label': 'Your FIRE number', 'primary-value': dollars(number), 'primary-note': `covers ${dollars(inputs.spending - Math.min(inputs.otherIncome, inputs.spending))} a year at a ${formatNumber(inputs.withdrawalRate)}% withdrawal rate`,
        time: months === null ? 'Not within 70 years' : months === 0 ? 'You are there' : durationText(months), age: months === null ? 'N/A' : formatNumber(inputs.age + Math.floor(months / 12), 0),
        progress: `${formatNumber(number > 0 ? Math.min(100, inputs.savings / number * 100) : 100, 1)}%`, multiple: `${formatNumber(100 / inputs.withdrawalRate, 1)}x`,
        'at-25': when(result.milestones[0]!), 'at-50': when(result.milestones[1]!), 'at-75': when(result.milestones[2]!), real: `${formatNumber(result.real, 2)}%`,
        lean: dollars(number * 0.7), fat: dollars(number * 2),
        message: months !== null && months > 0 && inputs.age + months / 12 < 59.5 ? 'You would stop before age 59½, when most 401(k) and IRA withdrawals carry an extra 10% tax. Keep part of your savings in a normal brokerage account.' : '',
      },
      chart: {
        title: "Your savings against your FIRE number, in today's dollars", description: `The target is ${dollars(number)}. ${months === null ? 'These savings do not reach it within 70 years.' : months === 0 ? 'You already have it.' : `You reach it in ${durationText(months)}.`}`, years,
        series: [{ key: 'savings', label: 'Your savings', values: years.map((year) => result.balances[year * 12]!), lineStyle: 'solid', color: 'primary' }, { key: 'target', label: 'FIRE number', values: years.map(() => number), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('FIRE Number Calculator', '/fire-calculator/', [
        `Spending ${dollars(inputs.spending)} a year, saved ${dollars(inputs.savings)}, adding ${dollars(inputs.monthlyAdd)} a month`, `Return ${formatNumber(inputs.annualReturn)}%, inflation ${formatNumber(inputs.inflation)}%, withdrawal rate ${formatNumber(inputs.withdrawalRate)}%`,
        `FIRE number: ${dollars(number)}`, `Time to reach it: ${months === null ? 'not within 70 years' : months === 0 ? 'already there' : durationText(months)}`,
      ]),
    };
  },
};
