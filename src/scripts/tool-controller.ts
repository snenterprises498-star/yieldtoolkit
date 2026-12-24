import type { FieldErrors } from '../lib/validation';

export const DEFAULT_RECALC_DELAY_MS = 150;
export type ToolFormState = Record<string, string | boolean>;

export interface ToolParseResult<Inputs> {
  isValid: boolean;
  inputs: Inputs | null;
  errors: FieldErrors<string>;
}

export interface ToolControllerOptions<State extends ToolFormState, Inputs, Result> {
  root: HTMLElement;
  defaults: Readonly<State>;
  parse: (state: State) => ToolParseResult<Inputs>;
  calculate: (inputs: Inputs) => Result;
  render: (root: HTMLElement, inputs: Inputs, result: Result) => void;
  formatCopy: (inputs: Inputs, result: Result) => string;
  /** Trust matching SSR output on startup; seed the snapshot without a duplicate DOM render. */
  skipInitialRender?: boolean;
  debounceMs?: number;
  /** Rebuilds repeatable rows before the starting values are written back. */
  beforeReset?: (defaults: Readonly<State>) => void;
}

interface ValidSnapshot<Inputs, Result> {
  inputs: Inputs;
  result: Result;
}

const attachedRoots = new WeakSet<HTMLElement>();

async function writeClipboard(text: string): Promise<boolean> {
  if (navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      // Fall through to the local selection-based fallback.
    }
  }
  const textarea = document.createElement('textarea');
  textarea.value = text;
  textarea.readOnly = true;
  textarea.style.position = 'fixed';
  textarea.style.left = '-9999px';
  textarea.setAttribute('aria-hidden', 'true');
  document.body.append(textarea);
  textarea.select();
  let copied = false;
  try {
    const legacyDocument = document as unknown as {
      execCommand?: (commandId: string) => boolean;
    };
    copied = legacyDocument.execCommand?.call(document, 'copy') ?? false;
  } catch {
    copied = false;
  }
  textarea.remove();
  return copied;
}

/**
 * Framework-free controller shared by calculator pages. It validates touched fields immediately,
 * debounces recalculation, retains the last valid snapshot on invalid edits, and wires reset/copy.
 */
export class ToolFormController<State extends ToolFormState, Inputs, Result> {
  private readonly root: HTMLElement;
  private readonly options: ToolControllerOptions<State, Inputs, Result>;
  private readonly touched = new Set<string>();
  private readonly abort = new AbortController();
  private debounceTimer: ReturnType<typeof setTimeout> | undefined;
  private copyTimer: ReturnType<typeof setTimeout> | undefined;
  private snapshot: ValidSnapshot<Inputs, Result> | null = null;

  constructor(options: ToolControllerOptions<State, Inputs, Result>) {
    this.root = options.root;
    this.options = options;
  }

  start(): void {
    const { signal } = this.abort;
    this.root.addEventListener('input', (event) => {
      const field = this.eventField(event);
      if (!field || field instanceof HTMLInputElement && field.type === 'checkbox') return;
      this.touched.add(field.dataset.field!);
      this.root.setAttribute('aria-busy', 'true');
      this.validate(false);
      clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => this.validate(true), this.options.debounceMs ?? DEFAULT_RECALC_DELAY_MS);
    }, { signal });

    this.root.addEventListener('change', (event) => {
      const field = this.eventField(event);
      if (!field) return;
      if (field instanceof HTMLInputElement && field.type === 'checkbox' || field instanceof HTMLSelectElement) {
        this.touched.add(field.dataset.field!);
        clearTimeout(this.debounceTimer);
        this.validate(true);
      }
    }, { signal });

    this.root.addEventListener('focusout', (event) => {
      const field = this.eventField(event);
      if (!field) return;
      this.touched.add(field.dataset.field!);
      // Avoid a redundant render on an untouched blur: removing a Reset status between
      // mousedown and mouseup would move controls below it before the click completes.
      const needsRecalculation = this.root.getAttribute('aria-busy') === 'true';
      clearTimeout(this.debounceTimer);
      this.validate(needsRecalculation);
    }, { signal });

    this.root.querySelectorAll('form').forEach((form) => {
      form.addEventListener('submit', (event) => {
        event.preventDefault();
        this.root.querySelectorAll<HTMLElement>('[data-field]').forEach((field) => {
          if (field.dataset.field) this.touched.add(field.dataset.field);
        });
        clearTimeout(this.debounceTimer);
        this.validate(true);
      }, { signal });
    });

