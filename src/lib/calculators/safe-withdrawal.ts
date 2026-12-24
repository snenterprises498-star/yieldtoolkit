import { formatNumber } from '../format';
import { change, parseNumbers, percent, positive, wholeYears, type CalculatorDefinition } from './fields';
import { copyLines, dollars, yearsText } from './shared';

interface Inputs { savings: number; rate: number; years: number; annualReturn: number; inflation: number; crash: number; timing: 'start' | 'end' }
interface Result { first: number; last: number; balances: number[]; runsOut: number | null; endReal: number; highestRate: number }

const RULES = { savings: positive('your savings'), rate: { ...percent('a withdrawal rate', 0.1, 50), emptyMessage: 'Enter a withdrawal rate.' }, years: wholeYears('the number of years', 1, 60), annualReturn: change('a yearly return', 30), inflation: percent('inflation', 0, 20), crash: percent('a market fall', 0, 80) };

export function runWithdrawals(inputs: Inputs, rate = inputs.rate): { balances: number[]; runsOut: number | null } {
  let balance = inputs.savings;
  let withdrawal = inputs.savings * rate / 100;
  let runsOut: number | null = null;
  const balances = [balance];
  for (let year = 1; year <= inputs.years; year += 1) {
    const growth = 1 + (year === 1 && inputs.crash > 0 ? -inputs.crash : inputs.annualReturn) / 100;
    const next = inputs.timing === 'start' ? (balance - withdrawal) * growth : balance * growth - withdrawal;
    const short = inputs.timing === 'start' ? balance < withdrawal - 1e-6 : next < -1e-6;
    if (short && runsOut === null) runsOut = year;
    balance = runsOut === null ? Math.max(0, next) : 0;
    balances.push(balance);
    withdrawal *= 1 + inputs.inflation / 100;
  }
  return { balances, runsOut };
}

export const calculator: CalculatorDefinition<Inputs, Result> = {
  toolId: 'safe-withdrawal',
  defaults: { savings: '1000000', rate: '4', years: '30', annualReturn: '6', inflation: '3', crash: '0', timing: 'start' },
  parse(state) {
    const { errors, values, isValid } = parseNumbers(state, RULES);
    return { isValid, errors, inputs: isValid ? { ...values, timing: state.timing === 'end' ? 'end' : 'start' } : null };
  },
  calculate(inputs) {
    const run = runWithdrawals(inputs);
    let low = 0;
    let high = 100;
    for (let step = 0; step < 40; step += 1) {
      const middle = (low + high) / 2;
      if (runWithdrawals(inputs, middle).runsOut === null) low = middle; else high = middle;
    }
    const first = inputs.savings * inputs.rate / 100;
    const inflation = 1 + inputs.inflation / 100;
    return { ...run, first, last: first * inflation ** (inputs.years - 1), endReal: run.balances[inputs.years]! / inflation ** inputs.years, highestRate: low };
  },
  createView(inputs, result) {
    const years = result.balances.map((_, year) => year);
    const lasts = result.runsOut === null;
    const inflation = 1 + inputs.inflation / 100;
    return {
      values: {
        'primary-label': 'You can take out in the first year', 'primary-value': dollars(result.first), 'primary-note': `${dollars(result.first / 12)} a month, rising with inflation after that`,
        lasts: lasts ? `All ${yearsText(inputs.years)}` : `Until year ${result.runsOut}`, end: dollars(result.balances[inputs.years]!), 'end-real': dollars(result.endReal), highest: `${(Math.floor(result.highestRate * 100) / 100).toFixed(2)}%`, 'last-withdrawal': dollars(result.last),
        message: lasts ? 'This run uses the same return every year. Real markets jump around, and a bad start does the most damage, so try a fall in year 1.' : `The money runs out in year ${result.runsOut}. With these returns, ${formatNumber(Math.floor(result.highestRate * 100) / 100, 2)}% is the highest rate that lasts ${yearsText(inputs.years)}.`,
      },
      labels: { end: `Balance after ${yearsText(inputs.years)}`, highest: `Highest rate that lasts ${yearsText(inputs.years)}`, 'last-withdrawal': `Withdrawal in year ${inputs.years}` },
      states: { message: lasts ? '' : 'warning' },
      chart: {
        title: 'Your balance year by year', description: lasts ? `The balance ends at ${dollars(result.balances[inputs.years]!)}, worth ${dollars(result.endReal)} in today's money.` : `The balance reaches zero in year ${result.runsOut}.`, years,
        series: [{ key: 'balance', label: 'Account balance', values: result.balances, lineStyle: 'solid', color: 'primary' }, { key: 'real', label: "In today's dollars", values: result.balances.map((value, year) => value / inflation ** year), lineStyle: 'dashed', color: 'secondary' }],
      },
      copyText: copyLines('Safe Withdrawal Rate Calculator', '/safe-withdrawal-rate-calculator/', [
        `${dollars(inputs.savings)}, ${formatNumber(inputs.rate)}% withdrawal rate, ${yearsText(inputs.years)}, ${formatNumber(inputs.annualReturn)}% return, ${formatNumber(inputs.inflation)}% inflation`, `First year: ${dollars(result.first)}`, lasts ? `Lasts, with ${dollars(result.balances[inputs.years]!)} left` : `Runs out in year ${result.runsOut}`,
      ]),
    };
  },
};
