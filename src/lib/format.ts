const formatters = new Map<string, Intl.NumberFormat>();

function cachedFormatter(key: string, options: Intl.NumberFormatOptions): Intl.NumberFormat {
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', options);
    formatters.set(key, formatter);
  }
  return formatter;
}

function finite(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Object.is(value, -0) ? 0 : value;
}

function currencyFormatter(minimumFractionDigits: number, maximumFractionDigits: number): Intl.NumberFormat {
  return cachedFormatter(`currency:${minimumFractionDigits}:${maximumFractionDigits}`, {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits,
    maximumFractionDigits,
  });
}

/** Formats a finite USD amount with tabular-friendly grouping; non-finite values safely render as $0.00. */
export function formatCurrency(value: number, fractionDigits = 2): string {
  const safe = finite(value);
  if (Math.abs(safe) >= 1e15) return formatCompactCurrency(safe, 2);
  return currencyFormatter(fractionDigits, fractionDigits).format(safe);
}

/** Formats large USD axis/headline values compactly, for example $5.6K or $1.12B. */
export function formatCompactCurrency(value: number, maximumFractionDigits = 1): string {
  const safe = finite(value);
  if (Math.abs(safe) < 1000) {
    const digits = Number.isInteger(safe) ? 0 : Math.min(2, maximumFractionDigits);
    return currencyFormatter(digits, digits).format(safe);
  }
  return cachedFormatter(`compact:${maximumFractionDigits}`, {
    style: 'currency',
    currency: 'USD',
    notation: 'compact',
    maximumFractionDigits,
  }).format(safe);
}

/** Formats a decimal ratio as a percent: 0.035 becomes 3.50%. */
export function formatPercent(ratio: number, fractionDigits = 2): string {
  return cachedFormatter(`percent:${fractionDigits}`, {
    style: 'percent',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(finite(ratio));
}

/** Formats a number with grouping and a bounded number of decimal places. */
export function formatNumber(value: number, maximumFractionDigits = 2, minimumFractionDigits = 0): string {
  return cachedFormatter(`number:${minimumFractionDigits}:${maximumFractionDigits}`, {
    minimumFractionDigits,
    maximumFractionDigits,
  }).format(finite(value));
}

/** Formats whole or fractional shares with up to four decimal places. */
export function formatShares(value: number): string {
  return formatNumber(value, 4);
}

/** Dividend per share: at least two decimals, four when the amount needs them ($2.00, $0.2798). */
export function formatPerShare(value: number): string {
  return Math.abs(value * 100 - Math.round(value * 100)) < 1e-6 ? formatCurrency(value) : formatCurrency(value, 4);
}
