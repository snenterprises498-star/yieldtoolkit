import {
  SINGLE_STOCK_DEFAULT_FORM_STATE,
  calculateSingleStockDividend,
  parseSingleStockForm,
} from '../lib/calculators/single-stock';
import { createSingleStockViewModel } from '../lib/calculators/single-stock-view';
import { initializeViewCalculator } from './view-calculator';

export function initializeSingleStockCalculators(): void {
  initializeViewCalculator({
    toolId: 'single-stock',
    defaults: SINGLE_STOCK_DEFAULT_FORM_STATE,
    parse: parseSingleStockForm,
    calculate: calculateSingleStockDividend,
    createView: createSingleStockViewModel,
    resetMessage: 'Reset to $10,000 invested at $50 per share and $2.00 annual DPS.',
  });
}
