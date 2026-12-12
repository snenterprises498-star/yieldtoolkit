const THEME_KEY = 'yieldtoolkit-theme';
type Theme = 'light' | 'dark';

function isTheme(value: string | null): value is Theme {
  return value === 'light' || value === 'dark';
}

function storedTheme(): Theme | null {
  try {
    const value = window.localStorage.getItem(THEME_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
}

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light';
}

function syncControls(theme: Theme): void {
  const isDark = theme === 'dark';
  const nextThemeLabel = isDark ? 'Switch to light theme' : 'Switch to dark theme';

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    button.setAttribute('aria-pressed', String(isDark));
    button.setAttribute('aria-label', nextThemeLabel);
    button.setAttribute('title', nextThemeLabel);
  });

  document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]').forEach((meta) => {
    meta.content = isDark ? '#0f1512' : '#f6f7f2';
  });
}

function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  syncControls(theme);
}

function initializeThemeControls(): void {
  syncControls(currentTheme());

  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    if (button.dataset.themeReady === 'true') return;
    button.dataset.themeReady = 'true';

    button.addEventListener('click', () => {
      const nextTheme: Theme = currentTheme() === 'dark' ? 'light' : 'dark';
      applyTheme(nextTheme);
      try {
        window.localStorage.setItem(THEME_KEY, nextTheme);
      } catch {
        // The selected theme still applies when storage is unavailable.
      }
    });
  });
}

initializeThemeControls();

const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
systemTheme.addEventListener('change', (event) => {
  if (storedTheme() === null) {
    applyTheme(event.matches ? 'dark' : 'light');
  }
});

document.addEventListener('astro:after-swap', initializeThemeControls);
