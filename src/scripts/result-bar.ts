/** On phones the result sits far below the form. This keeps the main number in view while someone edits. */
export function initializeResultBar(root: HTMLElement): void {
  const bar = root.querySelector<HTMLElement>('[data-result-bar]');
  const primary = root.querySelector<HTMLElement>('[data-result-value="primary-value"]');
  const form = root.querySelector<HTMLElement>('[data-tool-form]');
  if (!bar || !primary || !form || typeof IntersectionObserver === 'undefined') return;

  const label = bar.querySelector<HTMLElement>('[data-bar-label]')!;
  const value = bar.querySelector<HTMLElement>('[data-bar-value]')!;
  const sync = () => {
    label.textContent = root.querySelector('[data-result-value="primary-label"]')?.textContent ?? '';
    value.textContent = primary.textContent;
  };
  sync();
  root.addEventListener('yieldtoolkit:calculated', sync);

  let formVisible = false;
  let resultVisible = false;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (entry.target === form) formVisible = entry.isIntersecting;
      else resultVisible = entry.isIntersecting;
    }
    bar.hidden = !formVisible || resultVisible;
  });
  observer.observe(form);
  observer.observe(primary);
}
