import type { CalculatorDefinition } from '../lib/calculators/fields';
import { initializeGrowthCharts } from './growth-chart';
import { initializeViewCalculator } from './view-calculator';

type Loader = (root: HTMLElement) => Promise<CalculatorDefinition<any, any>>;

/** Each page downloads only its own calculator. */
const loaders: Record<string, Loader> = {
  fund: async () => (await import('../lib/calculators/fund')).fundCalculator(JSON.parse(document.querySelector('[data-fund-config]')!.textContent!)),
  drip: async () => (await import('../lib/calculators/drip')).calculator,
  dividend: async () => (await import('../lib/calculators/dividend')).calculator,
  'monthly-income': async () => (await import('../lib/calculators/monthly-income')).calculator,
  'live-off-dividends': async () => (await import('../lib/calculators/live-off-dividends')).calculator,
  'portfolio-yield': async () => (await import('../lib/calculators/portfolio-yield')).calculator,
  'stock-dividend': async () => (await import('../lib/calculators/stock-dividend')).calculator,
  'dividend-growth': async () => (await import('../lib/calculators/dividend-growth')).calculator,
  'yield-on-cost': async () => (await import('../lib/calculators/yield-on-cost')).calculator,
  dca: async () => (await import('../lib/calculators/dca')).calculator,
  compound: async () => (await import('../lib/calculators/compound-interest')).calculator,
  'average-cost': async () => (await import('../lib/calculators/average-cost')).calculator,
  'stock-split': async () => (await import('../lib/calculators/stock-split')).calculator,
  'stock-profit': async () => (await import('../lib/calculators/stock-profit')).calculator,
  'real-return': async () => (await import('../lib/calculators/real-return')).calculator,
  fire: async () => (await import('../lib/calculators/fire')).calculator,
  'coast-fire': async () => (await import('../lib/calculators/coast-fire')).calculator,
  'barista-fire': async () => (await import('../lib/calculators/barista-fire')).calculator,
  'fat-fire': async () => (await import('../lib/calculators/fat-fire')).calculator,
  'safe-withdrawal': async () => (await import('../lib/calculators/safe-withdrawal')).calculator,
  '401k': async () => (await import('../lib/calculators/401k')).calculator,
  'trump-account': async () => (await import('../lib/calculators/trump-account')).calculator,
};

let initialized = false;

export function initializeToolPages(): void {
  if (initialized) return;
  initialized = true;
  initializeGrowthCharts();
  document.querySelectorAll<HTMLElement>('[data-calculator]').forEach((root) => {
    const load = loaders[root.dataset.calculator!];
    if (!load) return;
    load(root).then((calculator) => {
      initializeViewCalculator(root, calculator);
      root.dataset.hydrated = 'true';
    }).catch(() => {
      root.dataset.hydrated = 'error';
      const status = root.querySelector<HTMLElement>('[data-tool-status]');
      if (!status) return;
      status.textContent = 'The calculator did not load, so changing the numbers will not update the result. Refresh the page to try again.';
      status.dataset.state = 'warning';
      status.hidden = false;
    });
  });
}
