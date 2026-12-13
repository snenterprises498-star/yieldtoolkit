import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { applyThemeAndReload, contrastRatio, layoutAudit, monitorPage, verifyDebouncedInput, type PageMonitor } from './audit-utils';
import { isToolLive, tools } from '../src/data/site';

const auditDir = path.resolve(process.env.AUDIT_DIR ?? 'audit/step-4');
const origin = 'http://127.0.0.1:4321';
const evidence: Record<string, unknown> = {};
const monitors: Array<{ test: string; monitor: PageMonitor }> = [];
const axeTags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'];

const pages = [
  {
    id: 'compound-interest',
    path: '/compound-interest-calculator/',
    title: 'Compound Interest Calculator | YieldToolkit',
    h1: 'Compound Interest Calculator',
    primary: '$20,096.61',
    example: '$106,639.02',
    articleAnchor: '$36,639.02',
    related: ['/dca-calculator/', '/real-return-calculator/'],
    chartRows: 11,
    chartSegments: 10,
    professionalNotice: false,
  },
  {
    id: 'fire',
    path: '/fire-calculator/',
    title: 'FIRE Calculator | YieldToolkit',
    h1: 'FIRE Calculator',
    primary: '$1,000,000.00',
    example: '14 years, 3 months',
    articleAnchor: '$1,000,499.54',
    related: ['/safe-withdrawal-rate-calculator/', '/401k-calculator/', '/dividend-nest-egg-calculator/'],
    chartRows: 16,
    chartSegments: 15,
    professionalNotice: true,
  },
  {
    id: 'safe-withdrawal',
    path: '/safe-withdrawal-rate-calculator/',
    title: 'Safe Withdrawal Rate Calculator | YieldToolkit',
    h1: 'Safe Withdrawal Rate Calculator',
    primary: '$40,000.00',
    example: '$2,710,310.63',
    articleAnchor: '$41,000',
    related: ['/fire-calculator/', '/401k-calculator/'],
    chartRows: 30,
    chartSegments: 30,
    professionalNotice: true,
  },
  {
    id: 'dca',
    path: '/dca-calculator/',
    title: 'DCA Calculator | YieldToolkit',
    h1: 'DCA Calculator',
    primary: '$260,463.33',
    example: '$260,463.33',
    articleAnchor: '$17,308.48',
    related: ['/compound-interest-calculator/', '/real-return-calculator/'],
    chartRows: 21,
    chartSegments: 20,
    professionalNotice: false,
  },
  {
    id: 'average-cost',
    path: '/average-cost-calculator/',
    title: 'Average Cost Calculator | YieldToolkit',
    h1: 'Average Cost Calculator',
    primary: '$53.3333',
    example: '$25.00',
    articleAnchor: '3.125%',
    related: ['/single-stock-dividend-calculator/', '/capital-gains-calculator/'],
    chartRows: 0,
    chartSegments: 0,
    professionalNotice: false,
  },
] as const;

async function expectFiniteResults(page: Page): Promise<void> {
  const text = await page.locator('.tool-workspace').innerText();
  expect(text).not.toMatch(/NaN|Infinity/);
}

async function expectChartTable(page: Page, rows: number): Promise<void> {
  const table = page.locator('.chart-data');
  if (!(await table.evaluate((element) => (element as HTMLDetailsElement).open))) {
    await table.locator('summary').click();
  }
  await expect(table.locator('tbody tr')).toHaveCount(rows);
}

async function resetAndCopy(page: Page, focusSelector: string, expectedPrimary: string, professional = false): Promise<string> {
  await page.locator('[data-tool-reset]').click();
  await expect(page.locator(focusSelector)).toBeFocused();
  await expect(page.locator('[data-result-value="primary-value"]')).toHaveText(expectedPrimary);
  await page.locator('[data-copy-result]').click();
  await expect(page.locator('[data-copy-label]')).toHaveText('Copied!');
  await expect(page.locator('[data-copy-status]')).toHaveText('Calculator result copied to clipboard.');
  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain(expectedPrimary);
  expect(clipboard).toContain('Educational only — not investment advice.');
  if (professional) expect(clipboard).toContain('Not financial advice; consult a professional.');
  return clipboard;
}

test.beforeAll(async () => {
  await mkdir(auditDir, { recursive: true });
});

test.beforeEach(({ page }, testInfo) => {
  monitors.push({ test: testInfo.title, monitor: monitorPage(page) });
});

