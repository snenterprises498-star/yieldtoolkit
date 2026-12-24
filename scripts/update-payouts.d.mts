import type { Fund, Payout, PayoutDate } from '../src/data/funds';
export function mergeFund(ticker: string, fund: Fund, fresh: { payouts: Payout[]; schedule?: PayoutDate[]; price?: number; priceDate?: string | null }, today: string): { fund: Fund; added: number; changed: boolean };
export function stringify(funds: Record<string, Fund>): string;
