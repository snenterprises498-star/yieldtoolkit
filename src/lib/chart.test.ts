import { describe, expect, it } from 'vitest';
import { buildGrowthChartGeometry, type GrowthChartInput } from './chart';

const fixture: GrowthChartInput = {
  title: 'Test growth',
  description: 'Two test series',
  years: [0, 1, 2, 3, 4],
  series: [
    { key: 'a', label: 'A', values: [100, 120, 150, 190, 240], lineStyle: 'solid', color: 'primary' },
    { key: 'b', label: 'B', values: [100, 110, 125, 145, 170], lineStyle: 'dashed', color: 'secondary' },
  ],
};

describe('SVG growth chart geometry', () => {
  it('creates both finite paths, axis ticks, and accurate final values at mobile width', () => {
    const geometry = buildGrowthChartGeometry(fixture, 280, 230);
    expect(geometry.paths).toHaveLength(2);
    expect(geometry.paths[1]?.endPoint.value).toBe(170);
    expect(geometry.yTicks).toHaveLength(5);
    expect(geometry.xTicks.at(-1)?.label).toBe('Yr 4');
    geometry.paths.forEach((path) => expect(path.d).not.toMatch(/NaN|Infinity/));
  });

  it('sanitizes non-finite samples and renders an all-zero chart safely', () => {
    const zero = buildGrowthChartGeometry({
      ...fixture,
      series: [{ ...fixture.series[0]!, values: [0, Number.NaN, 0, Number.POSITIVE_INFINITY, 0] }],
    });
    expect(zero.paths[0]?.d).not.toMatch(/NaN|Infinity/);
    expect(zero.yTicks.at(-1)?.value).toBe(1);
  });
});
