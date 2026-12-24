import { buildGrowthChartGeometry, pointLabel, type GrowthChartInput } from '../lib/chart';
import { formatCurrency, formatNumber, formatPercent } from '../lib/format';

interface ChartState {
  data: GrowthChartInput;
  width: number;
}

const states = new WeakMap<HTMLElement, ChartState>();
const initialized = new WeakSet<HTMLElement>();

function formatTableValue(value: number, format: GrowthChartInput['format']): string {
  if (format === 'percent') return formatPercent(value);
  if (format === 'number') return formatNumber(value);
  return formatCurrency(value);
}

function appendCell(row: HTMLTableRowElement, tag: 'th' | 'td', text: string): void {
  const cell = document.createElement(tag);
  cell.textContent = text;
  if (tag === 'th') cell.scope = 'row';
  row.append(cell);
}

/** Re-renders one inline SVG chart and its accessible table from typed client-side data. */
export function updateGrowthChart(root: HTMLElement, data: GrowthChartInput, updateTable = true): void {
  const stage = root.querySelector<HTMLElement>('[data-chart-stage]');
  const svg = root.querySelector<SVGSVGElement>('[data-chart-svg]');
  if (!stage || !svg) return;

  const measuredWidth = Math.round(stage.getBoundingClientRect().width);
  const width = Math.max(260, measuredWidth || 640);
  const height = width < 400 ? 230 : width < 760 ? 265 : 290;
  states.set(root, { data, width });
  const geometry = buildGrowthChartGeometry(data, width, height);
  const format = data.format ?? 'currency';

  svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  svg.style.aspectRatio = `${width} / ${height}`;
  root.querySelector<HTMLElement>('[data-chart-heading]')!.textContent = data.title;
  root.querySelector<SVGDescElement>('[data-chart-description]')!.textContent = data.description;

  root.querySelectorAll<SVGGElement>('[data-y-tick]').forEach((group, index) => {
    const tick = geometry.yTicks[index];
    if (!tick) return;
    const line = group.querySelector<SVGLineElement>('[data-y-gridline]')!;
    const label = group.querySelector<SVGTextElement>('[data-y-label]')!;
    line.setAttribute('x1', String(geometry.plotLeft));
    line.setAttribute('x2', String(geometry.plotRight));
    line.setAttribute('y1', String(tick.y));
    line.setAttribute('y2', String(tick.y));
    label.setAttribute('x', String(geometry.plotLeft - 9));
    label.setAttribute('y', String(tick.y + 4));
    label.textContent = tick.label;
  });

  root.querySelectorAll<SVGTextElement>('[data-x-tick]').forEach((label, index) => {
    const tick = geometry.xTicks[index];
    if (!tick) {
      label.style.display = 'none';
      return;
    }
    label.style.display = '';
    label.setAttribute('x', String(tick.x));
    label.setAttribute('y', String(height - 10));
    label.setAttribute('text-anchor', tick.anchor);
    label.textContent = tick.label;
  });

  data.series.forEach((series) => {
    const path = geometry.paths.find((item) => item.key === series.key);
    if (!path) return;
    root.querySelector<SVGPathElement>(`[data-series-path="${series.key}"]`)?.setAttribute('d', path.d);
    const endpoint = root.querySelector<SVGCircleElement>(`[data-series-end="${series.key}"]`);
    endpoint?.setAttribute('cx', String(path.endPoint.x));
    endpoint?.setAttribute('cy', String(path.endPoint.y));
    const finalLabel = root.querySelector<HTMLElement>(`[data-chart-final="${series.key}"]`);
    if (finalLabel) finalLabel.textContent = formatTableValue(path.endPoint.value, format);
    const column = root.querySelector<HTMLElement>(`[data-chart-column="${series.key}"]`);
    if (column) column.textContent = series.label;
  });

  const tableBody = updateTable ? root.querySelector<HTMLTableSectionElement>('[data-chart-table-body]') : null;
  if (tableBody) {
    const fragment = document.createDocumentFragment();
    const tableStartIndex = Math.max(0, Math.floor(data.tableStartIndex ?? 0));
    data.years.forEach((year, rowIndex) => {
      if (rowIndex < tableStartIndex) return;
      const row = document.createElement('tr');
      appendCell(row, 'th', pointLabel(year, data.unit));
      data.series.forEach((series) => {
        appendCell(row, 'td', formatTableValue(series.values[rowIndex] ?? 0, format));
      });
      fragment.append(row);
    });
    tableBody.replaceChildren(fragment);
  }
}

/** Initializes SSR charts and keeps their SVG coordinate systems matched to rendered width. */
export function initializeGrowthCharts(): void {
  document.querySelectorAll<HTMLElement>('[data-growth-chart]').forEach((root) => {
    if (initialized.has(root)) return;
    initialized.add(root);

    const serialized = root.querySelector<HTMLScriptElement>('[data-chart-config]')?.textContent;
    if (serialized) {
      try {
        const data = JSON.parse(serialized) as GrowthChartInput;
        updateGrowthChart(root, data);
      } catch {
        // SSR SVG and table remain usable if malformed optional JSON is encountered.
      }
    }

    const stage = root.querySelector<HTMLElement>('[data-chart-stage]');
    if (!stage || typeof ResizeObserver === 'undefined') return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const state = states.get(root);
        const width = Math.max(260, Math.round(stage.getBoundingClientRect().width));
        if (state && width !== state.width) updateGrowthChart(root, state.data, false);
      });
    });
    observer.observe(stage);
  });
}
