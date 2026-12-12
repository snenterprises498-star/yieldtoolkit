import {
  AVERAGE_COST_DEFAULT_FORM_STATE,
  AVERAGE_COST_DEFAULT_INPUTS,
  AVERAGE_COST_MAX_LOTS,
  calculateAverageCost,
  parseAverageCostForm,
  type AverageCostFormState,
  type AverageCostInputs,
} from '../lib/calculators/average-cost';
import { createAverageCostViewModel } from '../lib/calculators/average-cost-view';
import { attachToolController } from './tool-controller';
import { renderCalculatorView } from './view-calculator';

/** Adds repeatable purchase-lot structure while retaining the shared validation/result/reset/copy controller. */
export function initializeAverageCostCalculators(): void {
  document.querySelectorAll<HTMLElement>('[data-calculator="average-cost"]').forEach((root) => {
    const group = root.querySelector<HTMLElement>('[data-purchase-lots]');
    const rowsContainer = group?.querySelector<HTMLElement>('[data-lot-rows]');
    const template = group?.querySelector<HTMLTemplateElement>('[data-lot-template]');
    const addButton = group?.querySelector<HTMLButtonElement>('[data-add-lot]');
    const announcement = group?.querySelector<HTMLElement>('[data-lot-status]');
    if (!group || !rowsContainer || !template || !addButton) return;

    let nextIndex = Math.max(-1, ...Array.from(rowsContainer.querySelectorAll<HTMLElement>('[data-lot-row]'))
      .map((row) => Number(row.dataset.lotIndex ?? -1))) + 1;

    const rows = () => Array.from(rowsContainer.querySelectorAll<HTMLElement>('[data-lot-row]'));
    const announce = (message: string) => { if (announcement) announcement.textContent = message; };
    const updateRows = () => {
      const current = rows();
      current.forEach((row, index) => {
        const title = row.querySelector<HTMLElement>('[data-lot-title]');
        const remove = row.querySelector<HTMLButtonElement>('[data-remove-lot]');
        if (title) title.textContent = `Purchase ${index + 1}`;
        if (remove) {
          remove.disabled = current.length <= 1;
          remove.setAttribute('aria-label', `Remove purchase ${index + 1}`);
        }
      });
      addButton.disabled = current.length >= AVERAGE_COST_MAX_LOTS;
    };

    const createRow = (index: number, position: number, shares = '', price = ''): HTMLElement => {
      const mount = document.createElement('div');
      mount.innerHTML = template.innerHTML
        .replaceAll('__INDEX__', String(index))
        .replaceAll('__NUMBER__', String(position));
      const row = mount.firstElementChild as HTMLElement;
      const sharesInput = row.querySelector<HTMLInputElement>(`[data-field="lotShares${index}"]`);
      const priceInput = row.querySelector<HTMLInputElement>(`[data-field="lotPrice${index}"]`);
      if (sharesInput) sharesInput.value = shares;
      if (priceInput) priceInput.value = price;
      return row;
    };

    const readState = (element: HTMLElement): AverageCostFormState => {
      const state: AverageCostFormState = {
        currentPrice: element.querySelector<HTMLInputElement>('[data-field="currentPrice"]')?.value ?? '',
      };
      rowsContainer.querySelectorAll<HTMLInputElement>('[data-lot-row] [data-field]').forEach((field) => {
        state[field.dataset.field!] = field.value;
      });
      return state;
    };

    const applyDefaults = (_element: HTMLElement, defaults: Readonly<AverageCostFormState>) => {
      rowsContainer.replaceChildren(...AVERAGE_COST_DEFAULT_INPUTS.lots.map((lot, index) =>
        createRow(index, index + 1, String(lot.shares), String(lot.pricePerShare)),
      ));
      nextIndex = AVERAGE_COST_DEFAULT_INPUTS.lots.length;
      const currentPrice = root.querySelector<HTMLInputElement>('[data-field="currentPrice"]');
      if (currentPrice) currentPrice.value = defaults.currentPrice ?? '';
      updateRows();
      announce('Purchase rows reset to the two default lots.');
    };

    const controller = attachToolController<AverageCostFormState, AverageCostInputs, ReturnType<typeof calculateAverageCost>>({
      root,
      defaults: AVERAGE_COST_DEFAULT_FORM_STATE,
      parse: parseAverageCostForm,
      calculate: calculateAverageCost,
      render: (element, inputs, result) => renderCalculatorView(element, createAverageCostViewModel(inputs, result)),
      formatCopy: (inputs, result) => createAverageCostViewModel(inputs, result).copyText,
      resetMessage: 'Reset to 10 shares at $50 and 5 shares at $60, with a $55 current price.',
      skipInitialRender: true,
      debounceMs: 150,
      readState,
      applyDefaults,
    });
    if (!controller) return;

    addButton.addEventListener('click', () => {
      if (rows().length >= AVERAGE_COST_MAX_LOTS) return;
      const index = nextIndex++;
      const row = createRow(index, rows().length + 1);
      rowsContainer.append(row);
      updateRows();
      controller.refresh([`lotShares${index}`, `lotPrice${index}`]);
      announce(`Purchase ${rows().length} added. Enter shares and purchase price.`);
      row.querySelector<HTMLInputElement>('[data-number-input]')?.focus();
    });

    rowsContainer.addEventListener('click', (event) => {
      const button = (event.target as HTMLElement).closest<HTMLButtonElement>('[data-remove-lot]');
      if (!button || rows().length <= 1) return;
      const current = rows();
      const row = button.closest<HTMLElement>('[data-lot-row]')!;
      const removedIndex = current.indexOf(row);
      row.remove();
      updateRows();
      controller.refresh();
      announce(`Purchase ${removedIndex + 1} removed. ${rows().length} purchase ${rows().length === 1 ? 'row remains' : 'rows remain'}.`);
      const remaining = rows();
      const focusRow = remaining[Math.min(removedIndex, remaining.length - 1)];
      focusRow?.querySelector<HTMLInputElement>('[data-number-input]')?.focus({ preventScroll: true });
    });

    updateRows();
  });
}
