import { computed, readonly, shallowRef, watch } from 'vue';

export type ThemePreference = 'light' | 'dark' | 'system';
export type ResolvedTheme = 'light' | 'dark';

const STORAGE_KEY = 'pigeon-theme';
const DARK_QUERY = '(prefers-color-scheme: dark)';

function readPreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : 'system';
  } catch {
    return 'system';
  }
}

function darkMediaQuery(): MediaQueryList | null {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return null;
  return window.matchMedia(DARK_QUERY);
}

const media = darkMediaQuery();
const preference = shallowRef<ThemePreference>(readPreference());
const systemDark = shallowRef(media?.matches ?? false);

const resolved = computed<ResolvedTheme>(() => {
  if (preference.value === 'system') return systemDark.value ? 'dark' : 'light';
  return preference.value;
});

if (media) {
  const onChange = (event: MediaQueryListEvent): void => {
    systemDark.value = event.matches;
  };
  if (typeof media.addEventListener === 'function') media.addEventListener('change', onChange);
}

watch(
  resolved,
  (value) => {
    document.documentElement.dataset.theme = value;
  },
  { immediate: true },
);

watch(preference, (value) => {
  try {
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    // Приватный режим браузера может запретить запись — тема продолжает работать в памяти.
  }
});

/** Единственный источник правды о теме: выбор пользователя плюс системная настройка. */
export function useTheme() {
  function setPreference(value: ThemePreference): void {
    preference.value = value;
  }

  function toggle(): void {
    setPreference(resolved.value === 'dark' ? 'light' : 'dark');
  }

  return {
    preference: readonly(preference),
    resolved: readonly(resolved),
    isDark: computed(() => resolved.value === 'dark'),
    setPreference,
    toggle,
  };
}
