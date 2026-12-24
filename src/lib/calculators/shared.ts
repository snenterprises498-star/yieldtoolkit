import { formatCurrency, formatNumber } from '../format';

/** Yearly return as the matching monthly rate: twelve months at this rate give exactly `annualPercent`. */
export const monthlyRate = (annualPercent: number): number => (1 + annualPercent / 100) ** (1 / 12) - 1;

/** Yearly return after inflation, as a percent. */
export const realReturn = (annualPercent: number, inflationPercent: number): number => ((1 + annualPercent / 100) / (1 + inflationPercent / 100) - 1) * 100;

export const yearsText = (years: number): string => `${formatNumber(years, 2)} ${formatNumber(years, 2) === '1' ? 'year' : 'years'}`;

export function durationText(months: number): string {
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) return `${rest} ${rest === 1 ? 'month' : 'months'}`;
  return rest === 0 ? yearsText(years) : `${yearsText(years)} ${rest} ${rest === 1 ? 'month' : 'months'}`;
}

/** Whole dollars from $1,000 up, cents below. Long projections do not deserve cents. */
export const dollars = (value: number): string => formatCurrency(value, value === 0 || Math.abs(value) >= 1000 ? 0 : 2);

/** Text people paste into a note or message. */
export const copyLines = (title: string, pathname: string, lines: string[]): string =>
  [`${title}, YieldToolkit`, ...lines, 'An estimate from these inputs, not advice.', `https://yieldtoolkit.com${pathname}`].join('\n');

/** Balance month by month; deposits land at the end of each month. Index 0 is today. */
export function growMonthly(start: number, monthly: number, annualPercent: number, months: number): number[] {
  const rate = monthlyRate(annualPercent);
  const balances = [start];
  for (let month = 1; month <= months; month += 1) balances.push(balances[month - 1]! * (1 + rate) + monthly);
  return balances;
}

/** First month a rule is met, or null when it is not met by the last month. */
export const firstMonth = (balances: number[], enough: (balance: number, month: number) => boolean): number | null => {
  const month = balances.findIndex(enough);
  return month === -1 ? null : month;
};