test('Tool 6 Compound Interest: exact anchors, frequency conversion, zero edges, guards, Reset and Copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('/compound-interest-calculator/');
  const primary = page.locator('[data-result-value="primary-value"]');
  await expect(primary).toHaveText('$20,096.61');
  await expect(page.locator('[data-result-value="total-contributions"]')).toHaveText('$10,000.00');
  await expect(page.locator('[data-result-value="total-interest"]')).toHaveText('$10,096.61');
  await expect(page.locator('[data-series-path]')).toHaveCount(2);
  await expectChartTable(page, 11);
  await expect(page.locator('.chart-data tbody tr').last()).toContainText('$10,000.00');
  await expect(page.locator('.chart-data tbody tr').last()).toContainText('$10,096.61');

  const debounce = await verifyDebouncedInput(page, page.locator('#compound-principal'), '20000', '$40,193.23');
  await page.locator('[data-tool-reset]').click();
  await page.locator('#compound-contribution').fill('500');
  await expect(primary).toHaveText('$106,639.02');
  await expect(page.locator('[data-result-value="total-contributions"]')).toHaveText('$70,000.00');
  await expect(page.locator('[data-result-value="total-interest"]')).toHaveText('$36,639.02');
  await expect(page.locator('[data-result-value="period-contribution"]')).toHaveText('$500.00');

  await page.locator('#compound-frequency').selectOption('quarterly');
  await expect(primary).toHaveText('$105,867.17');
  await expect(page.locator('[data-result-value="period-contribution"]')).toHaveText('$1,500.00');
  await expect(page.locator('[data-result-value="compounding-periods"]')).toHaveText('40');
  await page.locator('#compound-frequency').selectOption('annual');
  await page.locator('#compound-contribution').fill('0');
  await expect(primary).toHaveText('$19,671.51');
  await expect(page.locator('[data-result-value="compounding-periods"]')).toHaveText('10');

  await page.locator('#compound-frequency').selectOption('monthly');
  await page.locator('#compound-contribution').fill('500');
  await page.locator('#compound-rate').fill('0');
  await expect(primary).toHaveText('$70,000.00');
  await expect(page.locator('[data-result-value="total-interest"]')).toHaveText('$0.00');
  await page.locator('#compound-years').fill('0');
  await expect(primary).toHaveText('$10,000.00');
  await expect(page.locator('[data-result-value="total-contributions"]')).toHaveText('$10,000.00');
  await expect(page.locator('.chart-data tbody tr')).toHaveCount(1);

  await page.locator('#compound-principal').fill('-1');
  await expect(page.locator('#compound-principal-error')).toHaveText('Principal cannot be negative.');
  await expect(primary).toHaveText('$10,000.00');
  await page.locator('#compound-principal').fill('');
  await expect(page.locator('#compound-principal-error')).toHaveText('Enter your starting principal (use 0 for none).');
  await expect(page.locator('[data-tool-status]')).toContainText('last valid result');
  await expectFiniteResults(page);

  const clipboard = await resetAndCopy(page, '#compound-principal', '$20,096.61');
  expect(clipboard).toContain('https://yieldtoolkit.com/compound-interest-calculator/');
  evidence.compoundInteraction = {
    debounce,
    monthlyDefault: '$20,096.61',
    monthlyPlus500: { futureValue: '$106,639.02', contributions: '$70,000.00', interest: '$36,639.02' },
    quarterlyPlus500: { futureValue: '$105,867.17', periodDeposit: '$1,500.00' },
    annualDefault: '$19,671.51',
    zeroRate: '$70,000.00',
    zeroYears: '$10,000.00',
    resetAndCopy: true,
  };
});

test('Tool 7 FIRE: exact target/progress/crossing, funded and unreachable edges, guards, Reset and Copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('/fire-calculator/');
  const primary = page.locator('[data-result-value="primary-value"]');
  await expect(primary).toHaveText('$1,000,000.00');
  await expect(page.locator('[data-result-value="progress"]')).toHaveText('10.00%');
  await expect(page.locator('[data-result-value="time-short"]')).toHaveText('14y 3m');
  await expect(page.locator('[data-result-value="time-to-fire"]')).toHaveText('14 years, 3 months');
  await expect(page.locator('[data-result-label="projected-balance"]')).toHaveText('Balance at Month 171');
  await expect(page.locator('[data-result-value="projected-balance"]')).toHaveText('$1,000,499.54');
  await expect(page.locator('[data-result-value="total-saved"]')).toHaveText('$527,500.00');
  await expect(page.locator('[data-result-value="investment-growth"]')).toHaveText('$472,999.54');
  await expect(page.locator('[data-result-value="milestone-line"]')).toHaveText('25% Mo 43 · 50% Mo 97 · 75% Mo 138 · 100% Mo 171');
  await expectChartTable(page, 16);
  await expect(page.locator('.chart-data tbody tr').last()).toContainText('Year 14.25');
  await expect(page.locator('.chart-data tbody tr').last()).toContainText('$1,000,499.54');

  const debounce = await verifyDebouncedInput(page, page.locator('#fire-expenses'), '80000', '$2,000,000.00');
  await page.locator('[data-tool-reset]').click();
  await page.locator('#fire-current').fill('1000000');
  await expect(page.locator('[data-result-value="time-to-fire"]')).toHaveText('0 months — FIRE achieved');
  await expect(page.locator('[data-result-value="time-short"]')).toHaveText('0 months — FIRE achieved');
  await expect(page.locator('[data-result-value="progress"]')).toHaveText('100.00%');
  await expect(page.locator('[data-result-value="milestone-line"]')).toContainText('Every milestone is already funded.');
  await expect(page.locator('.chart-data tbody tr')).toHaveCount(1);

  await page.locator('[data-tool-reset]').click();
  await page.locator('#fire-return').fill('0');
  await expect(page.locator('[data-result-value="time-to-fire"]')).toHaveText('30 years');
  await expect(page.locator('[data-result-value="projected-balance"]')).toHaveText('$1,000,000.00');
  await expect(page.locator('[data-result-value="investment-growth"]')).toHaveText('$0.00');
  await page.locator('#fire-current').fill('0');
  await page.locator('#fire-monthly').fill('0');
  await expect(page.locator('[data-result-value="time-to-fire"]')).toHaveText('Not reached within 100 years');
  await expect(page.locator('[data-result-value="time-short"]')).toHaveText('> 100 years');
  await expect(page.locator('[data-result-value="projected-balance"]')).toHaveText('$0.00');

  await page.locator('[data-tool-reset]').click();
  await page.locator('#fire-expenses').fill('0');
  await expect(page.locator('#fire-expenses-error')).toHaveText('Annual expenses must be greater than 0.');
  await expect(primary).toHaveText('$1,000,000.00');
  await page.locator('#fire-expenses').fill('40000');
  await page.locator('#fire-withdrawal').fill('0');
  await expect(page.locator('#fire-withdrawal-error')).toHaveText('Withdrawal rate must be greater than 0.');
  await expect(page.locator('[data-tool-status]')).toContainText('last valid result');
  await expectFiniteResults(page);

  const clipboard = await resetAndCopy(page, '#fire-expenses', '$1,000,000.00', true);
  expect(clipboard).toContain('14 years, 3 months');
  expect(clipboard).toContain('https://yieldtoolkit.com/fire-calculator/');
  evidence.fireInteraction = {
    debounce,
    default: { target: '$1,000,000.00', progress: '10.00%', crossingMonth: 171, duration: '14 years, 3 months', balance: '$1,000,499.54' },
    milestones: '25% Mo 43 · 50% Mo 97 · 75% Mo 138 · 100% Mo 171',
    alreadyFunded: '0 months — FIRE achieved',
    zeroReturnMonths: 360,
    unreachableCap: 'Not reached within 100 years',
    resetAndCopy: true,
  };
});

