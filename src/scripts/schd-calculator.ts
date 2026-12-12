import {
  SCHD_DEFAULT_FORM_STATE,
  calculateSchdProjection,
  parseSchdForm,
} from '../lib/calculators/schd';
import { createSchdViewModel } from '../lib/calculators/schd-view';
import { initializeViewCalculator } from './view-calculator';

/** Initializes every SCHD calculator root on the page (normally one). */
export function initializeSchdCalculators(): void {
  initializeViewCalculator({
    toolId: 'schd',
    defaults: SCHD_DEFAULT_FORM_STATE,
    parse: parseSchdForm,
    calculate: calculateSchdProjection,
    createView: createSchdViewModel,
    resetMessage: 'Reset to the default SCHD assumptions.',
    invalidStatusMessage: 'Check the highlighted field. Results still show your last valid projection.',
  });
}
