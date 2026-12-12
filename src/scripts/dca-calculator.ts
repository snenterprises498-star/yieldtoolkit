import { DCA_DEFAULT_FORM_STATE, calculateDca, parseDcaForm } from '../lib/calculators/dca';
import { createDcaViewModel } from '../lib/calculators/dca-view';
import { initializeViewCalculator } from './view-calculator';

export function initializeDcaCalculators(): void {
  initializeViewCalculator({
    toolId: 'dca',
    defaults: DCA_DEFAULT_FORM_STATE,
    parse: parseDcaForm,
    calculate: calculateDca,
    createView: createDcaViewModel,
    resetMessage: 'Reset to $500 monthly for 20 years at a 7% annual return.',
  });
}
