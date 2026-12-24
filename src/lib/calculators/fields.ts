import { parseSafeNumber } from '../parse';
import { hasFieldErrors, validateNumericValue, type FieldErrors, type NumberValidationRules } from '../validation';

export type FormState = Record<string, string | boolean>;

/** Everything the page scripts need to run one calculator. */
export interface CalculatorDefinition<Inputs, Result> {
  toolId: string;
  defaults: Readonly<FormState>;
  parse: (state: FormState) => { isValid: boolean; errors: FieldErrors<string>; inputs: Inputs | null };
  calculate: (inputs: Inputs) => Result;
  createView: (inputs: Inputs, result: Result) => import('./view-model').CalculatorViewModel;
}

/** Common rules with plain messages, so every tool words its errors the same way. */
export const money = (label: string, max = 1e12): NumberValidationRules => ({
  label, min: 0, max, emptyMessage: `Enter ${label}. Use 0 for none.`, minMessage: 'Enter 0 or more.', maxMessage: `Enter $${max.toLocaleString('en-US')} or less.`,
});
export const positive = (label: string, max = 1e12): NumberValidationRules => ({
  label, exclusiveMin: 0, max, emptyMessage: `Enter ${label}.`, minMessage: 'Enter a number greater than 0.', maxMessage: `Enter ${max.toLocaleString('en-US')} or less.`,
});
export const percent = (label: string, min = 0, max = 100): NumberValidationRules => ({
  label, min, max, emptyMessage: `Enter ${label}. Use 0 for none.`, minMessage: `Enter a percentage from ${min} to ${max}.`, maxMessage: `Enter a percentage from ${min} to ${max}.`,
});
/** Yearly change that can also be a loss. */
export const change = (label: string, max = 100): NumberValidationRules => percent(label, -50, max);
export const wholeYears = (label: string, min = 1, max = 50): NumberValidationRules => ({
  label, min, max, integer: true, emptyMessage: `Enter ${label}.`,
  minMessage: `Enter a whole number from ${min} to ${max}.`, maxMessage: `Enter a whole number from ${min} to ${max}.`, integerMessage: `Enter a whole number from ${min} to ${max}.`,
});

/** Parses the numeric fields of a form. Fields listed in `skip` are hidden and never block a result. */
export function parseNumbers<Field extends string>(
  state: FormState,
  rules: Record<Field, NumberValidationRules>,
  skip: NoInfer<Field>[] = [],
): { errors: FieldErrors<Field>; values: Record<Field, number>; isValid: boolean } {
  const errors: FieldErrors<Field> = {};
  const values = {} as Record<Field, number>;
  for (const field of Object.keys(rules) as Field[]) {
    const value = parseSafeNumber(state[field] as string);
    values[field] = value ?? 0;
    if (skip.includes(field)) continue;
    const message = validateNumericValue(value, rules[field]);
    if (message) errors[field] = message;
  }
  return { errors, values, isValid: !hasFieldErrors(errors) };
}
