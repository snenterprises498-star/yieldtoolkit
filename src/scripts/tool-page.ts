import { initializeGrowthCharts } from './growth-chart';

let initialized = false;

async function initializeCalculator(toolId: string): Promise<void> {
  switch (toolId) {
    case 'schd':
      (await import('./schd-calculator')).initializeSchdCalculators();
      return;
    case 'drip':
      (await import('./drip-calculator')).initializeDripCalculators();
      return;
    case 'monthly-income':
      (await import('./monthly-income-calculator')).initializeMonthlyIncomeCalculators();
      return;
    case 'portfolio-yield':
      (await import('./portfolio-yield-calculator')).initializePortfolioYieldCalculators();
      return;
    case 'single-stock':
      (await import('./single-stock-calculator')).initializeSingleStockCalculators();
      return;
    case 'compound-interest':
      (await import('./compound-interest-calculator')).initializeCompoundInterestCalculators();
      return;
    case 'fire':
      (await import('./fire-calculator')).initializeFireCalculators();
      return;
    case 'safe-withdrawal':
      (await import('./safe-withdrawal-calculator')).initializeSafeWithdrawalCalculators();
      return;
    case 'dca':
      (await import('./dca-calculator')).initializeDcaCalculators();
      return;
    case 'average-cost':
      (await import('./average-cost-calculator')).initializeAverageCostCalculators();
      return;
    case 'dividend-nest-egg':
      (await import('./dividend-nest-egg-calculator')).initializeDividendNestEggCalculators();
      return;
    case '401k':
      (await import('./401k-calculator')).initializeFourOhOneKCalculators();
      return;
    case 'real-return':
      (await import('./real-return-calculator')).initializeRealReturnCalculators();
      return;
    case 'dividend-growth':
      (await import('./dividend-growth-calculator')).initializeDividendGrowthCalculators();
      return;
    case 'capital-gains':
      (await import('./capital-gains-calculator')).initializeCapitalGainsCalculators();
      return;
    case 'dividend-calculator':
      (await import('./dividend-calculator')).initializeDividendCalculators();
      return;
    default:
      return;
  }
}

/** Hydrates SSR charts first, then lazy-loads only the calculator engine present on the page. */
export function initializeToolPages(): void {
  if (initialized) return;
  initialized = true;
  initializeGrowthCharts();
  document.querySelectorAll<HTMLElement>('[data-calculator]').forEach((root) => {
    const toolId = root.dataset.calculator;
    if (!toolId) return;
    void initializeCalculator(toolId).then(() => {
      root.dataset.hydrated = 'true';
    }).catch(() => {
      root.dataset.hydrated = 'error';
      const status = root.querySelector<HTMLElement>('[data-tool-status]');
      if (status) {
        status.textContent = 'Interactive updates could not start. The worked result remains available; refresh to try again.';
        status.dataset.state = 'warning';
        status.hidden = false;
      }
    });
  });
}
