export const SITE = {
  name: 'YieldToolkit',
  url: 'https://yieldtoolkit.com',
  description:
    'Free dividend and investing calculators that run entirely in your browser. Plan dividend income, compounding, retirement, and more.',
  defaultCurrency: 'USD',
  themeStorageKey: 'yieldtoolkit-theme',
} as const;

export type ToolCategory = 'Dividend income' | 'Build & compound' | 'Retirement & returns';

export interface Tool {
  title: string;
  shortTitle: string;
  href: string;
  description: string;
  category: ToolCategory;
  featured?: boolean;
  live?: boolean;
}

export const toolCategories: ToolCategory[] = [
  'Dividend income',
  'Build & compound',
  'Retirement & returns',
];

export const tools: Tool[] = [
  {
    title: 'SCHD Dividend Calculator',
    shortTitle: 'SCHD Dividend',
    href: '/schd-dividend-calculator/',
    description: 'Estimate income and reinvested growth from an SCHD position.',
    category: 'Dividend income',
    featured: true,
    live: true,
  },
  {
    title: 'DRIP Calculator',
    shortTitle: 'DRIP',
    href: '/drip-calculator/',
    description: 'See how reinvested dividends can compound share count and income.',
    category: 'Build & compound',
    featured: true,
    live: true,
  },
  {
    title: 'Monthly Dividend Income Calculator',
    shortTitle: 'Monthly Income',
    href: '/monthly-dividend-income-calculator/',
    description: 'Translate an annual income goal into a monthly portfolio target.',
    category: 'Dividend income',
    featured: true,
    live: true,
  },
  {
    title: 'Portfolio Dividend Yield Calculator',
    shortTitle: 'Portfolio Yield',
    href: '/portfolio-dividend-yield-calculator/',
    description: 'Find the weighted yield and annual income across your holdings.',
    category: 'Dividend income',
    featured: true,
    live: true,
  },
  {
    title: 'Single Stock Dividend Calculator',
    shortTitle: 'Single Stock',
    href: '/single-stock-dividend-calculator/',
    description: 'Work out dividend income from shares, price, and payout.',
    category: 'Dividend income',
    featured: true,
    live: true,
  },
  {
    title: 'Compound Interest Calculator',
    shortTitle: 'Compound Interest',
    href: '/compound-interest-calculator/',
    description: 'Project contributions and growth across different compounding schedules.',
    category: 'Build & compound',
    featured: true,
    live: true,
  },
  {
    title: 'FIRE Calculator',
    shortTitle: 'FIRE',
    href: '/fire-calculator/',
    description: 'Estimate your financial independence number and timeline.',
    category: 'Retirement & returns',
    featured: true,
    live: true,
  },
  {
    title: 'Safe Withdrawal Rate Calculator',
    shortTitle: 'Withdrawal Rate',
    href: '/safe-withdrawal-rate-calculator/',
    description: 'Test a retirement withdrawal rate against spending and time horizon.',
    category: 'Retirement & returns',
    featured: true,
    live: true,
  },
  {
    title: 'DCA Calculator',
    shortTitle: 'DCA',
    href: '/dca-calculator/',
    description: 'Model regular investments and the potential effect of steady buying.',
    category: 'Build & compound',
    featured: true,
    live: true,
  },
  {
    title: 'Average Cost Calculator',
    shortTitle: 'Average Cost',
    href: '/average-cost-calculator/',
    description: 'Calculate your average share cost across multiple purchases.',
    category: 'Build & compound',
    featured: true,
    live: true,
  },
  {
    title: 'Dividend Nest Egg Calculator',
    shortTitle: 'Dividend Nest Egg',
    href: '/dividend-nest-egg-calculator/',
    description: 'Estimate the portfolio needed to fund your target dividend income.',
    category: 'Build & compound',
    featured: true,
    live: true,
  },
  {
    title: '401(k) Calculator',
    shortTitle: '401(k)',
    href: '/401k-calculator/',
    description: 'Project retirement savings with contributions and employer matching.',
    category: 'Retirement & returns',
    featured: true,
    live: true,
  },
  {
    title: 'Real Return Calculator',
    shortTitle: 'Real Return',
    href: '/real-return-calculator/',
    description: 'Adjust investment returns for inflation to see purchasing-power growth.',
    category: 'Retirement & returns',
    featured: true,
    live: true,
  },
  {
    title: 'Dividend Growth Calculator',
    shortTitle: 'Dividend Growth',
    href: '/dividend-growth-calculator/',
    description: 'Explore how rising payouts can change income and yield on cost.',
    category: 'Dividend income',
    featured: true,
    live: true,
  },
  {
    title: 'Capital Gains Calculator',
    shortTitle: 'Capital Gains',
    href: '/capital-gains-calculator/',
    description: 'Estimate gain or loss after purchase price, sale price, and costs.',
    category: 'Retirement & returns',
    featured: true,
    live: true,
  },
  {
    title: 'Dividend Calculator',
    shortTitle: 'Dividend Calculator',
    href: '/dividend-calculator/',
    description: 'Project dividend income, reinvestment growth, and yield on cost from clear assumptions.',
    category: 'Dividend income',
    featured: true,
    live: true,
  },
];

export interface Guide {
  title: string;
  href: string;
  label: string;
  description: string;
}

export const guides: Guide[] = [
  {
    title: 'How to Use Dividend Calculators',
    href: '/guides/dividend-calculators-how-to/',
    label: 'Calculator field guide',
    description: 'Choose sensible inputs, stress-test your assumptions, and read results without false precision.',
  },
  {
    title: 'SCHD Dividend Investing Basics',
    href: '/guides/schd-dividend-investing-basics/',
    label: 'ETF foundations',
    description: 'Understand SCHD’s objective, payout rhythm, reinvestment trade-offs, and key risks.',
  },
];

export const pageLinks = [
  { title: 'Home', href: '/' },
  { title: 'About', href: '/about/' },
  { title: 'Contact', href: '/contact/' },
  { title: 'Privacy Policy', href: '/privacy-policy/' },
  { title: 'Terms & Disclaimer', href: '/terms-disclaimer/' },
] as const;

export const faqLink = { title: 'FAQ', href: '/faq/' } as const;

export const featuredTools = tools.filter((tool) => tool.featured);
export const additionalTools = tools.filter((tool) => !tool.featured);

export function isToolLive(tool: Tool): boolean {
  return tool.live === true;
}

export const dividendFooterTools = tools.filter((tool) =>
  [
    '/schd-dividend-calculator/',
    '/drip-calculator/',
    '/monthly-dividend-income-calculator/',
    '/portfolio-dividend-yield-calculator/',
    '/single-stock-dividend-calculator/',
    '/dividend-nest-egg-calculator/',
    '/dividend-growth-calculator/',
    '/dividend-calculator/',
  ].includes(tool.href),
);

export const wealthFooterTools = tools.filter(
  (tool) => !dividendFooterTools.some((dividendTool) => dividendTool.href === tool.href),
);

export function toolsByCategory(category: ToolCategory): Tool[] {
  return tools.filter((tool) => tool.category === category);
}

export const allSitemapUrls = [
  ...pageLinks.map((page) => page.href),
  ...tools.map((tool) => tool.href),
  ...guides.map((guide) => guide.href),
  faqLink.href,
];
