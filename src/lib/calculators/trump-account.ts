import { formatNumber } from '../format';
import type { FieldErrors } from '../validation';
import { change, money, parseNumbers, percent, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, dollars, growMonthly } from './shared';

/** Rules from irs.gov/trumpaccounts. The yearly limit is fixed through 2027 and then follows inflation. */
export const RULES_2027 = { yearlyLimit: 5000, employerLimit: 2500, seed: 1000, seedFrom: 2025, seedTo: 2028 };
const START_YEAR = 2027;

interface Inputs { birthYear: number; seed: boolean; monthly: number; employer: number; balance: number; annualReturn: number; inflation: number; laterAge: number }
interface Result { start: number; years: number; seeded: boolean; paidIn: number; employerPaid: number; balances: number[]; at18: number; later: number; seedOnly: number }

const RULES = {
  birthYear: wholeYears('the birth year', 2010, 2028), monthly: money('what your family adds each month', 1e6), employer: money('what an employer adds each year', RULES_2027.employerLimit), balance: money('the balance now', 1e8),
  annualReturn: change('a yearly return', 30), inflation: percent('inflation', 0, 20), laterAge: wholeYears('a later age', 19, 80),
};
RULES.employer.maxMessage = 'An employer can add up to $2,500 a year.';

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'trump-account',
  defaults: { birthYear: '2026', seed: true, balance: '0', monthly: '100', employer: '0', annualReturn: '7', inflation: '2.5', laterAge: '60' },
  parse(state) {
    const parsed = parseNumbers(state, RULES);
    const errors: FieldErrors<string> = { ...parsed.errors };
    const v = parsed.values;
    if (!errors.monthly && !errors.employer && v.monthly * 12 + v.employer > RULES_2027.yearlyLimit + 0.001) {
      errors.monthly = `Family and employer money together cannot pass $5,000 a year. With this employer amount the most you can add is $${formatNumber(Math.floor((RULES_2027.yearlyLimit - v.employer) / 12 * 100) / 100, 2)} a month.`;
    }
    const isValid = Object.keys(errors).length === 0;
    return { isValid, errors, inputs: isValid ? { ...v, seed: Boolean(state.seed) } : null };
  },
  calculate(inputs) {
    const from = Math.max(START_YEAR, inputs.birthYear);
    const years = inputs.birthYear + 18 - from;
    const seeded = inputs.seed && inputs.birthYear >= RULES_2027.seedFrom && inputs.birthYear <= RULES_2027.seedTo;
    const start = inputs.balance + (seeded ? RULES_2027.seed : 0);
    const balances = growMonthly(start, inputs.monthly + inputs.employer / 12, inputs.annualReturn, years * 12);
    const at18 = balances[years * 12]!;
    const growth = 1 + inputs.annualReturn / 100;
    return { start, years, seeded, balances, at18, paidIn: inputs.monthly * 12 * years, employerPaid: inputs.employer * years, later: at18 * growth ** (inputs.laterAge - 18), seedOnly: seeded ? RULES_2027.seed * growth ** years : 0 };
  },
  createView(inputs, result) {
    const inflation = 1 + inputs.inflation / 100;
    const years = Array.from({ length: result.years + 1 }, (_, year) => year);
    const firstAge = 18 - result.years;
    const later = result.years + inputs.laterAge - 18;
    const wrongYear = inputs.seed && !result.seeded;
    return {
      values: {
        'primary-label': 'Balance at the start of the year they turn 18', 'primary-value': dollars(result.at18), 'primary-note': `worth ${dollars(result.at18 / inflation ** result.years)} in today's dollars`,
        family: dollars(result.paidIn), employer: dollars(result.employerPaid), seed: dollars(result.seeded ? RULES_2027.seed : 0), growth: dollars(result.at18 - result.start - result.paidIn - result.employerPaid), 'seed-only': dollars(result.seedOnly),
        later: dollars(result.later), 'later-real': dollars(result.later / inflation ** later), start: dollars(inputs.balance),
        message: wrongYear ? 'The $1,000 from the government is only for children born from 2025 through 2028, so it is left out here.' : '',
      },
      labels: { later: `If nobody touches it until ${inputs.laterAge}`, 'later-real': `That balance at ${inputs.laterAge} in today's dollars` },
      states: { message: 'warning' },
      rowVisibility: { employer: inputs.employer > 0, 'seed-only': result.seeded, start: inputs.balance > 0 },
      chart: {
        title: 'The account from now to 18', description: `Money paid in, with the $1,000 where it applies, comes to ${dollars(result.start + result.paidIn + result.employerPaid)}. The projected balance is ${dollars(result.at18)}.`, unit: 'Age', years: years.map((year) => firstAge + year),
        series: [{ key: 'balance', label: 'Projected balance', values: years.map((year) => result.balances[year * 12]!), lineStyle: 'solid', color: 'primary' }, { key: 'paid', label: 'Money paid in', values: years.map((year) => result.start + (inputs.monthly * 12 + inputs.employer) * year), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('Trump Account Calculator', '/trump-account-calculator/', [
        `Born ${inputs.birthYear}, ${dollars(inputs.monthly)} a month from family, ${dollars(inputs.employer)} a year from an employer${result.seeded ? ', $1,000 federal deposit' : ''}, ${formatNumber(inputs.annualReturn)}% a year`, `Balance at 18: ${dollars(result.at18)}`, `Untouched until ${inputs.laterAge}: ${dollars(result.later)}`,
      ]),
    };
  },
};
