import { formatNumber } from '../format';
import type { FieldErrors } from '../validation';
import { change, money, parseNumbers, percent, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, dollars, monthlyRate, yearsText } from './shared';

/** IRS employee limits for 2027 (Notice published November 2026). Check every November. */
export const LIMITS = { year: 2027, base: 25500, catchUp50: 8500, catchUp60: 11750 };
export const limitAt = (age: number): number => LIMITS.base + (age >= 60 && age <= 63 ? LIMITS.catchUp60 : age >= 50 ? LIMITS.catchUp50 : 0);

interface Inputs { age: number; retireAge: number; salary: number; raise: number; balance: number; contribution: number; matchRate: number; matchUpTo: number; annualReturn: number; inflation: number }
interface Result { years: { age: number; balance: number; own: number; match: number }[]; own: number; match: number; wanted: number; capped: boolean; missed: number }

const RULES = {
  age: wholeYears('your age', 16, 80), retireAge: wholeYears('your retirement age', 30, 85), salary: money('your salary', 1e8), raise: change('a yearly raise', 30), balance: money('your 401(k) balance'), contribution: percent('how much you put in'),
  matchRate: percent('the match rate', 0, 300), matchUpTo: percent('the pay your employer matches'), annualReturn: change('a yearly return', 30), inflation: percent('inflation', 0, 20),
};

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: '401k',
  defaults: { age: '30', retireAge: '65', salary: '80000', raise: '3', balance: '50000', contribution: '10', matchRate: '100', matchUpTo: '5', annualReturn: '7', inflation: '3' },
  parse(state) {
    const parsed = parseNumbers(state, RULES);
    const errors: FieldErrors<string> = { ...parsed.errors };
    if (!errors.age && !errors.retireAge && parsed.values.retireAge <= parsed.values.age) errors.retireAge = 'Pick an age later than your age now.';
    const isValid = Object.keys(errors).length === 0;
    return { isValid, errors, inputs: isValid ? parsed.values : null };
  },
  calculate(inputs) {
    const rate = monthlyRate(inputs.annualReturn);
    let balance = inputs.balance;
    let own = 0;
    let match = 0;
    let capped = false;
    const years = [{ age: inputs.age, balance, own, match }];
    const first = { own: 0, match: 0 };
    for (let year = 0; year < inputs.retireAge - inputs.age; year += 1) {
      const scale = (1 + inputs.raise / 100) ** year;
      const salary = inputs.salary * scale;
      const wanted = salary * inputs.contribution / 100;
      const limit = limitAt(inputs.age + year) * scale;
      const mine = Math.min(wanted, limit);
      if (wanted > limit) capped = true;
      const theirs = salary * Math.min(salary > 0 ? mine / salary * 100 : 0, inputs.matchUpTo) / 100 * inputs.matchRate / 100;
      if (year === 0) Object.assign(first, { own: mine, match: theirs });
      for (let month = 0; month < 12; month += 1) balance = balance * (1 + rate) + (mine + theirs) / 12;
      own += mine;
      match += theirs;
      years.push({ age: inputs.age + year + 1, balance, own, match });
    }
    return { years, own: first.own, match: first.match, wanted: inputs.salary * inputs.contribution / 100, capped, missed: inputs.salary * Math.max(0, inputs.matchUpTo - inputs.contribution) / 100 * inputs.matchRate / 100 };
  },
  createView(inputs, result) {
    const end = result.years[result.years.length - 1]!;
    const span = inputs.retireAge - inputs.age;
    const limit = limitAt(inputs.age);
    const over = result.wanted > limit;
    const message = over ? `${formatNumber(inputs.contribution)}% of your pay is ${dollars(result.wanted)}. The ${LIMITS.year} limit for your age is ${dollars(limit)}, so the result uses the limit.`
      : result.missed > 0 ? `Your employer would add ${dollars(result.missed)} more a year if you put in ${formatNumber(inputs.matchUpTo)}% of your pay.` : result.capped ? 'In some later years your contribution goes over the IRS limit, so the result uses the limit for those years.' : '';
    return {
      values: {
        'primary-label': `401(k) balance at ${inputs.retireAge}`, 'primary-value': dollars(end.balance), 'primary-note': `worth ${dollars(end.balance / (1 + inputs.inflation / 100) ** span)} in today's dollars`,
        own: dollars(result.own), match: dollars(result.match), 'own-total': dollars(end.own), 'match-total': dollars(end.match), growth: dollars(end.balance - inputs.balance - end.own - end.match), start: dollars(inputs.balance), limit: dollars(limit), message,
      },
      labels: { limit: `${LIMITS.year} IRS limit at age ${inputs.age}` },
      states: { message: message ? 'warning' : '' },
      chart: {
        title: 'Your 401(k) at every age', description: `After ${yearsText(span)} the balance is ${dollars(end.balance)}. You put in ${dollars(end.own)} and your employer ${dollars(end.match)}.`, unit: 'Age', years: result.years.map((point) => point.age),
        series: [{ key: 'balance', label: 'Balance', values: result.years.map((point) => point.balance), lineStyle: 'solid', color: 'primary' }, { key: 'paid', label: 'Paid in, with match', values: result.years.map((point) => inputs.balance + point.own + point.match), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('401(k) Calculator', '/401k-calculator/', [
        `Age ${inputs.age} to ${inputs.retireAge}, salary ${dollars(inputs.salary)}, contributing ${formatNumber(inputs.contribution)}%, employer matches ${formatNumber(inputs.matchRate)}% of the first ${formatNumber(inputs.matchUpTo)}%`, `Return ${formatNumber(inputs.annualReturn)}%, raises ${formatNumber(inputs.raise)}%`, `Balance at ${inputs.retireAge}: ${dollars(end.balance)}`,
      ]),
    };
  },
};
