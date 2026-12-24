import { formatNumber } from '../format';
import type { FieldErrors } from '../validation';
import { change, money, parseNumbers, percent, positive, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, dollars, durationText, growMonthly, realReturn, yearsText } from './shared';

interface Income { yearly: number; startsInYears: number }
interface Inputs { age: number; retireAge: number; savings: number; monthlyAdd: number; spending: number; incomes: Income[]; annualReturn: number; inflation: number; withdrawalRate: number; couple: boolean }
interface Result { target: number; coastNow: number; real: number; months: number | null; balances: number[]; atRetirement: number; years: number }

const RULES = {
  age: wholeYears('your age', 16, 85), retireAge: wholeYears('your retirement age', 30, 90), savings: money('what you have saved'), monthlyAdd: money('what you save each month', 1e8), spending: positive('your yearly spending in retirement', 1e9),
  income: money('your Social Security or pension', 1e8), incomeAge: wholeYears('the age it starts', 50, 80),
  partnerAge: wholeYears("your partner's age", 16, 85), partnerSavings: money("your partner's savings"), partnerIncome: money("your partner's Social Security or pension", 1e8), partnerIncomeAge: wholeYears('the age it starts', 50, 80),
  annualReturn: change('a yearly return', 30), inflation: percent('inflation', 0, 20), withdrawalRate: { ...percent('a withdrawal rate', 1, 15), emptyMessage: 'Enter a withdrawal rate.' },
};
const PARTNER = ['partnerAge', 'partnerSavings', 'partnerIncome', 'partnerIncomeAge'] as const;

/**
 * Money needed on the retirement date. Savings cover all spending until each pension starts, then
 * the rest: (spending − pensions) ÷ withdrawal rate, plus the pension amounts for the years before they start.
 */
export function neededAtRetirement(inputs: Pick<Inputs, 'spending' | 'withdrawalRate' | 'incomes'>, yearsToRetire: number, real: number): number {
  const pensions = Math.min(inputs.spending, inputs.incomes.reduce((total, income) => total + income.yearly, 0));
  const bridge = inputs.incomes.reduce((total, income) => {
    const wait = Math.max(0, income.startsInYears - yearsToRetire);
    let value = 0;
    for (let year = 0; year < wait; year += 1) value += income.yearly / (1 + real / 100) ** year;
    return total + value;
  }, 0);
  return (inputs.spending - pensions) / (inputs.withdrawalRate / 100) + bridge;
}

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'coast-fire',
  defaults: {
    age: '35', retireAge: '65', savings: '150000', monthlyAdd: '1500', spending: '60000', income: '24000', incomeAge: '67', planFor: 'one',
    partnerAge: '35', partnerSavings: '50000', partnerIncome: '0', partnerIncomeAge: '67', annualReturn: '7', inflation: '3', withdrawalRate: '4',
  },
  parse(state) {
    const couple = state.planFor === 'couple';
    const parsed = parseNumbers(state, RULES, couple ? [] : [...PARTNER]);
    const errors: FieldErrors<string> = { ...parsed.errors };
    const v = parsed.values;
    if (!errors.age && !errors.retireAge && v.retireAge <= v.age) errors.retireAge = 'Pick an age later than your age now.';
    const isValid = Object.keys(errors).length === 0;
    return { isValid, errors, inputs: isValid ? {
      age: v.age, retireAge: v.retireAge, savings: v.savings + (couple ? v.partnerSavings : 0), monthlyAdd: v.monthlyAdd, spending: v.spending, couple,
      incomes: [{ yearly: v.income, startsInYears: v.incomeAge - v.age }, ...(couple ? [{ yearly: v.partnerIncome, startsInYears: v.partnerIncomeAge - v.partnerAge }] : [])],
      annualReturn: v.annualReturn, inflation: v.inflation, withdrawalRate: v.withdrawalRate,
    } : null };
  },
  calculate(inputs) {
    const years = inputs.retireAge - inputs.age;
    const real = realReturn(inputs.annualReturn, inputs.inflation);
    const target = neededAtRetirement(inputs, years, real);
    const balances = growMonthly(inputs.savings, inputs.monthlyAdd, real, years * 12);
    const growth = 1 + real / 100;
    const month = balances.findIndex((balance, index) => balance >= target / growth ** (years - index / 12) - 1e-6);
    return { target, real, years, balances, coastNow: target / growth ** years, months: month === -1 ? null : month, atRetirement: inputs.savings * growth ** years };
  },
  createView(inputs, result) {
    const { target, coastNow, months } = result;
    const growth = 1 + result.real / 100;
    const ages = Array.from({ length: result.years + 1 }, (_, year) => inputs.age + year);
    const done = months === 0;
    const early = inputs.retireAge < 60;
    return {
      values: {
        'primary-label': `Your Coast FIRE number at age ${inputs.age}`, 'primary-value': dollars(coastNow),
        'primary-note': done ? 'You have passed it. You could stop adding money for retirement.' : `You have ${dollars(inputs.savings)}, so you are ${dollars(coastNow - inputs.savings)} short`,
        target: dollars(target), 'coast-age': months === null ? 'Not before retirement' : done ? 'Now' : formatNumber(inputs.age + Math.floor(months / 12), 0), time: months === null ? 'Not before retirement' : done ? 'Reached' : durationText(months),
        'if-stop': dollars(result.atRetirement), progress: `${formatNumber(coastNow > 0 ? Math.min(100, inputs.savings / coastNow * 100) : 100, 1)}%`, real: `${formatNumber(result.real, 2)}%`,
        message: early ? `Retiring at ${inputs.retireAge} means some years before 59½, when most 401(k) and IRA withdrawals carry an extra 10% tax. Hold enough outside those accounts to cover the gap.` : '',
      },
      labels: { target: `Needed at ${inputs.retireAge}, in today's dollars`, 'if-stop': `Savings at ${inputs.retireAge} if you stop adding now` },
      states: { message: early ? 'warning' : '' },
      fieldVisibility: Object.fromEntries(PARTNER.map((field) => [field, inputs.couple])),
      chart: {
        title: 'Coast FIRE number at every age', unit: 'Age', years: ages,
        description: `The number starts at ${dollars(coastNow)} and rises to ${dollars(target)} at ${inputs.retireAge}, in today's dollars. ${months === null ? 'Your savings stay below it.' : done ? 'Your savings are already above it.' : `Your savings cross it in ${durationText(months)}.`}`,
        series: [{ key: 'savings', label: 'Your savings if you keep adding', values: ages.map((_, year) => result.balances[year * 12]!), lineStyle: 'solid', color: 'primary' }, { key: 'coast', label: 'Coast FIRE number', values: ages.map((_, year) => target / growth ** (result.years - year)), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('Coast FIRE Calculator', '/coast-fire-calculator/', [
        `Age ${inputs.age}, retiring at ${inputs.retireAge} (${yearsText(result.years)}), spending ${dollars(inputs.spending)} a year${inputs.couple ? ', as a couple' : ''}`, `Return ${formatNumber(inputs.annualReturn)}%, inflation ${formatNumber(inputs.inflation)}%, withdrawal rate ${formatNumber(inputs.withdrawalRate)}%`,
        `Coast FIRE number today: ${dollars(coastNow)}. Saved: ${dollars(inputs.savings)}`, `Needed at retirement: ${dollars(target)} in today's dollars`,
      ]),
    };
  },
};
