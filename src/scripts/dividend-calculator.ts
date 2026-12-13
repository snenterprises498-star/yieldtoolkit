import {
  DIVIDEND_CALCULATOR_DEFAULT_FORM_STATE,
  calculateDividendProjection,
  parseDividendCalculatorForm,
} from '../lib/calculators/dividend-calculator';
import { createDividendCalculatorViewModel } from '../lib/calculators/dividend-calculator-view';
import { initializeViewCalculator } from './view-calculator';

export function initializeDividendCalculators(): void {
  initializeViewCalculator({
    toolId: 'dividend-calculator',
    defaults: DIVIDEND_CALCULATOR_DEFAULT_FORM_STATE,
    parse: parseDividendCalculatorForm,
    calculate: calculateDividendProjection,
    createView: createDividendCalculatorViewModel,
    resetMessage: 'Reset to $10,000, 4% yield, 10 years, 3% dividend growth, and DRIP on.',
  });
}
