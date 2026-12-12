import { formatCurrency, formatNumber, formatPercent } from '../format';
import {
  MONTHLY_INCOME_DATA_LAST_UPDATED,
  type MonthlyIncomeInputs,
  type MonthlyIncomeResult,
} from './monthly-income';
import type { CalculatorViewModel } from './view-model';

/** Pure display model for both monthly-goal and invested-capital modes. */
export function createMonthlyIncomeViewModel(
  inputs: MonthlyIncomeInputs,
  result: MonthlyIncomeResult,
): CalculatorViewModel {
  const investmentMode = inputs.mode === 'investment';
  const yieldText = formatPercent(result.annualYieldPercent / 100);
  const verdict = investmentMode
    ? `${formatCurrency(inputs.investment)} invested at a ${yieldText} yield represents ${formatCurrency(result.annualIncome)} per year, or ${formatCurrency(result.monthlyIncome)} per month on average.`
    : `A ${formatCurrency(inputs.targetMonthly)} monthly goal at a ${yieldText} yield requires ${formatCurrency(result.requiredInvestment)} before taxes, assuming the yield and principal stay steady.`;

  return {
    values: {
      'primary-label': investmentMode
        ? 'Estimated average monthly dividend income'
        : `Investment needed for ${formatCurrency(inputs.targetMonthly)}/month`,
      'primary-value': investmentMode
        ? formatCurrency(result.monthlyIncome)
        : formatCurrency(result.requiredInvestment),
      'primary-note': investmentMode
        ? `${formatCurrency(result.annualIncome)} annual income · ${formatCurrency(inputs.investment)} invested at ${yieldText}`
        : `${formatCurrency(result.annualIncome)} annual income goal · ${yieldText} assumed yield`,
      'monthly-income': formatCurrency(result.monthlyIncome),
      'annual-income': formatCurrency(result.annualIncome),
      'quarterly-income': formatCurrency(result.quarterlyIncome),
      'mode-badge': investmentMode ? 'Investment → income' : 'Income goal → investment',
      'investment-amount': formatCurrency(result.investment),
      'annual-yield': yieldText,
      'capital-multiple': `${formatNumber(result.annualIncomeMultiple, 2, 2)}×`,
      'income-per-10000': `${formatCurrency(result.annualIncomePer10000)} / year`,
      verdict,
    },
    labels: {
      'monthly-income': investmentMode ? 'Monthly avg.' : 'Monthly goal',
      'annual-income': investmentMode ? 'Annual income' : 'Annual goal',
      'quarterly-income': 'Quarterly avg.',
      'investment-amount': investmentMode ? 'Investment amount' : 'Required investment',
    },
    fieldVisibility: {
      targetMonthly: !investmentMode,
      investment: investmentMode,
    },
    copyText: [
      'YieldToolkit — Monthly Dividend Income Calculator',
      '',
      investmentMode
        ? `Mode: investment to income · ${formatCurrency(inputs.investment)} invested at ${yieldText}`
        : `Mode: monthly goal to investment · ${formatCurrency(inputs.targetMonthly)}/month goal at ${yieldText}`,
      `Investment ${investmentMode ? 'entered' : 'required'}: ${formatCurrency(result.investment)}`,
      `Income: ${formatCurrency(result.monthlyIncome)}/month average · ${formatCurrency(result.quarterlyIncome)}/quarter average · ${formatCurrency(result.annualIncome)}/year`,
      `Capital multiple: ${formatNumber(result.annualIncomeMultiple, 2, 2)}× annual income · ${formatCurrency(result.annualIncomePer10000)} annual income per $10,000 at this yield`,
      '',
      `Static planning assumptions; data last updated ${MONTHLY_INCOME_DATA_LAST_UPDATED}. Monthly figures are annual income ÷ 12.`,
      'Educational only — not investment advice.',
      'https://yieldtoolkit.com/monthly-dividend-income-calculator/',
    ].join('\n'),
  };
}
