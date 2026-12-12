import { COMPOUND_INTEREST_DEFAULT_FORM_STATE, calculateCompoundInterest, parseCompoundInterestForm } from '../lib/calculators/compound-interest';
import { createCompoundInterestViewModel } from '../lib/calculators/compound-interest-view';
import { initializeViewCalculator } from './view-calculator';

export function initializeCompoundInterestCalculators(): void {
  initializeViewCalculator({
    toolId: 'compound-interest',
    defaults: COMPOUND_INTEREST_DEFAULT_FORM_STATE,
    parse: parseCompoundInterestForm,
    calculate: calculateCompoundInterest,
    createView: createCompoundInterestViewModel,
    resetMessage: 'Reset to $10,000 at 7% with monthly compounding for 10 years.',
  });
}
