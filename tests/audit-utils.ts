import { expect, type Locator, type Page } from '@playwright/test';

const origin = 'http://127.0.0.1:4321';

export interface PageMonitor {
  externalRequests: string[];
  consoleProblems: string[];
  failedRequests: string[];
}

export function monitorPage(page: Page): PageMonitor {
  const monitor: PageMonitor = { externalRequests: [], consoleProblems: [], failedRequests: [] };
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith(origin) && !url.startsWith('data:') && !url.startsWith('blob:')) {
      monitor.externalRequests.push(url);
    }
  });
  page.on('pageerror', (error) => monitor.consoleProblems.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      monitor.consoleProblems.push(`${message.type()}: ${message.text()}`);
    }
  });
  page.on('requestfailed', (request) => {
    const failure = request.failure()?.errorText ?? 'unknown';
    // Chromium emits ERR_ABORTED for resources cancelled by an expected page navigation.
    if (failure !== 'net::ERR_ABORTED') monitor.failedRequests.push(`${request.url()} (${failure})`);
  });
  return monitor;
}

async function waitForToolHydration(page: Page): Promise<void> {
  const calculator = page.locator('[data-calculator]');
  if (await calculator.count()) {
    await expect(calculator).toHaveAttribute('data-hydrated', 'true', { timeout: 10_000 });
  }
}

export async function applyThemeAndReload(page: Page, theme: 'light' | 'dark'): Promise<void> {
  await page.waitForLoadState('networkidle');
  await waitForToolHydration(page);
  await page.evaluate((selected) => localStorage.setItem('yieldtoolkit-theme', selected), theme);
  await page.reload();
  await page.waitForLoadState('networkidle');
  await waitForToolHydration(page);
}

export async function verifyDebouncedInput(
  page: Page,
  input: Locator,
  value: string,
  expectedPrimary: string,
): Promise<{ before: string; immediate: string; after: string; waitMs: number }> {
  const primary = page.locator('[data-result-value="primary-value"]');
  const before = (await primary.textContent()) ?? '';
  const immediate = await input.evaluate((element, nextValue) => {
    const field = element as HTMLInputElement;
    field.value = nextValue;
    field.dispatchEvent(new Event('input', { bubbles: true }));
    return document.querySelector('[data-result-value="primary-value"]')?.textContent ?? '';
  }, value);
  expect(immediate).toBe(before);
  expect(await page.locator('[data-calculator]').getAttribute('aria-busy')).toBe('true');
  const start = Date.now();
  await expect(primary).toHaveText(expectedPrimary, { timeout: 2_000 });
  return { before, immediate, after: expectedPrimary, waitMs: Date.now() - start };
}

export async function layoutAudit(page: Page) {
  return page.evaluate(() => {
    const width = window.innerWidth;
    const overflowElements = Array.from(document.body.querySelectorAll<HTMLElement>('*'))
      .filter((element) => {
        if (element.closest('.skip-link, svg, .chart-data__scroll')) return false;
        if (element.closest('details:not([open])') && !element.matches('summary')) return false;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) return false;
        return rect.left < -1 || rect.right > width + 1;
      })
      .map((element) => ({ tag: element.tagName, className: String(element.className), text: element.textContent?.trim().slice(0, 60) }));

    const undersizedTargets = Array.from(document.querySelectorAll<HTMLElement>('a, button, summary, input, select, [tabindex="0"]'))
      .filter((element) => {
        if (element.classList.contains('skip-link') || (element instanceof HTMLInputElement && element.disabled) || (element instanceof HTMLSelectElement && element.disabled) || (element instanceof HTMLButtonElement && element.disabled)) return false;
        if (element.closest('details:not([open])') && !element.matches('summary')) return false;
        const style = getComputedStyle(element);
        const rect = element.getBoundingClientRect();
        if (style.display === 'none' || style.visibility === 'hidden' || rect.width === 0 || rect.height === 0) return false;
        return rect.width < 43.5 || rect.height < 43.5;
      })
      .map((element) => ({
        label: element.getAttribute('aria-label') ?? element.textContent?.trim().replace(/\s+/g, ' ').slice(0, 60),
        id: element.id,
        width: Math.round(element.getBoundingClientRect().width * 100) / 100,
        height: Math.round(element.getBoundingClientRect().height * 100) / 100,
      }));

    return {
      viewportWidth: width,
      documentScrollWidth: document.documentElement.scrollWidth,
      horizontalOverflow: document.documentElement.scrollWidth > width,
      overflowElements,
      undersizedTargets,
    };
  });
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

export function contrastRatio(foreground: string, background: string): number {
  const parse = (color: string) => (color.match(/[\d.]+/g) ?? []).slice(0, 3).map(Number);
  const luminance = (rgb: number[]) =>
    0.2126 * channelLuminance(rgb[0]!) + 0.7152 * channelLuminance(rgb[1]!) + 0.0722 * channelLuminance(rgb[2]!);
  const [high, low] = [luminance(parse(foreground)), luminance(parse(background))].sort((a, b) => b - a);
  return (high! + 0.05) / (low! + 0.05);
}
