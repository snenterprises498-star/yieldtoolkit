/**
 * One dividend-paying holding, month by month. SCHD, VOO, JEPQ, JEPI, QQQI, SPYI and the DRIP
 * calculator all run on this, so the same inputs always give the same answer.
 *
 * Order of events in a month: the price moves, a payout arrives if the month closes a payout
 * period, a reinvested payout buys shares at that month's price, then the monthly addition buys
 * shares. New shares get their first payout in the next period.
 */
export interface HoldingInputs {
  shares: number;
  price: number;
  /** Dollars per share for the coming year. */
  annualDps: number;
  /** 5 means 5% a year; negative values are a falling price. */
  priceGrowthPercent: number;
  dividendGrowthPercent: number;
  years: number;
  /** 1, 2, 4 or 12. */
  paymentsPerYear: number;
  monthlyAdd: number;
  /** Taken out of every payout before it is reinvested or kept. */
  taxPercent: number;
}

export interface HoldingSide {
  shares: number;
  value: number;
  /** After-tax payouts received during this year only. */
  dividendsThisYear: number;
  dividendsTotal: number;
}

export interface HoldingYear {
  year: number;
  price: number;
  /** Payout per share during this year; for year 0 the starting rate. */
  dps: number;
  /** Starting value plus monthly additions so far. */
  invested: number;
  reinvest: HoldingSide;
  cash: HoldingSide;
}

export interface HoldingResult {
  years: HoldingYear[];
  end: HoldingYear;
}

const clamp = (value: number, min: number, max: number): number => (Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : min);

export function projectHolding(raw: HoldingInputs): HoldingResult {
  const start = {
    shares: clamp(raw.shares, 0, 1e12),
    price: clamp(raw.price, 0, 1e7),
    dps: clamp(raw.annualDps, 0, 1e6),
    priceGrowth: Number.isFinite(raw.priceGrowthPercent) ? clamp(raw.priceGrowthPercent, -50, 100) / 100 : 0,
    dividendGrowth: Number.isFinite(raw.dividendGrowthPercent) ? clamp(raw.dividendGrowthPercent, -50, 100) / 100 : 0,
    years: Math.floor(clamp(raw.years, 0, 50)),
    perYear: [1, 2, 4, 12].includes(raw.paymentsPerYear) ? raw.paymentsPerYear : 4,
    monthlyAdd: clamp(raw.monthlyAdd, 0, 1e9),
    kept: 1 - clamp(raw.taxPercent, 0, 100) / 100,
  };
  const monthsPerPayout = 12 / start.perYear;
  const side = (shares: number): HoldingSide => ({ shares, value: shares * start.price, dividendsThisYear: 0, dividendsTotal: 0 });
  const years: HoldingYear[] = [{
    year: 0, price: start.price, dps: start.dps, invested: start.shares * start.price, reinvest: side(start.shares), cash: side(start.shares),
  }];
  if (start.price === 0) return { years, end: years[0]! };

  let reinvestShares = start.shares;
  let cashShares = start.shares;
  let reinvestTotal = 0;
  let cashTotal = 0;

  for (let year = 1; year <= start.years; year += 1) {
    const dps = start.dps * (1 + start.dividendGrowth) ** (year - 1);
    let reinvestYear = 0;
    let cashYear = 0;
    let price = start.price;
    for (let month = 1; month <= 12; month += 1) {
      price = start.price * (1 + start.priceGrowth) ** (year - 1 + month / 12);
      if (month % monthsPerPayout === 0) {
        const perShare = (dps / start.perYear) * start.kept;
        const payout = reinvestShares * perShare;
        reinvestYear += payout;
        cashYear += cashShares * perShare;
        reinvestShares += payout / price;
      }
      reinvestShares += start.monthlyAdd / price;
      cashShares += start.monthlyAdd / price;
    }
    reinvestTotal += reinvestYear;
    cashTotal += cashYear;
    years.push({
      year,
      price,
      dps,
      invested: start.shares * start.price + start.monthlyAdd * 12 * year,
      reinvest: { shares: reinvestShares, value: reinvestShares * price, dividendsThisYear: reinvestYear, dividendsTotal: reinvestTotal },
      cash: { shares: cashShares, value: cashShares * price, dividendsThisYear: cashYear, dividendsTotal: cashTotal },
    });
  }
  return { years, end: years[years.length - 1]! };
}
