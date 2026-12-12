import { DRIP_DEFAULT_FORM_STATE, calculateDripProjection, parseDripForm } from '../lib/calculators/drip';
import { createDripViewModel } from '../lib/calculators/drip-view';
import { initializeViewCalculator } from './view-calculator';

export function initializeDripCalculators(): void {
  initializeViewCalculator({
    toolId: 'drip',
    defaults: DRIP_DEFAULT_FORM_STATE,
    parse: parseDripForm,
    calculate: calculateDripProjection,
    createView: createDripViewModel,
    resetMessage: 'Reset to 100 shares at $25 with a $1.00 annual dividend.',
  });
}