test('Tool 8 Safe Withdrawal: 30-row schedule, final balance, depletion, guards, Reset and Copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('/safe-withdrawal-rate-calculator/');
  const primary = page.locator('[data-result-value="primary-value"]');
  await expect(primary).toHaveText('$40,000.00');
  await expect(page.locator('[data-result-value="monthly-income"]')).toHaveText('$3,333.33 / mo');
  await expect(page.locator('[data-result-value="year-2-withdrawal"]')).toHaveText('$41,000.00');
  await expect(page.locator('[data-result-value="final-withdrawal"]')).toHaveText('$81,856.30');
  await expect(page.locator('[data-result-value="final-balance"]')).toHaveText('$2,710,310.63');
  await expect(page.locator('[data-result-value="verdict"]')).toHaveText('Corpus lasts 30 years ✓');
  await expectChartTable(page, 30);
  const rows = page.locator('.chart-data tbody tr');
  await expect(rows.first()).toContainText('Year 1');
  await expect(rows.first()).toContainText('$1,030,000.00');
  await expect(rows.nth(1)).toContainText('$41,000.00');
  await expect(rows.nth(1)).toContainText('$1,061,100.00');
  await expect(rows.last()).toContainText('Year 30');
  await expect(rows.last()).toContainText('$81,856.30');
  await expect(rows.last()).toContainText('$2,710,310.63');

  const debounce = await verifyDebouncedInput(page, page.locator('#swr-corpus'), '2000000', '$80,000.00');
  await expect(page.locator('[data-result-value="monthly-income"]')).toHaveText('$6,666.67 / mo');
  await page.locator('[data-tool-reset]').click();
  await page.locator('#swr-rate').fill('100');
  await expect(primary).toHaveText('$1,000,000.00');
  await expect(page.locator('[data-result-value="verdict"]')).toHaveText('Projected depletion in Year 2');
  await expect(page.locator('[data-result-value="final-balance"]')).toHaveText('$0.00');
  await expect(rows).toHaveCount(30);
  await expect(rows.nth(1)).toContainText('$1,025,000.00');
  await expect(rows.nth(1)).toContainText('$0.00');
  await expect(rows.last()).toContainText('$0.00');

  await page.locator('#swr-rate').fill('0');
  await expect(page.locator('#swr-rate-error')).toHaveText('Withdrawal rate must be greater than 0.');
  await expect(primary).toHaveText('$1,000,000.00');
  await page.locator('[data-tool-reset]').click();
  await page.locator('#swr-return').fill('');
  await expect(page.locator('#swr-return-error')).toHaveText('Enter an assumed annual portfolio return.');
  await page.locator('#swr-return').fill('-100');
  await expect(page.locator('#swr-return-error')).toHaveText('Annual return must be greater than -100%.');
  await page.locator('#swr-return').fill('-5');
  await expect(page.locator('#swr-return-error')).toBeHidden();
  await expect(primary).toHaveText('$40,000.00');
  await expectFiniteResults(page);

  const clipboard = await resetAndCopy(page, '#swr-corpus', '$40,000.00', true);
  expect(clipboard).toContain('Year 30 ending balance: $2,710,310.63');
  expect(clipboard).toContain('https://yieldtoolkit.com/safe-withdrawal-rate-calculator/');
  evidence.safeWithdrawalInteraction = {
    debounce,
    default: { annual: '$40,000.00', monthly: '$3,333.33 / mo', rows: 30, year2: '$41,000.00', finalWithdrawal: '$81,856.30', finalBalance: '$2,710,310.63', verdict: 'Corpus lasts 30 years ✓' },
    hundredPercent: { annual: '$1,000,000.00', verdict: 'Projected depletion in Year 2', finalBalance: '$0.00', rows: 30 },
    invalidReturnAndRateRetainLastValid: true,
    negativeFivePercentStressFinite: true,
    resetAndCopy: true,
  };
});

