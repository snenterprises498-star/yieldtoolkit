import { SAFE_WITHDRAWAL_DEFAULT_FORM_STATE, calculateSafeWithdrawal, parseSafeWithdrawalForm } from '../lib/calculators/safe-withdrawal';
import { createSafeWithdrawalViewModel } from '../lib/calculators/safe-withdrawal-view';
import { initializeViewCalculator } from './view-calculator';

export function initializeSafeWithdrawalCalculators(): void {
  initializeViewCalculator({
    toolId: 'safe-withdrawal',
    defaults: SAFE_WITHDRAWAL_DEFAULT_FORM_STATE,
    parse: parseSafeWithdrawalForm,
    calculate: calculateSafeWithdrawal,
    createView: createSafeWithdrawalViewModel,
    resetMessage: 'Reset to a $1,000,000 corpus, 4% withdrawals, and a 30-year horizon.',
  });
}
