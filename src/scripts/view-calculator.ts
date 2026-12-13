import type { CalculatorViewModel } from '../lib/calculators/view-model';
import type { ToolFormState, ToolParseResult } from './tool-controller';
import { attachToolController } from './tool-controller';
import { updateGrowthChart } from './growth-chart';

export interface ViewCalculatorOptions<State extends ToolFormState, Inputs, Result> {
  toolId: string;
  defaults: Readonly<State>;
  parse: (state: State) => ToolParseResult<Inputs>;
  calculate: (inputs: Inputs) => Result;
  createView: (inputs: Inputs, result: Result) => CalculatorViewModel;
  resetMessage: string;
  invalidStatusMessage?: string;
}

/** Applies a pure view model to SSR markup. All calculators share these DOM bindings. */
export function renderCalculatorView(root: HTMLElement, view: CalculatorViewModel): void {
  root.querySelectorAll<HTMLElement>('[data-result-value]').forEach((element) => {
    const key = element.dataset.resultValue;
    if (key && Object.hasOwn(view.values, key)) element.textContent = view.values[key] ?? '';
  });
  root.querySelectorAll<HTMLElement>('[data-result-label]').forEach((element) => {
    const key = element.dataset.resultLabel;
    if (key && view.labels && Object.hasOwn(view.labels, key)) element.textContent = view.labels[key] ?? '';
  });
  root.querySelectorAll<HTMLElement>('[data-result-state]').forEach((element) => {
    const key = element.dataset.resultState;
    if (key && view.states && Object.hasOwn(view.states, key)) element.dataset.state = view.states[key];
  });
  root.querySelectorAll<HTMLElement>('[data-derived-value]').forEach((element) => {
    const key = element.dataset.derivedValue;
    if (!key || !view.derivedFields || !Object.hasOwn(view.derivedFields, key)) return;
    const value = view.derivedFields[key]!;
    if (element instanceof HTMLInputElement || element instanceof HTMLTextAreaElement) {
      element.value = value;
    } else {
      element.textContent = value;
    }
  });
  root.querySelectorAll<HTMLElement>('[data-field-container]').forEach((container) => {
    const key = container.dataset.fieldContainer!;
    const visible = view.fieldVisibility?.[key] ?? true;
    container.hidden = !visible;
    container.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('input, select, textarea').forEach((field) => {
      field.disabled = !visible;
    });
  });
  root.querySelectorAll<HTMLElement>('[data-result-row]').forEach((row) => {
    const key = row.dataset.resultRow!;
    row.hidden = !(view.rowVisibility?.[key] ?? true);
  });
  const yearlyTable = document.querySelector<HTMLTableSectionElement>('[data-yearly-table]');
  if (yearlyTable && view.yearlyRows) {
    const yearLabel = document.querySelector<HTMLElement>('[data-result-value="years-selected"]');
    if (yearLabel && view.values['years-selected']) yearLabel.textContent = view.values['years-selected'];
    const fragment = document.createDocumentFragment();
    for (const row of view.yearlyRows) {
      const tr = document.createElement('tr');
      for (const key of ['year', 'index', 'income', 'cumulative']) {
        const cell = document.createElement('td');
        cell.textContent = row[key] ?? '';
        tr.append(cell);
      }
      fragment.append(tr);
    }
    yearlyTable.replaceChildren(fragment);
  }
  const chart = root.querySelector<HTMLElement>('[data-growth-chart]');
  if (chart && view.chart) updateGrowthChart(chart, view.chart);
}

/** Connects one typed engine/view pair to every matching calculator root. */
export function initializeViewCalculator<State extends ToolFormState, Inputs, Result>(
  options: ViewCalculatorOptions<State, Inputs, Result>,
): void {
  document.querySelectorAll<HTMLElement>(`[data-calculator="${options.toolId}"]`).forEach((root) => {
    attachToolController<State, Inputs, Result>({
      root,
      defaults: options.defaults,
      parse: options.parse,
      calculate: options.calculate,
      render: (element, inputs, result) => renderCalculatorView(element, options.createView(inputs, result)),
      formatCopy: (inputs, result) => options.createView(inputs, result).copyText,
      resetMessage: options.resetMessage,
      invalidStatusMessage: options.invalidStatusMessage,
      skipInitialRender: true,
      debounceMs: 150,
    });
  });
}
