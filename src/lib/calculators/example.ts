import type { CalculatorDefinition } from './fields';

/**
 * Results for a table or sentence on a page: the starting values with a few changed.
 * Bad inputs and wrong result names fail the build, so page text cannot drift from the calculator.
 */
export function example(calculator: CalculatorDefinition<any, any>, changes: Record<string, string | boolean> = {}): Record<string, any> {
  const { inputs, errors } = calculator.parse({ ...calculator.defaults, ...changes });
  if (!inputs) throw new Error(`${calculator.toolId}: example ${JSON.stringify(changes)} is not valid: ${JSON.stringify(errors)}`);
  return new Proxy(calculator.createView(inputs, calculator.calculate(inputs)).values as Record<string, any>, {
    get(values, key) {
      if (typeof key === 'string' && !(key in values)) throw new Error(`${calculator.toolId}: no result called "${key}"`);
      return values[key as string];
    },
  });
}