test('Tool 9 DCA: ordinary-annuity anchors, all frequencies, zero edges, guards, Reset and Copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('/dca-calculator/');
  const primary = page.locator('[data-result-value="primary-value"]');
  await expect(primary).toHaveText('$260,463.33');
  await expect(page.locator('[data-result-value="total-invested"]')).toHaveText('$120,000.00');
  await expect(page.locator('[data-result-value="gains"]')).toHaveText('$140,463.33');
  await expectChartTable(page, 21);
  await expect(page.locator('.chart-data tbody tr').last()).toContainText('$260,463.33');
  await expect(page.locator('.chart-data tbody tr').last()).toContainText('$120,000.00');

  const debounce = await verifyDebouncedInput(page, page.locator('#dca-amount'), '1000', '$520,926.66');
  await page.locator('[data-tool-reset]').click();
  await page.locator('#dca-amount').fill('100');
  await page.locator('#dca-years').fill('10');
  await expect(primary).toHaveText('$17,308.48');
  await expect(page.locator('[data-result-value="total-invested"]')).toHaveText('$12,000.00');
  await expect(page.locator('[data-result-value="gains"]')).toHaveText('$5,308.48');

  await page.locator('[data-tool-reset]').click();
  await page.locator('#dca-frequency').selectOption('weekly');
  await page.locator('#dca-years').fill('1');
  await page.locator('#dca-start').fill('1000');
  await expect(primary).toHaveText('$27,985.32');
  await expect(page.locator('[data-result-value="total-invested"]')).toHaveText('$27,000.00');
  await expect(page.locator('[data-result-value="contribution-count"]')).toHaveText('52');
  await page.locator('#dca-frequency').selectOption('biweekly');
  await page.locator('#dca-start').fill('0');
  await expect(primary).toHaveText('$13,447.07');
  await expect(page.locator('[data-result-value="total-invested"]')).toHaveText('$13,000.00');
  await expect(page.locator('[data-result-value="contribution-count"]')).toHaveText('26');

  await page.locator('#dca-frequency').selectOption('monthly');
  await page.locator('#dca-years').fill('20');
  await page.locator('#dca-start').fill('1000');
  await page.locator('#dca-return').fill('0');
  await expect(primary).toHaveText('$121,000.00');
  await expect(page.locator('[data-result-value="total-invested"]')).toHaveText('$121,000.00');
  await expect(page.locator('[data-result-value="gains"]')).toHaveText('$0.00');
  await page.locator('#dca-years').fill('0');
  await expect(primary).toHaveText('$1,000.00');
  await expect(page.locator('[data-result-value="total-invested"]')).toHaveText('$1,000.00');
  await expect(page.locator('.chart-data tbody tr')).toHaveCount(1);

  await page.locator('#dca-amount').fill('-500');
  await expect(page.locator('#dca-amount-error')).toHaveText('Periodic investment cannot be negative.');
  await expect(primary).toHaveText('$1,000.00');
  await page.locator('#dca-amount').fill('500');
  await page.locator('#dca-return').fill('');
  await expect(page.locator('#dca-return-error')).toHaveText('Enter an expected annual return (use 0 for none).');
  await expectFiniteResults(page);

  const clipboard = await resetAndCopy(page, '#dca-amount', '$260,463.33');
  expect(clipboard).toContain('Total invested: $120,000.00');
  expect(clipboard).toContain('https://yieldtoolkit.com/dca-calculator/');
  evidence.dcaInteraction = {
    debounce,
    default: { value: '$260,463.33', invested: '$120,000.00', gains: '$140,463.33' },
    hundredMonthlyTenYears: { value: '$17,308.48', invested: '$12,000.00' },
    weeklyOneYearPlus1000: { value: '$27,985.32', invested: '$27,000.00', deposits: 52 },
    biweeklyOneYear: { value: '$13,447.07', invested: '$13,000.00', deposits: 26 },
    zeroReturn: '$121,000.00',
    zeroYears: '$1,000.00',
    resetAndCopy: true,
  };
});

