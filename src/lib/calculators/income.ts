export interface DividendIncome {
  annual: number;
  quarterly: number;
  monthly: number;
}

/** Formula: annual income = shares × annual DPS; quarterly = annual ÷ 4; monthly = annual ÷ 12. */
export function calculateDividendIncome(shares: number, annualDps: number): DividendIncome {
  const safeShares = Number.isFinite(shares) ? Math.max(0, shares) : 0;
  const safeDps = Number.isFinite(annualDps) ? Math.max(0, annualDps) : 0;
  const annual = safeShares * safeDps;
  return { annual, quarterly: annual / 4, monthly: annual / 12 };
}
