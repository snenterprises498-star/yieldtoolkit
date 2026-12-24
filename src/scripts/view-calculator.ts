import type { CalculatorDefinition } from '../lib/calculators/fields';
import type { CalculatorViewModel } from '../lib/calculators/view-model';
import { attachToolController } from './tool-controller';
import { updateGrowthChart } from './growth-chart';
import { initializeResultBar } from './result-bar';
import { initializeRowList } from './row-list';

/** Writes a view model into the server-rendered markup. */
export function renderCalculatorView(root: HTMLElement, view: CalculatorViewModel): void {
  root.querySelectorAll<HTMLElement>('[data-result-value]').forEach((element) => {
    const value = view.values[element.dataset.resultValue!];
    if (value !== undefined) element.textContent = value;
  });
  root.querySelectorAll<HTMLElement>('[data-result-label]').forEach((element) => {
    const label = view.labels?.[element.dataset.resultLabel!];
    if (label !== undefined) element.textContent = label;
  });
  root.querySelectorAll<HTMLElement>('[data-result-state]').forEach((element) => {
    element.dataset.state = view.states?.[element.dataset.resultState!] ?? '';
  });
  root.querySelectorAll<HTMLElement>('[data-field-container]').forEach((container) => {
    container.hidden = !(view.fieldVisibility?.[container.dataset.fieldContainer!] ?? true);
  });
  root.querySelectorAll<HTMLElement>('[data-result-row]').forEach((row) => {
    row.hidden = !(view.rowVisibility?.[row.dataset.resultRow!] ?? true);
  });
  const chart = root.querySelector<HTMLElement>('[data-growth-chart]');
  if (chart && view.chart) updateGrowthChart(chart, view.chart);
}

export function initializeViewCalculator<Inputs, Result>(root: HTMLElement, calculator: CalculatorDefinition<Inputs, Result>): void {
  const rows = initializeRowList(root);
  const controller = attachToolController({
    root,
    defaults: calculator.defaults,
    parse: calculator.parse,
    calculate: calculator.calculate,
    render: (element, inputs, result) => renderCalculatorView(element, calculator.createView(inputs, result)),
    formatCopy: (inputs, result) => calculator.createView(inputs, result).copyText,
    skipInitialRender: true,
    beforeReset: rows?.reset,
  });
  if (controller) rows?.connect(controller);
  initializeResultBar(root);
}