test('Tool 10 Average Cost: dynamic lots, exact basis/gain, non-contiguous keys, guards, Reset and Copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'], { origin });
  await page.goto('/average-cost-calculator/');
  const primary = page.locator('[data-result-value="primary-value"]');
  await expect(primary).toHaveText('$53.3333');
  await expect(page.locator('[data-result-value="total-shares"]')).toHaveText('15');
  await expect(page.locator('[data-result-value="total-cost"]')).toHaveText('$800.00');
  await expect(page.locator('[data-result-value="average-rounded"]')).toHaveText('$53.33');
  await expect(page.locator('[data-result-value="current-value"]')).toHaveText('$825.00');
  await expect(page.locator('[data-result-value="unrealized-gain"]')).toHaveText('$25.00');
  await expect(page.locator('[data-result-value="gain-percent"]')).toHaveText('3.13%');
  await expect(page.locator('.example-ledger')).toContainText('3.125%');

  const debounce = await verifyDebouncedInput(page, page.locator('#lot-shares-0'), '20', '$52.0000');
  await page.locator('[data-tool-reset]').click();
  await page.getByRole('button', { name: 'Remove purchase 2' }).click();
  await page.locator('#lot-shares-0').fill('7');
  await page.locator('#lot-price-0').fill('40');
  await page.locator('#average-current-price').fill('');
  await expect(primary).toHaveText('$40.0000');
  await expect(page.locator('[data-result-value="average-rounded"]')).toHaveText('$40.00');
  await expect(page.locator('[data-result-value="total-cost"]')).toHaveText('$280.00');
  await expect(page.locator('[data-remove-lot]')).toBeDisabled();
  for (const key of ['current-price', 'current-value', 'unrealized-gain', 'gain-percent']) {
    await expect(page.locator(`[data-result-row="${key}"]`)).toBeHidden();
  }
  await page.locator('#lot-shares-0').fill('0');
  await expect(page.locator('#lot-shares-0-error')).toHaveText('Shares must be greater than 0.');
  await expect(primary).toHaveText('$40.0000');
  await page.locator('#lot-shares-0').fill('-2');
  await expect(page.locator('#lot-shares-0-error')).toHaveText('Shares must be greater than 0.');
  await expectFiniteResults(page);

  await page.locator('[data-tool-reset]').click();
  await page.locator('[data-add-lot]').click();
  await expect(page.locator('[data-lot-row]')).toHaveCount(3);
  await expect(page.locator('#lot-shares-2')).toBeFocused();
  await expect(page.locator('#lot-shares-2-error')).toHaveText('Enter the shares bought in this row.');
  await expect(page.locator('#lot-price-2-error')).toHaveText('Enter the purchase price per share.');
  await expect(page.locator('[data-lot-status]')).toHaveText('Purchase 3 added. Enter shares and purchase price.');
  await page.locator('#lot-shares-2').fill('7');
  await page.locator('#lot-price-2').fill('40');
  await expect(primary).toHaveText('$49.0909');
  await expect(page.locator('[data-result-value="total-shares"]')).toHaveText('22');
  await expect(page.locator('[data-result-value="total-cost"]')).toHaveText('$1,080.00');
  await page.screenshot({ path: path.join(auditDir, 'average-cost-three-lots-1440-light.jpg'), fullPage: true, type: 'jpeg', quality: 86 });

  await page.getByRole('button', { name: 'Remove purchase 2' }).click();
  await expect(page.locator('[data-lot-row]')).toHaveCount(2);
  expect(await page.locator('[data-lot-row]').evaluateAll((items) => items.map((item) => item.getAttribute('data-lot-index')))).toEqual(['0', '2']);
  await expect(primary).toHaveText('$45.8824');
  await expect(page.locator('[data-result-value="total-shares"]')).toHaveText('17');
  await expect(page.locator('[data-result-value="total-cost"]')).toHaveText('$780.00');

  await page.locator('[data-add-lot]').click();
  await page.locator('#lot-shares-3').fill('5');
  await page.locator('#lot-price-3').fill('60');
  await expect(primary).toHaveText('$49.0909');
  expect(await page.locator('[data-lot-row]').evaluateAll((items) => items.map((item) => item.getAttribute('data-lot-index')))).toEqual(['0', '2', '3']);
  await page.getByRole('button', { name: 'Remove purchase 2' }).click();
  await expect(primary).toHaveText('$53.3333');
  expect(await page.locator('[data-lot-row]').evaluateAll((items) => items.map((item) => item.getAttribute('data-lot-index')))).toEqual(['0', '3']);

  await page.locator('#average-current-price').fill('50');
  await expect(page.locator('[data-result-label="unrealized-gain"]')).toHaveText('Unrealized loss');
  await expect(page.locator('[data-result-value="unrealized-gain"]')).toHaveText('-$50.00');
  await expect(page.locator('[data-result-value="gain-percent"]')).toHaveText('-6.25%');

  const clipboard = await resetAndCopy(page, '#lot-shares-0', '$53.3333');
  await expect(page.locator('[data-lot-row]')).toHaveCount(2);
  expect(clipboard).toContain('Lot 1: 10 shares @ $50.00 = $500.00');
  expect(clipboard).toContain('Lot 2: 5 shares @ $60.00 = $300.00');
  expect(clipboard).toContain('$53.3333 (rounded: $53.33)');
  expect(clipboard).toContain('https://yieldtoolkit.com/average-cost-calculator/');
  evidence.averageCostInteraction = {
    debounce,
    default: { shares: 15, cost: '$800.00', average4: '$53.3333', average2: '$53.33', value: '$825.00', gain: '$25.00', exactGainPercent: 3.125, displayedGainPercent: '3.13%' },
    singleLotBlankPrice: { average4: '$40.0000', marketRowsHidden: true },
    threeLots: { keys: ['0', '1', '2'], shares: 22, cost: '$1,080.00', average: '$49.0909' },
    nonContiguousAfterRemoval: { keys: ['0', '2'], shares: 17, cost: '$780.00', average: '$45.8824' },
    nonContiguousDefaultEquivalent: { keys: ['0', '3'], average: '$53.3333' },
    lossAt50: { loss: '-$50.00', percent: '-6.25%' },
    resetAndCopy: true,
  };
});

