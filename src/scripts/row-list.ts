import type { ToolFormController, ToolFormState } from './tool-controller';

/** Repeatable rows, such as purchases or holdings. Field names end in a number: shares0, shares1… */
export interface RowList {
  reset: (defaults: Readonly<ToolFormState>) => void;
  connect: (controller: Pick<ToolFormController<ToolFormState, unknown, unknown>, 'refresh'>) => void;
}

export function initializeRowList(root: HTMLElement): RowList | null {
  const list = root.querySelector<HTMLElement>('[data-row-list]');
  if (!list) return null;
  const container = list.querySelector<HTMLElement>('[data-rows]')!;
  const template = list.querySelector<HTMLTemplateElement>('[data-row-template]')!;
  const add = list.querySelector<HTMLButtonElement>('[data-row-add]')!;
  const max = Number(list.dataset.rowMax);
  const noun = list.dataset.rowNoun!;
  const rows = () => Array.from(container.querySelectorAll<HTMLElement>('[data-row]'));
  let next = rows().length;

  const label = () => {
    const current = rows();
    current.forEach((row, index) => {
      const remove = row.querySelector<HTMLButtonElement>('[data-row-remove]')!;
      remove.setAttribute('aria-label', `Remove ${noun} ${index + 1}`);
      remove.hidden = current.length === 1;
    });
    add.disabled = current.length >= max;
  };
  const create = (index: number): HTMLElement => {
    const holder = document.createElement('div');
    holder.innerHTML = template.innerHTML.replaceAll('__INDEX__', String(index));
    return holder.firstElementChild as HTMLElement;
  };

  label();
  return {
    reset(defaults) {
      const first = container.querySelector<HTMLElement>('[data-field]')!.dataset.field!.replace(/\d+$/, '');
      const count = Object.keys(defaults).filter((key) => key.startsWith(first) && /^\d+$/.test(key.slice(first.length))).length;
      container.replaceChildren(...Array.from({ length: count }, (_, index) => create(index)));
      next = count;
      label();
    },
    connect(controller) {
      add.addEventListener('click', () => {
        const row = create(next);
        next += 1;
        container.append(row);
        label();
        controller.refresh();
        row.querySelector<HTMLInputElement>('[data-number-input]')?.focus();
      });
      // Pressing the button would blur an empty field, its error would open, and the button would move away under the pointer.
      container.addEventListener('mousedown', (event) => {
        if ((event.target as HTMLElement).closest('[data-row-remove]')) event.preventDefault();
      });
      container.addEventListener('click', (event) => {
        const button = (event.target as HTMLElement).closest('[data-row-remove]');
        if (!button) return;
        const index = rows().indexOf(button.closest<HTMLElement>('[data-row]')!);
        rows()[index]?.remove();
        label();
        controller.refresh();
        (rows()[Math.min(index, rows().length - 1)]?.querySelector<HTMLElement>('[data-number-input]') ?? add).focus({ preventScroll: true });
      });
    },
  };
}
