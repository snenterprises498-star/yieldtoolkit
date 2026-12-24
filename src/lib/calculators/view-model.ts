import type { GrowthChartInput } from '../chart';

/** Display strings for one result. The same object renders the page and later updates it. */
export interface CalculatorViewModel {
  /** Must include primary-label, primary-value and primary-note. `message` is an optional sentence under the result. */
  values: Record<string, string>;
  /** Labels that change with the inputs, keyed like `values`. */
  labels?: Record<string, string>;
  /** 'warning' or 'good' on `message`. */
  states?: Record<string, string>;
  /** Fields to hide, for example shares when the user starts with dollars. */
  fieldVisibility?: Record<string, boolean>;
  rowVisibility?: Record<string, boolean>;
  chart?: GrowthChartInput;
  copyText: string;
}
