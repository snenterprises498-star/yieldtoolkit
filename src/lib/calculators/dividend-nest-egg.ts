import { parseSafeNumber } from '../parse';
import { hasFieldErrors, validateNumericValue, type FieldErrors, type NumberValidationRules } from '../validation';
export const DIVIDEND_NEST_EGG_DATA_LAST_UPDATED = 'Dec 2026';
export type NestEggField = 'corpus' | 'incomeGoal' | 'annualYieldPercent';
export type NestEggFormState = Record<NestEggField, string> & { reverseMode: boolean; goalPeriod: string };
export interface NestEggInputs { mode: 'corpus' | 'goal'; corpus: number; incomeGoal: number; goalPeriod: 'annual' | 'monthly'; annualYieldPercent: number }
export interface NestEggResult { mode: NestEggInputs['mode']; incomeAnnual: number; incomeMonthly: number; corpusNeeded: number; yieldPercent: number }
export const DIVIDEND_NEST_EGG_DEFAULT_INPUTS: Readonly<NestEggInputs> = { mode: 'corpus', corpus: 500000, incomeGoal: 20000, goalPeriod: 'annual', annualYieldPercent: 4 };
export const DIVIDEND_NEST_EGG_DEFAULT_FORM_STATE: Readonly<NestEggFormState> = { corpus: '500000', incomeGoal: '20000', goalPeriod: 'annual', annualYieldPercent: '4', reverseMode: false };
const rules: Record<NestEggField, NumberValidationRules> = {
 corpus: { label: 'a target portfolio corpus', min: 0, max: 1e12, emptyMessage: 'Enter a target corpus.', minMessage: 'Corpus cannot be negative.' },
 incomeGoal: { label: 'an income goal', min: 0, max: 1e10, emptyMessage: 'Enter an income goal.', minMessage: 'Income cannot be negative.' },
 annualYieldPercent: { label: 'an annual yield', exclusiveMin: 0, max: 100, emptyMessage: 'Enter an annual yield.', minMessage: 'Yield must be greater than 0', maxMessage: 'Yield must be 100% or less.' },
};
export function parseDividendNestEggForm(state: NestEggFormState) {
 const corpus=parseSafeNumber(state.corpus), incomeGoal=parseSafeNumber(state.incomeGoal), annualYieldPercent=parseSafeNumber(state.annualYieldPercent); const errors: FieldErrors<NestEggField>={};
 for (const field of ['annualYieldPercent', state.reverseMode?'incomeGoal':'corpus'] as NestEggField[]) { const msg=validateNumericValue(({corpus,incomeGoal,annualYieldPercent})[field],rules[field]); if(msg) errors[field]=msg; }
 if(state.goalPeriod!=='annual'&&state.goalPeriod!=='monthly') errors.incomeGoal='Choose annual or monthly income.';
 if(hasFieldErrors(errors)) return {isValid:false,errors,inputs:null};
 return {isValid:true,errors,inputs:{mode:state.reverseMode?'goal' as const:'corpus' as const,corpus:corpus!,incomeGoal:incomeGoal!,goalPeriod:state.goalPeriod as 'annual'|'monthly',annualYieldPercent:annualYieldPercent!}};
}
export function calculateDividendNestEgg(input:NestEggInputs):NestEggResult {
 const yieldDecimal=Number.isFinite(input.annualYieldPercent)&&input.annualYieldPercent>0?Math.min(100,input.annualYieldPercent)/100:0;
 const corpus=Math.max(0,Number.isFinite(input.corpus)?input.corpus:0), goal=Math.max(0,Number.isFinite(input.incomeGoal)?input.incomeGoal:0);
 const incomeAnnual=input.mode==='corpus'?corpus*yieldDecimal:(input.goalPeriod==='monthly'?goal*12:goal);
 const corpusNeeded=yieldDecimal>0?(input.mode==='goal'?incomeAnnual/yieldDecimal:corpus):0;
 return {mode:input.mode,incomeAnnual,incomeMonthly:incomeAnnual/12,corpusNeeded,yieldPercent:yieldDecimal*100};
}
