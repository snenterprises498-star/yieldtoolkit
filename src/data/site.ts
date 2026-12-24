export const SITE = {
  name: 'YieldToolkit',
  url: 'https://yieldtoolkit.com',
  description: 'Free dividend calculators for income, DRIP growth, yield and retirement planning. Every formula shown, no signup, runs in your browser.',
  themeStorageKey: 'yieldtoolkit-theme',
} as const;

export type ToolCategory = 'ETF dividends' | 'Dividend income' | 'Growth and trading' | 'Retirement and FIRE';

export interface Tool {
  title: string;
  /** Menu label. */
  shortTitle: string;
  href: string;
  /** What the visitor gets, in one short sentence. */
  description: string;
  category: ToolCategory;
}

export const toolCategories: { name: ToolCategory; description: string }[] = [
  { name: 'ETF dividends', description: 'Real payout history for one fund, with a calculator that already has its numbers in it.' },
  { name: 'Dividend income', description: 'Any stock, fund or portfolio. You bring the yield or the payout.' },
  { name: 'Growth and trading', description: 'Regular investing, average cost, splits and profit.' },
  { name: 'Retirement and FIRE', description: 'How much you need, when you get there and how long it lasts.' },
];

export const tools: Tool[] = [
  { title: 'SCHD Dividend Calculator', shortTitle: 'SCHD', href: '/schd-dividend-calculator/', category: 'ETF dividends', description: 'SCHD income by month, quarter and year, with or without DRIP.' },
  { title: 'VOO Calculator', shortTitle: 'VOO', href: '/voo-dividend-calculator/', category: 'ETF dividends', description: 'VOO growth and dividends when you invest a sum or a bit every month.' },
  { title: 'JEPQ Dividend Calculator', shortTitle: 'JEPQ', href: '/jepq-dividend-calculator/', category: 'ETF dividends', description: 'JEPQ monthly income and the shares you need for a target.' },
  { title: 'JEPI Dividend Calculator', shortTitle: 'JEPI', href: '/jepi-dividend-calculator/', category: 'ETF dividends', description: 'JEPI monthly income, last 12 payouts and shares needed.' },
  { title: 'QQQI Dividend Calculator', shortTitle: 'QQQI', href: '/qqqi-dividend-calculator/', category: 'ETF dividends', description: 'QQQI monthly income, and what a falling share price does to it.' },
  { title: 'SPYI Dividend Calculator', shortTitle: 'SPYI', href: '/spyi-dividend-calculator/', category: 'ETF dividends', description: 'SPYI monthly income, 2027 pay dates and full payout history.' },

  { title: 'Dividend Calculator', shortTitle: 'Dividend Calculator', href: '/dividend-calculator/', category: 'Dividend income', description: 'Yearly income from any amount and yield, with DRIP and monthly deposits.' },
  { title: 'DRIP Calculator', shortTitle: 'DRIP', href: '/drip-calculator/', category: 'Dividend income', description: 'What reinvested dividends add compared with taking the cash.' },
  { title: 'Monthly Dividend Calculator', shortTitle: 'Monthly Income', href: '/monthly-dividend-income-calculator/', category: 'Dividend income', description: 'How much to invest for $100, $1,000 or $5,000 a month.' },
  { title: 'Live Off Dividends Calculator', shortTitle: 'Live Off Dividends', href: '/live-off-dividends-calculator/', category: 'Dividend income', description: 'The portfolio that covers your bills, and how long it takes to build.' },
  { title: 'Portfolio Dividend Calculator', shortTitle: 'Portfolio Yield', href: '/portfolio-dividend-yield-calculator/', category: 'Dividend income', description: 'Add your holdings and see the yield and income of all of them together.' },
  { title: 'Stock Dividend Calculator', shortTitle: 'Stock Dividend', href: '/single-stock-dividend-calculator/', category: 'Dividend income', description: 'Yield and income for one stock from its price and payout.' },
  { title: 'Dividend Growth Calculator', shortTitle: 'Dividend Growth', href: '/dividend-growth-calculator/', category: 'Dividend income', description: 'Future income from a growth rate, or the growth rate from two payouts.' },
  { title: 'Yield on Cost Calculator', shortTitle: 'Yield on Cost', href: '/yield-on-cost-calculator/', category: 'Dividend income', description: 'What your old shares pay on the price you gave for them.' },

  { title: 'DCA Calculator', shortTitle: 'DCA', href: '/dca-calculator/', category: 'Growth and trading', description: 'Investing the same amount every week, two weeks or month.' },
  { title: 'Average Down Calculator', shortTitle: 'Average Down', href: '/average-cost-calculator/', category: 'Growth and trading', description: 'Your average price per share and how many shares would lower it.' },
  { title: 'Stock Split Calculator', shortTitle: 'Stock Split', href: '/stock-split-calculator/', category: 'Growth and trading', description: 'Shares, price and cost basis after a reverse or forward split.' },
  { title: 'Stock Profit Calculator', shortTitle: 'Stock Profit', href: '/capital-gains-calculator/', category: 'Growth and trading', description: 'Profit, total return and yearly return on a stock you sold.' },
  { title: 'Compound Interest Calculator', shortTitle: 'Compound Interest', href: '/compound-interest-calculator/', category: 'Growth and trading', description: 'Savings growth with monthly deposits and any compounding schedule.' },
  { title: 'Inflation-Adjusted Return Calculator', shortTitle: 'Real Return', href: '/real-return-calculator/', category: 'Growth and trading', description: 'What your return is worth after prices go up.' },

  { title: 'FIRE Number Calculator', shortTitle: 'FIRE Number', href: '/fire-calculator/', category: 'Retirement and FIRE', description: 'The savings that let you stop working, and the date you reach them.' },
  { title: 'Coast FIRE Calculator', shortTitle: 'Coast FIRE', href: '/coast-fire-calculator/', category: 'Retirement and FIRE', description: 'When you can stop saving and let the money grow on its own.' },
  { title: 'Barista FIRE Calculator', shortTitle: 'Barista FIRE', href: '/barista-fire-calculator/', category: 'Retirement and FIRE', description: 'Leaving full-time work with part-time pay and health insurance counted.' },
  { title: 'Fat FIRE Calculator', shortTitle: 'Fat FIRE', href: '/fat-fire-calculator/', category: 'Retirement and FIRE', description: 'Early retirement on a big budget, after tax, with the years before 59½.' },
  { title: 'Safe Withdrawal Rate Calculator', shortTitle: 'Withdrawal Rate', href: '/safe-withdrawal-rate-calculator/', category: 'Retirement and FIRE', description: 'How long savings last at 4% or any other rate.' },
  { title: '401(k) Calculator', shortTitle: '401(k)', href: '/401k-calculator/', category: 'Retirement and FIRE', description: 'Your balance at retirement with employer match and IRS limits.' },
  { title: 'Trump Account Calculator', shortTitle: 'Trump Account', href: '/trump-account-calculator/', category: 'Retirement and FIRE', description: "A child's account at 18, with the $1,000 government deposit." },
];

export const toolsByCategory = (category: ToolCategory): Tool[] => tools.filter((tool) => tool.category === category);

/** Cards for the "Related calculators" list. A wrong address fails the build. */
export const related = (...hrefs: string[]): Tool[] => hrefs.map((href) => {
  const tool = tools.find((item) => item.href === href);
  if (!tool) throw new Error(`No calculator at ${href}`);
  return tool;
});

export const guides = [
  { title: 'How to Use a Dividend Calculator', href: '/guides/dividend-calculators-how-to/', description: 'Where to find each number, a worked example and the mistakes to avoid.' },
  { title: 'How SCHD Works', href: '/guides/schd-dividend-investing-basics/', description: 'How it picks its 100 stocks, when it pays and where it can disappoint.' },
];

export const pageLinks = [
  { title: 'About', href: '/about/' },
  { title: 'Contact', href: '/contact/' },
  { title: 'FAQ', href: '/faq/' },
  { title: 'Privacy Policy', href: '/privacy-policy/' },
  { title: 'Terms & Disclaimer', href: '/terms-disclaimer/' },
];
