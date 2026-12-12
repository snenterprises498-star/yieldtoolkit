import { FIRE_DEFAULT_FORM_STATE, calculateFire, parseFireForm } from '../lib/calculators/fire';
import { createFireViewModel } from '../lib/calculators/fire-view';
import { initializeViewCalculator } from './view-calculator';

export function initializeFireCalculators(): void {
  initializeViewCalculator({
    toolId: 'fire',
    defaults: FIRE_DEFAULT_FORM_STATE,
    parse: parseFireForm,
    calculate: calculateFire,
    createView: createFireViewModel,
    resetMessage: 'Reset to $40,000 expenses, $100,000 saved, and $2,500 monthly savings.',
  });
}
