import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

let systemDark = false;
const storage = new Map<string, string>();

async function loadUseTheme() {
  vi.resetModules();
  const module = await import('./useTheme');
  return module.useTheme;
}

function flush(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

describe('useTheme', () => {
  beforeEach(() => {
    systemDark = false;
    storage.clear();
    delete document.documentElement.dataset.theme;
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
      removeItem: (key: string) => void storage.delete(key),
      clear: () => storage.clear(),
    });
    vi.stubGlobal('matchMedia', () => ({
      matches: systemDark,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('system использует prefers-color-scheme', async () => {
    systemDark = true;
    const useTheme = await loadUseTheme();

    const theme = useTheme();

    expect(theme.preference.value).toBe('system');
    expect(theme.resolved.value).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('сохранённый выбор важнее системной темы', async () => {
    systemDark = true;
    localStorage.setItem('pigeon-theme', 'light');
    const useTheme = await loadUseTheme();

    expect(useTheme().resolved.value).toBe('light');
  });

  it('toggle меняет тему и сохраняет выбор', async () => {
    const useTheme = await loadUseTheme();
    const theme = useTheme();

    theme.toggle();
    await flush();

    expect(theme.resolved.value).toBe('dark');
    expect(localStorage.getItem('pigeon-theme')).toBe('dark');
    expect(document.documentElement.dataset.theme).toBe('dark');

    theme.toggle();
    await flush();

    expect(theme.resolved.value).toBe('light');
    expect(localStorage.getItem('pigeon-theme')).toBe('light');
  });

  it('setPreference(system) возвращает управление системе', async () => {
    localStorage.setItem('pigeon-theme', 'dark');
    const useTheme = await loadUseTheme();
    const theme = useTheme();

    theme.setPreference('system');
    await flush();

    expect(theme.resolved.value).toBe('light');
    expect(localStorage.getItem('pigeon-theme')).toBe('system');
  });
});
