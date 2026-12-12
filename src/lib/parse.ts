/**
 * Parses a user-entered decimal, allowing conventional USD/percent adornments and comma groups.
 * Returns `null` for empty, malformed, or non-finite values; this function never returns NaN.
 */
export function parseSafeNumber(raw: string | number | null | undefined): number | null {
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : null;
  if (typeof raw !== 'string') return null;

  let value = raw.trim();
  if (!value) return null;

  if (value.endsWith('%')) value = value.slice(0, -1).trim();
  value = value.replace(/^([+-]?)\$/, '$1');

  const signAndDigits = value.replace(/,/g, '');
  const plainPattern = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/;
  const groupedPattern = /^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d*)?$/;
  const hasCommas = value.includes(',');

  if (hasCommas ? !groupedPattern.test(value) : !plainPattern.test(signAndDigits)) {
    return null;
  }

  const parsed = Number(signAndDigits);
  return Number.isFinite(parsed) ? parsed : null;
}

/** Converts a finite number to a clean editable input string without exponent notation for normal inputs. */
export function toInputString(value: number, maximumFractionDigits = 6): string {
  if (!Number.isFinite(value)) return '';
  return new Intl.NumberFormat('en-US', {
    useGrouping: false,
    maximumFractionDigits,
  }).format(Object.is(value, -0) ? 0 : value);
}