test('all five tools use the shared selection-based Copy fallback and remove its temporary textarea', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Navigator.prototype, 'clipboard', { configurable: true, get: () => undefined });
    (document as Document & { execCommand?: (command: string) => boolean }).execCommand = (command) => {
      if (command !== 'copy') return false;
      const textarea = document.querySelector('textarea');
      document.documentElement.dataset.fallbackCopy = textarea?.value ?? '';
      return Boolean(textarea?.value);
    };
  });
  const fallbackEvidence: Array<Record<string, unknown>> = [];
  for (const config of pages) {
    await page.goto(config.path);
    await page.locator('[data-copy-result]').click();
    await expect(page.locator('[data-copy-label]')).toHaveText('Copied!');
    await expect(page.locator('[data-copy-status]')).toHaveText('Calculator result copied to clipboard.');
    await expect(page.locator('textarea')).toHaveCount(0);
    const copied = await page.locator('html').getAttribute('data-fallback-copy');
    expect(copied).toContain(config.primary);
    expect(copied).toContain('Educational only — not investment advice.');
    if (config.professionalNotice) expect(copied).toContain('Not financial advice; consult a professional.');
    fallbackEvidence.push({ route: config.path, copiedPrimary: config.primary, temporaryTextareaRemoved: true });
  }
  evidence.clipboardFallback = fallbackEvidence;
});

test('SSR content, formula examples, reciprocal clusters, sixteen-tool sitemap, and FAQ schema', async ({ page }) => {
  test.setTimeout(180_000);
  const contentEvidence: Array<Record<string, unknown>> = [];
  const graph: Record<string, string[]> = {
    '/schd-dividend-calculator/': ['/drip-calculator/', '/dividend-growth-calculator/', '/dividend-calculator/'],
    '/drip-calculator/': ['/schd-dividend-calculator/', '/dividend-growth-calculator/', '/dividend-calculator/'],
    '/monthly-dividend-income-calculator/': ['/portfolio-dividend-yield-calculator/', '/single-stock-dividend-calculator/', '/dividend-nest-egg-calculator/', '/dividend-calculator/'],
    '/portfolio-dividend-yield-calculator/': ['/monthly-dividend-income-calculator/', '/single-stock-dividend-calculator/', '/dividend-calculator/'],
    '/single-stock-dividend-calculator/': ['/monthly-dividend-income-calculator/', '/portfolio-dividend-yield-calculator/', '/average-cost-calculator/', '/capital-gains-calculator/', '/dividend-calculator/'],
    '/compound-interest-calculator/': ['/dca-calculator/', '/real-return-calculator/'],
    '/dca-calculator/': ['/compound-interest-calculator/', '/real-return-calculator/'],
    '/fire-calculator/': ['/safe-withdrawal-rate-calculator/', '/401k-calculator/', '/dividend-nest-egg-calculator/'],
    '/safe-withdrawal-rate-calculator/': ['/fire-calculator/', '/401k-calculator/'],
    '/average-cost-calculator/': ['/single-stock-dividend-calculator/', '/capital-gains-calculator/'],
    '/dividend-nest-egg-calculator/': ['/monthly-dividend-income-calculator/', '/fire-calculator/', '/dividend-growth-calculator/'],
    '/401k-calculator/': ['/fire-calculator/', '/safe-withdrawal-rate-calculator/'],
    '/real-return-calculator/': ['/compound-interest-calculator/', '/dca-calculator/'],
    '/dividend-growth-calculator/': ['/schd-dividend-calculator/', '/dividend-nest-egg-calculator/', '/drip-calculator/', '/dividend-calculator/'],
    '/capital-gains-calculator/': ['/single-stock-dividend-calculator/', '/average-cost-calculator/'],
    '/dividend-calculator/': ['/dividend-growth-calculator/', '/drip-calculator/', '/single-stock-dividend-calculator/'],
  };

  await page.goto('/');
  await expect(page.locator('.tool-index__item')).toHaveCount(16);
  await expect(page.locator('.tool-index__entry[href]')).toHaveCount(16);
  await expect(page.locator('.remaining-tools li')).toHaveCount(0);
  await expect(page.locator('#featured-tools')).toContainText('16 live');
  await expect(page.locator('#featured-tools')).toContainText('All 16 calculators are ready to use.');
  const homeHrefs = await page.locator('.tool-index__entry[href]').evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
  expect(homeHrefs.sort()).toEqual(Object.keys(graph).sort());

  for (const config of pages) {
    const response = await page.request.get(`${origin}${config.path}`);
    expect(response.status()).toBe(200);
    const ssr = await response.text();
    expect(ssr).toContain(`<title>${config.title}</title>`);
    expect(ssr).toContain(config.primary);
    expect(ssr).toContain('<!-- data last updated Dec 2026 -->');
    expect(ssr).toContain('application/ld+json');
    expect((ssr.match(/data-series-path=/g) ?? []).length).toBe(config.chartRows > 0 ? 2 : 0);

    await page.goto(config.path);
    await expect(page).toHaveTitle(config.title);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(config.h1);
    await expect(page.locator('[data-result-value="primary-value"]')).toHaveText(config.primary);
    const words = await page.locator('[data-tool-article]').evaluate((article) =>
      (article.textContent ?? '').trim().split(/\s+/).filter(Boolean).length,
    );
    expect(words).toBeGreaterThanOrEqual(400);
    expect(words).toBeLessThanOrEqual(800);
    await expect(page.locator('.faq-item')).toHaveCount(5);
    await expect(page.locator('details.faq-item > summary')).toHaveCount(5);
    await expect(page.locator('.formula-block code').first()).toBeVisible();
    await expect(page.locator('.example-ledger')).toContainText(config.example);
    await expect(page.locator('[data-tool-article]')).toContainText(config.articleAnchor);
    await expect(page.locator('.article-disclaimer')).toContainText('Educational only — not investment advice');
    if (config.professionalNotice) {
      await expect(page.locator('.article-disclaimer')).toContainText('Not financial advice; consult a professional');
    } else {
      await expect(page.locator('.article-disclaimer')).not.toContainText('Not financial advice; consult a professional');
    }
    await expect(page.locator('[data-tool-article] a[href="/"]')).toHaveCount(1);
    const related = await page.locator('.related-tools a').evaluateAll((links) => links.map((link) => link.getAttribute('href')!));
    expect(related).toEqual([...config.related]);
    for (const href of related) {
      expect(graph[href]).toContain(config.path);
      expect((await page.request.get(`${origin}${href}`)).status()).toBe(200);
    }
    contentEvidence.push({ route: config.path, title: config.title, h1: config.h1, ssrPrimary: config.primary, words, faqs: 5, professionalNotice: config.professionalNotice, related });
  }

  for (const [from, to] of [
    ['/compound-interest-calculator/', '/dca-calculator/'],
    ['/fire-calculator/', '/safe-withdrawal-rate-calculator/'],
    ['/average-cost-calculator/', '/single-stock-dividend-calculator/'],
  ] as const) {
    await page.goto(from);
    await Promise.all([page.waitForURL(`**${to}`), page.locator(`.related-tools a[href="${to}"]`).click()]);
    await Promise.all([page.waitForURL(`**${from}`), page.locator(`.related-tools a[href="${from}"]`).click()]);
  }

  const liveTools = tools.filter(isToolLive);
  const sitemap = await (await page.request.get(`${origin}/sitemap.xml`)).text();
  const sitemapUrls = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => new URL(match[1]!).pathname);
  const contentRoutes = ['/about/','/contact/','/privacy-policy/','/terms-disclaimer/','/faq/','/guides/dividend-calculators-how-to/','/guides/schd-dividend-investing-basics/'];
  expect(sitemapUrls.sort()).toEqual(['/', ...liveTools.map((tool) => tool.href), ...contentRoutes].sort());
  expect(tools.filter((item) => !isToolLive(item))).toHaveLength(0);
  for (const route of contentRoutes) expect((await page.request.get(`${origin}${route}`)).status()).toBe(200);
  evidence.contentAndCluster = {
    pages: contentEvidence,
    graph,
    homepageFeaturedLiveLinks: homeHrefs,
    homepageComingSoon: 0,
    sitemapUrls,
    contentRoutes: contentRoutes.map((route) => ({ route, httpStatus: 200 })),
  };
});

