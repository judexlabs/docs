export type ThemePreference = 'system' | 'light' | 'dark';

export const THEME_STORAGE_KEY = 'judex-docs-theme';

export function readThemePreference(storage: Pick<Storage, 'getItem'> | null) {
  if (storage === null) {
    return 'system' satisfies ThemePreference;
  }

  try {
    const raw = storage.getItem(THEME_STORAGE_KEY);

    if (raw === 'light' || raw === 'dark') {
      return raw satisfies ThemePreference;
    }
  } catch {
    return 'system' satisfies ThemePreference;
  }

  return 'system' satisfies ThemePreference;
}

export function writeThemePreference(
  pref: ThemePreference,
  storage: Pick<Storage, 'setItem' | 'removeItem'> | null,
) {
  if (storage === null) {
    return;
  }

  try {
    if (pref === 'system') {
      storage.removeItem(THEME_STORAGE_KEY);
    } else {
      storage.setItem(THEME_STORAGE_KEY, pref);
    }
  } catch {
    return;
  }
}

export function resolveMetaColorScheme(pref: ThemePreference) {
  if (pref === 'light') {
    return 'light' satisfies 'light dark' | 'light' | 'dark';
  }

  if (pref === 'dark') {
    return 'dark' satisfies 'light dark' | 'light' | 'dark';
  }

  return 'light dark' satisfies 'light dark' | 'light' | 'dark';
}