    this.root.querySelectorAll<HTMLButtonElement>('[data-tool-reset]').forEach((button) => {
      button.addEventListener('click', () => this.reset(), { signal });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-preset]').forEach((button) => {
      button.addEventListener('click', () => {
        const values = JSON.parse(button.dataset.preset!) as Record<string, string>;
        for (const [name, value] of Object.entries(values)) {
          const field = this.root.querySelector<HTMLInputElement | HTMLSelectElement>(`[data-field="${name}"]`);
          if (field) field.value = value;
        }
        clearTimeout(this.debounceTimer);
        this.validate(true);
      }, { signal });
    });
    this.root.querySelectorAll<HTMLButtonElement>('[data-copy-result]').forEach((button) => {
      button.addEventListener('click', () => void this.copy(button), { signal });
    });

    if (this.options.skipInitialRender) {
      const parsed = this.options.parse(this.readState());
      if (parsed.isValid && parsed.inputs) {
        this.snapshot = { inputs: parsed.inputs, result: this.options.calculate(parsed.inputs) };
      } else {
        this.validate(true);
      }
    } else {
      this.validate(true);
    }
  }

  destroy(): void {
    clearTimeout(this.debounceTimer);
    clearTimeout(this.copyTimer);
    this.abort.abort();
  }

  /** Recalculates immediately after a structural control adds, removes, or reorders fields. */
  refresh(touchedFields: string[] = []): void {
    touchedFields.forEach((field) => this.touched.add(field));
    clearTimeout(this.debounceTimer);
    this.root.setAttribute('aria-busy', 'true');
    this.validate(true);
  }

  private eventField(event: Event): HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null {
    const target = event.target;
    if (
      (target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement)
      && target.dataset.field
    ) return target;
    return null;
  }

  private readState(): State {
    const state: ToolFormState = {};
    this.root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[data-field]').forEach((field) => {
      const key = field.dataset.field!;
      if (field instanceof HTMLInputElement && field.type === 'checkbox') {
        state[key] = field.checked;
      } else {
        state[key] = field.value;
      }
    });
    return state as State;
  }

  private applyDefaults(): void {
    this.options.beforeReset?.(this.options.defaults);
    this.root.querySelectorAll<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>('[data-field]').forEach((field) => {
      const key = field.dataset.field!;
      const value = this.options.defaults[key];
      if (value === undefined) return;
      if (field instanceof HTMLInputElement && field.type === 'checkbox') {
        field.checked = Boolean(value);
      } else {
        field.value = String(value);
      }
    });
  }

  private renderErrors(errors: FieldErrors<string>): number {
    let visibleErrors = 0;
    this.root.querySelectorAll<HTMLElement>('[data-number-field]').forEach((wrapper) => {
      const name = wrapper.dataset.fieldName!;
      const message = this.touched.has(name) ? errors[name] : undefined;
      const input = wrapper.querySelector<HTMLInputElement>('[data-number-input]')!;
      const error = wrapper.querySelector<HTMLElement>('[data-field-error]')!;
      wrapper.dataset.invalid = message ? 'true' : 'false';
      input.setAttribute('aria-invalid', String(Boolean(message)));
      error.textContent = message ?? '';
      error.hidden = !message;
      if (message) visibleErrors += 1;
    });
    return visibleErrors;
  }

  private validate(render: boolean): boolean {
    const parsed = this.options.parse(this.readState());
    const visibleErrors = this.renderErrors(parsed.errors);
    if (!parsed.isValid || !parsed.inputs) {
      this.root.setAttribute('aria-busy', 'false');
      this.root.dataset.calculationState = 'invalid';
      if (visibleErrors > 0 && this.snapshot) {
        this.showStatus(
          'Check the field marked in red. The result below is from your last valid numbers.',
          'warning',
        );
      }
      return false;
    }

    if (render) {
      const result = this.options.calculate(parsed.inputs);
      this.snapshot = { inputs: parsed.inputs, result };
      this.options.render(this.root, parsed.inputs, result);
      this.root.dataset.calculationState = 'valid';
      this.root.setAttribute('aria-busy', 'false');
      this.hideStatus();
      this.root.dispatchEvent(new CustomEvent('yieldtoolkit:calculated', { bubbles: true }));
    }
    return true;
  }

  private showStatus(message: string, state: 'info' | 'warning' | 'success'): void {
    const status = this.root.querySelector<HTMLElement>('[data-tool-status]');
    if (!status) return;
    status.textContent = message;
    status.dataset.state = state;
    status.hidden = false;
  }

  private hideStatus(): void {
    const status = this.root.querySelector<HTMLElement>('[data-tool-status]');
    if (!status) return;
    status.hidden = true;
    status.textContent = '';
  }

  private reset(): void {
    clearTimeout(this.debounceTimer);
    this.touched.clear();
    this.applyDefaults();
    this.validate(true);
    this.showStatus('Back to the starting numbers.', 'success');
    this.root.querySelector<HTMLInputElement>('[data-number-input]')?.focus({ preventScroll: true });
  }

  private async copy(button: HTMLButtonElement): Promise<void> {
    if (!this.snapshot) return;
    clearTimeout(this.copyTimer);
    const text = this.options.formatCopy(this.snapshot.inputs, this.snapshot.result);
    const copied = await writeClipboard(text);
    const label = button.querySelector<HTMLElement>('[data-copy-label]');
    const announcement = this.root.querySelector<HTMLElement>('[data-copy-status]');
    if (label) label.textContent = copied ? 'Copied!' : 'Copy failed';
    if (announcement) {
      announcement.textContent = copied
        ? 'Result copied.'
        : 'Your browser blocked copying. Select the numbers and copy them by hand.';
    }
    this.copyTimer = setTimeout(() => {
      if (label) label.textContent = 'Copy result';
    }, 2000);
  }
}

/** Attaches one controller per calculator root; repeated initialization is safe. */
export function attachToolController<State extends ToolFormState, Inputs, Result>(
  options: ToolControllerOptions<State, Inputs, Result>,
): ToolFormController<State, Inputs, Result> | null {
  if (attachedRoots.has(options.root)) return null;
  attachedRoots.add(options.root);
  const controller = new ToolFormController(options);
  controller.start();
  return controller;
}
