import {
  MONTHLY_INCOME_DEFAULT_FORM_STATE,
  calculateMonthlyIncome,
  parseMonthlyIncomeForm,
} from '../lib/calculators/monthly-income';
import { createMonthlyIncomeViewModel } from '../lib/calculators/monthly-income-view';
import { initializeViewCalculator } from './view-calculator';

export function initializeMonthlyIncomeCalculators(): void {
  initializeViewCalculator({
    toolId: 'monthly-income',
    defaults: MONTHLY_INCOME_DEFAULT_FORM_STATE,
    parse: parseMonthlyIncomeForm,
    calculate: calculateMonthlyIncome,
    createView: createMonthlyIncomeViewModel,
    resetMessage: 'Reset to a $500 monthly income goal at a 4% yield.',
  });
}