test('all five tools: 320 / 768 / 1440 in light and dark have clean layouts and 30 responsive captures', async ({ page }) => {
  test.setTimeout(600_000);
  const results: Array<Record<string, unknown>> = [];
  for (const config of pages) {
    for (const theme of ['light', 'dark'] as const) {
      for (const width of [320, 768, 1440]) {
        await page.setViewportSize({ width, height: 1000 });
        await page.goto(config.path);
        await applyThemeAndReload(page, theme);
        await page.evaluate(() => document.fonts.ready);
        await page.screenshot({
          path: path.join(auditDir, `${config.id}-${width}-${theme}-full.jpg`),
          fullPage: true,
          type: 'jpeg',
          quality: 84,
        });

        const initial = await layoutAudit(page);
        expect(initial.horizontalOverflow).toBe(false);
        expect(initial.overflowElements).toEqual([]);
        expect(initial.undersizedTargets).toEqual([]);
        let curveContrasts: number[] = [];

        if (config.chartRows > 0) {
          const chart = page.locator('[data-growth-chart]');
          const curveData = await chart.evaluate((element) => {
            const paths = Array.from(element.querySelectorAll<SVGPathElement>('[data-series-path]'));
            return {
              d: paths.map((item) => item.getAttribute('d') ?? ''),
              strokes: paths.map((item) => getComputedStyle(item).stroke),
              background: getComputedStyle(element).backgroundColor,
            };
          });
          expect(curveData.d).toHaveLength(2);
          expect(curveData.d[0]).not.toBe(curveData.d[1]);
          curveData.d.forEach((d) => {
            expect(d).not.toMatch(/NaN|Infinity/);
            expect(d.match(/L/g)).toHaveLength(config.chartSegments);
          });
          curveContrasts = curveData.strokes.map((stroke) => contrastRatio(stroke, curveData.background));
          curveContrasts.forEach((ratio) => expect(ratio).toBeGreaterThanOrEqual(3));
          if (width !== 768) {
            await chart.screenshot({ path: path.join(auditDir, `${config.id}-chart-${width}-${theme}.png`) });
          }
          await chart.locator('.chart-data summary').click();
          await expect(chart.locator('tbody tr')).toHaveCount(config.chartRows);
          if (config.id === 'safe-withdrawal' && width === 1440) {
            await chart.locator('.chart-data').screenshot({ path: path.join(auditDir, `safe-withdrawal-table-1440-${theme}.png`) });
          }
        }

        await page.locator('.faq-item').evaluateAll((items) => items.forEach((item) => { (item as HTMLDetailsElement).open = true; }));
        const expanded = await layoutAudit(page);
        expect(expanded.horizontalOverflow).toBe(false);
        expect(expanded.overflowElements).toEqual([]);
        expect(expanded.undersizedTargets).toEqual([]);
        results.push({
          route: config.path,
          width,
          theme,
          screenshot: `${config.id}-${width}-${theme}-full.jpg`,
          ...initial,
          expandedOverflow: expanded.horizontalOverflow,
          curveContrasts: curveContrasts.map((ratio) => Math.round(ratio * 100) / 100),
        });
      }
    }
  }
  evidence.responsive = results;
});

