import {
  PORTFOLIO_YIELD_DEFAULT_FORM_STATE,
  calculatePortfolioYield,
  parsePortfolioYieldForm,
} from '../lib/calculators/portfolio-yield';
import { createPortfolioYieldViewModel } from '../lib/calculators/portfolio-yield-view';
import { initializeViewCalculator } from './view-calculator';

export function initializePortfolioYieldCalculators(): void {
  initializeViewCalculator({
    toolId: 'portfolio-yield',
    defaults: PORTFOLIO_YIELD_DEFAULT_FORM_STATE,
    parse: parsePortfolioYieldForm,
    calculate: calculatePortfolioYield,
    createView: createPortfolioYieldViewModel,
    resetMessage: 'Reset to $1,200 annual dividends on a $30,000 portfolio.',
  });
}
