import { formatCompactCurrency, formatNumber, formatPercent } from './format';

export type ChartValueFormat = 'currency' | 'number' | 'percent';
export type ChartLineStyle = 'solid' | 'dashed';
export type ChartColorSlot = 'primary' | 'secondary';

export interface GrowthChartSeries {
  key: string;
  label: string;
  values: number[];
  lineStyle: ChartLineStyle;
  color: ChartColorSlot;
}

export interface GrowthChartInput {
  title: string;
  description: string;
  years: number[];
  series: GrowthChartSeries[];
  format?: ChartValueFormat;
  /** 'Age' when `years` holds ages instead of years from now. */
  unit?: 'Year' | 'Age';
  /** Optional first series index shown in the accessible table; charts still include Year 0. */
  tableStartIndex?: number;
}

export interface ChartPoint {
  x: number;
  y: number;
  value: number;
  year: number;
}

export interface ChartPath {
  key: string;
  d: string;
  points: ChartPoint[];
  endPoint: ChartPoint;
}

export interface ChartYTick {
  value: number;
  y: number;
  label: string;
}

export interface ChartXTick {
  year: number;
  x: number;
  label: string;
  anchor: 'start' | 'middle' | 'end';
}

export interface GrowthChartGeometry {
  width: number;
  height: number;
  plotLeft: number;
  plotRight: number;
  plotTop: number;
  plotBottom: number;
  baselineY: number;
  paths: ChartPath[];
  yTicks: ChartYTick[];
  xTicks: ChartXTick[];
}

/** Formats a chart tick using the series' declared unit. */
export function formatChartTick(value: number, format: ChartValueFormat = 'currency'): string {
  if (format === 'percent') return formatPercent(value, 0);
  if (format === 'number') return formatNumber(value, Math.abs(value) < 10 ? 1 : 0);
  return formatCompactCurrency(value, Math.abs(value) < 10 ? 2 : 1);
}

/** Row and axis label for one point: "Now", "Year 5", "Yr 5" or "Age 45". */
export function pointLabel(year: number, unit: GrowthChartInput['unit'], short = false): string {
  if (unit === 'Age') return `Age ${year}`;
  if (year === 0) return 'Now';
  return `${short ? 'Yr' : 'Year'} ${year}`;
}

function niceScale(maximum: number): { ceiling: number; step: number } {
  if (!Number.isFinite(maximum) || maximum <= 0) return { ceiling: 1, step: 0.25 };
  const roughStep = (maximum * 1.06) / 4;
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const normalized = roughStep / magnitude;
  const factor = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = factor * magnitude;
  return { ceiling: step * 4, step };
}

function rounded(value: number): number {
  return Math.round(value * 100) / 100;
}

/**
 * Maps year/value series into an SVG coordinate system with a zero baseline and four nice Y intervals.
 * All non-finite samples are sanitized to zero so generated path strings never contain NaN/Infinity.
 */
export function buildGrowthChartGeometry(
  input: GrowthChartInput,
  requestedWidth = 640,
  requestedHeight = 280,
): GrowthChartGeometry {
  const width = Math.max(260, Math.round(requestedWidth));
  const height = Math.max(210, Math.round(requestedHeight));
  const plotLeft = width < 360 ? 46 : 58;
  const plotRight = width - 16;
  const plotTop = 18;
  const plotBottom = height - 38;
  const plotWidth = Math.max(1, plotRight - plotLeft);
  const plotHeight = Math.max(1, plotBottom - plotTop);
  const years = input.years.map((year) => (Number.isFinite(year) ? year : 0));
  const lastIndex = Math.max(0, years.length - 1);
  const cleanSeries = input.series.map((series) =>
    years.map((_, index) => {
      const value = series.values[index] ?? 0;
      return Number.isFinite(value) ? value : 0;
    }),
  );
  const maximum = Math.max(0, ...cleanSeries.flat());
  const { ceiling, step } = niceScale(maximum);

  const paths: ChartPath[] = input.series.map((series, seriesIndex) => {
    const values = cleanSeries[seriesIndex] ?? years.map(() => 0);
    const points = years.map((year, index) => {
      const value = values[index] ?? 0;
      const x = plotLeft + (lastIndex === 0 ? 0 : (index / lastIndex) * plotWidth);
      const y = plotBottom - (value / ceiling) * plotHeight;
      return { x: rounded(x), y: rounded(y), value, year };
    });
    const fallbackPoint: ChartPoint = {
      x: plotLeft,
      y: plotBottom,
      value: 0,
      year: years[0] ?? 0,
    };
    const endPoint = points[points.length - 1] ?? fallbackPoint;
    const d = points.length
      ? points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x} ${point.y}`).join(' ')
      : `M${plotLeft} ${plotBottom}`;
    return { key: series.key, d, points, endPoint };
  });

  const yTicks: ChartYTick[] = Array.from({ length: 5 }, (_, index) => {
    const value = step * index;
    return {
      value,
      y: rounded(plotBottom - (value / ceiling) * plotHeight),
      label: formatChartTick(value, input.format),
    };
  });

  const candidateIndices = lastIndex <= 4
    ? years.map((_, index) => index)
    : width < 440
      ? [0, Math.round(lastIndex / 2), lastIndex]
      : [0, Math.round(lastIndex * 0.25), Math.round(lastIndex * 0.5), Math.round(lastIndex * 0.75), lastIndex];
  const uniqueIndices = [...new Set(candidateIndices)].sort((a, b) => a - b);
  const xTicks: ChartXTick[] = uniqueIndices.map((index, tickIndex) => {
    const point = paths[0]?.points[index];
    const year = years[index] ?? index;
    return {
      year,
      x: point?.x ?? plotLeft,
      label: pointLabel(year, input.unit, true),
      anchor: tickIndex === 0 ? 'start' : index === lastIndex ? 'end' : 'middle',
    };
  });

  return {
    width,
    height,
    plotLeft,
    plotRight,
    plotTop,
    plotBottom,
    baselineY: plotBottom,
    paths,
    yTicks,
    xTicks,
  };
}