test('axe WCAG A/AA passes all five tools in both themes, expanded tables/FAQs, and validation states', async ({ page }, testInfo) => {
  test.setTimeout(600_000);
  const scans: Array<Record<string, unknown>> = [];
  const invalidInputs: Record<string, { selector: string; value: string }> = {
    'compound-interest': { selector: '#compound-principal', value: '-1' },
    fire: { selector: '#fire-withdrawal', value: '0' },
    'safe-withdrawal': { selector: '#swr-return', value: '-100' },
    dca: { selector: '#dca-amount', value: '-500' },
    'average-cost': { selector: '#lot-shares-0', value: '0' },
  };
  let currentTheme: 'light' | 'dark' | null = null;
  monitors.push({ test: testInfo.title, monitor: monitorPage(page) });

  const openPage = async (route: string, width: number, theme: 'light' | 'dark') => {
    await page.setViewportSize({ width, height: 1000 });
    if (!page.url().endsWith(route)) {
      await page.goto(`${origin}${route}`);
      await page.waitForLoadState('networkidle');
      await expect(page.locator('[data-calculator]')).toHaveAttribute('data-hydrated', 'true');
      await page.evaluate(() => document.fonts.ready);
      currentTheme = await page.locator('html').getAttribute('data-theme') as 'light' | 'dark';
    }
    if (currentTheme !== theme) {
      await page.getByRole('button', { name: theme === 'dark' ? 'Switch to dark theme' : 'Switch to light theme' }).click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      currentTheme = theme;
    }
  };

  for (const config of pages) {
    for (const width of [320, 1440]) {
      for (const theme of ['light', 'dark'] as const) {
        await openPage(config.path, width, theme);
        await page.locator('.faq-item, .chart-data').evaluateAll((items) => items.forEach((item) => { (item as HTMLDetailsElement).open = true; }));
        const result = await new AxeBuilder({ page }).withTags(axeTags).analyze();
        const violations = result.violations.map((item) => ({ id: item.id, impact: item.impact, targets: item.nodes.map((node) => node.target) }));
        expect(violations).toEqual([]);
        scans.push({ route: config.path, width, theme, state: 'expanded', violations, passedRules: result.passes.length });
      }
    }

    await openPage(config.path, 320, 'dark');
    await page.setViewportSize({ width: 320, height: 900 });
    const invalid = invalidInputs[config.id]!;
    await page.locator(invalid.selector).fill(invalid.value);
    await expect(page.locator('[data-tool-status]')).toBeVisible();
    const errorState = await new AxeBuilder({ page }).withTags(axeTags).analyze();
    const violations = errorState.violations.map((item) => ({ id: item.id, impact: item.impact, targets: item.nodes.map((node) => node.target) }));
    expect(violations).toEqual([]);
    await page.locator(`[data-field-name="${(await page.locator(invalid.selector).getAttribute('name'))!}"]`).screenshot({
      path: path.join(auditDir, `${config.id}-validation-320.png`),
    });
    scans.push({ route: config.path, width: 320, theme: 'dark', state: 'validation', violations, passedRules: errorState.passes.length });

    if (config.id === 'average-cost') {
      await page.locator('[data-tool-reset]').click();
      await page.locator('[data-add-lot]').click();
      await expect(page.locator('#lot-shares-2-error')).toBeVisible();
      const dynamicState = await new AxeBuilder({ page }).withTags(axeTags).analyze();
      const dynamicViolations = dynamicState.violations.map((item) => ({ id: item.id, impact: item.impact, targets: item.nodes.map((node) => node.target) }));
      expect(dynamicViolations).toEqual([]);
      await page.locator('[data-purchase-lots]').screenshot({ path: path.join(auditDir, 'average-cost-dynamic-validation-320.png') });
      scans.push({ route: config.path, width: 320, theme: 'dark', state: 'dynamic-blank-row', violations: dynamicViolations, passedRules: dynamicState.passes.length });
    }
  }
  evidence.axe = scans;
});

test.afterAll(async () => {
  const network = {
    monitoredTests: monitors.length,
    externalRequests: monitors.flatMap((entry) => entry.monitor.externalRequests.map((item) => `${entry.test}: ${item}`)),
    consoleProblems: monitors.flatMap((entry) => entry.monitor.consoleProblems.map((item) => `${entry.test}: ${item}`)),
    failedRequests: monitors.flatMap((entry) => entry.monitor.failedRequests.map((item) => `${entry.test}: ${item}`)),
  };
  expect(network.externalRequests).toEqual([]);
  expect(network.consoleProblems).toEqual([]);
  expect(network.failedRequests).toEqual([]);
  evidence.network = network;
  await writeFile(path.join(auditDir, 'tools-6-10-browser-evidence.json'), `${JSON.stringify(evidence, null, 2)}\n`);
});
