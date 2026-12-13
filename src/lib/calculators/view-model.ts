import type { GrowthChartInput } from '../chart';

/** Shared SSR/client view contract used by every calculator and the generic DOM binder. */
export interface CalculatorViewModel {
  values: Record<string, string>;
  labels?: Record<string, string>;
  /** Dynamic semantic state tokens for result badges (for example gain/loss). */
  states?: Record<string, string>;
  /** Values for read-only derived inputs, keyed by data-derived-value. */
  derivedFields?: Record<string, string>;
  /** Conditional input containers, keyed by data-field-container. */
  fieldVisibility?: Record<string, boolean>;
  /** Conditional result rows, keyed by data-result-row. */
  rowVisibility?: Record<string, boolean>;
  yearlyRows?: Array<Record<string, string>>;
  chart?: GrowthChartInput;
  copyText: string;
}
