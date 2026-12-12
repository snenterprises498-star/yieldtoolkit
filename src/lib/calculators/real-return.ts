import {parseSafeNumber} from '../parse';
import {hasFieldErrors,validateNumericValue,type FieldErrors,type NumberValidationRules} from '../validation';
export const REAL_RETURN_DATA_LAST_UPDATED='Dec 2026';
export type RealReturnField='nominalPercent'|'inflationPercent'|'amount'|'years';
export type RealReturnFormState=Record<RealReturnField,string>;
export interface RealReturnInputs {nominalPercent:number;inflationPercent:number;amount:number;years:number}
export interface RealReturnResult {realPercent:number;realValue:number;nominalValue:number;powerChangePercent:number;years:number}
export const REAL_RETURN_DEFAULT_INPUTS:Readonly<RealReturnInputs>={nominalPercent:8,inflationPercent:3,amount:100000,years:10};
export const REAL_RETURN_DEFAULT_FORM_STATE:Readonly<RealReturnFormState>={nominalPercent:'8',inflationPercent:'3',amount:'100000',years:'10'};
const rules:Record<RealReturnField,NumberValidationRules>={nominalPercent:{label:'nominal annual return',min:-100,max:1000,emptyMessage:'Enter a nominal return.',minMessage:'Nominal return cannot be below -100%.'},inflationPercent:{label:'annual inflation',min:-99.99,max:1000,emptyMessage:'Enter inflation.',minMessage:'Inflation must be greater than -100%.'},amount:{label:'starting amount',min:0,max:1e12,emptyMessage:'Enter an amount.',minMessage:'Amount cannot be negative.'},years:{label:'years',min:0,max:100,integer:true,emptyMessage:'Enter a number of years.',minMessage:'Years cannot be negative.'}};
export function parseRealReturnForm(state:RealReturnFormState){const values=Object.fromEntries(Object.entries(state).map(([k,v])=>[k,parseSafeNumber(v)])) as Record<RealReturnField,number|null>;const errors:FieldErrors<RealReturnField>={};for(const field of Object.keys(rules) as RealReturnField[]){const msg=validateNumericValue(values[field],rules[field]);if(msg)errors[field]=msg;}if(hasFieldErrors(errors))return{isValid:false,errors,inputs:null};return{isValid:true,errors,inputs:values as RealReturnInputs};}
/** Fisher equation: real = ((1 + nominal) / (1 + inflation)) − 1. */
export function calculateRealReturn(input:RealReturnInputs):RealReturnResult {const n=input.nominalPercent/100,i=input.inflationPercent/100;const real=(1+n)/(1+i)-1;const realValue=input.amount*(1+real)**input.years;const nominalValue=input.amount*(1+n)**input.years;return{realPercent:real*100,realValue,nominalValue,powerChangePercent:input.amount===0?0:(realValue/input.amount-1)*100,years:input.years};}
