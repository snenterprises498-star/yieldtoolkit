export interface NumberValidationRules {
  label: string;
  min?: number;
  max?: number;
  exclusiveMin?: number;
  integer?: boolean;
  emptyMessage?: string;
  invalidMessage?: string;
  minMessage?: string;
  maxMessage?: string;
  integerMessage?: string;
}

export type FieldErrors<T extends string> = Partial<Record<T, string>>;

/**
 * Validates a parsed number against inclusive/exclusive bounds and integer rules.
 * A `null` value is treated as empty input and receives a readable field-specific message.
 */
export function validateNumericValue(
  value: number | null,
  rules: NumberValidationRules,
): string | null {
  if (value === null) {
    return rules.emptyMessage ?? `Enter ${rules.label}.`;
  }
  if (!Number.isFinite(value)) {
    return rules.invalidMessage ?? 'Enter a valid finite number.';
  }
  if (rules.exclusiveMin !== undefined && value <= rules.exclusiveMin) {
    return rules.minMessage ?? `Enter a number greater than ${rules.exclusiveMin}.`;
  }
  if (rules.min !== undefined && value < rules.min) {
    return rules.minMessage ?? `Enter a number greater than or equal to ${rules.min}.`;
  }
  if (rules.max !== undefined && value > rules.max) {
    return rules.maxMessage ?? `Enter a number less than or equal to ${rules.max}.`;
  }
  if (rules.integer && !Number.isInteger(value)) {
    return rules.integerMessage ?? 'Enter a whole number.';
  }
  return null;
}

/** Returns true when at least one field currently has a validation message. */
export function hasFieldErrors(errors: FieldErrors<string>): boolean {
  return Object.values(errors).some((message) => Boolean(message));
}
