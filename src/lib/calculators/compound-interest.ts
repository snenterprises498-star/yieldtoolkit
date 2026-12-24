import { formatCurrency, formatNumber, formatPercent } from '../format';
import { change, money, parseNumbers, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, dollars, growMonthly, yearsText } from './shared';

interface Inputs { principal: number; monthlyAdd: number; rate: number; perYear: number; years: number }
interface Result { effective: number; balances: number[] }

const RULES = { principal: money('your starting balance'), monthlyAdd: money('your monthly deposit', 1e9), rate: change('an interest rate'), years: wholeYears('the number of years') };
const NAMES: Record<number, string> = { 365: 'daily', 12: 'monthly', 4: 'quarterly', 1: 'yearly' };

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'compound',
  defaults: { principal: '10000', monthlyAdd: '200', rate: '5', perYear: '12', years: '10' },
  parse(state) {
    const { errors, values, isValid } = parseNumbers(state, RULES);
    return { isValid, errors, inputs: isValid ? { ...values, perYear: NAMES[Number(state.perYear)] ? Number(state.perYear) : 12 } : null };
  },
  calculate({ principal, monthlyAdd, rate, perYear, years }) {
    const effective = ((1 + rate / 100 / perYear) ** perYear - 1) * 100;
    return { effective, balances: growMonthly(principal, monthlyAdd, effective, years * 12) };
  },
  createView(inputs, { effective, balances }) {
    const years = Array.from({ length: inputs.years + 1 }, (_, year) => year);
    const put = (year: number) => inputs.principal + inputs.monthlyAdd * 12 * year;
    const end = balances[balances.length - 1]!;
    const span = yearsText(inputs.years);
    const interest = end - put(inputs.years);
    return {
      values: {
        'primary-label': `Balance after ${span}`, 'primary-value': formatCurrency(end), 'primary-note': `${formatNumber(inputs.rate)}% compounded ${NAMES[inputs.perYear]}`,
        interest: formatCurrency(interest), deposits: formatCurrency(put(inputs.years)), effective: formatPercent(effective / 100, 3),
        'last-year': formatCurrency(end - balances[balances.length - 13]! - inputs.monthlyAdd * 12), 'first-year': formatCurrency(balances[12]! - inputs.principal - inputs.monthlyAdd * 12),
      },
      labels: { interest: interest < 0 ? 'Lost to a negative rate' : 'Interest earned', 'last-year': `Interest in year ${inputs.years}` },
      chart: {
        title: 'Your deposits and your balance', description: `You put in ${dollars(put(inputs.years))} and end with ${dollars(end)}.`, years,
        series: [{ key: 'balance', label: 'Balance', values: years.map((year) => balances[year * 12]!), lineStyle: 'solid', color: 'primary' }, { key: 'deposits', label: 'Money you put in', values: years.map(put), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('Compound Interest Calculator', '/compound-interest-calculator/', [`Start ${formatCurrency(inputs.principal)}, add ${formatCurrency(inputs.monthlyAdd)} a month, ${formatNumber(inputs.rate)}% compounded ${NAMES[inputs.perYear]}, ${span}`, `Balance: ${formatCurrency(end)}`, `Interest: ${formatCurrency(interest)}`]),
    };
  },
};
