import '@hamur/ui-web/menu';
import {
  THEME_STORAGE_KEY,
  readThemePreference,
  resolveMetaColorScheme,
  writeThemePreference,
  type ThemePreference,
} from '../lib/theme-state';

interface MenuRadioGroupElement extends HTMLElement {
  value?: string;
  onValueChange?: (value: unknown) => void;
}

interface MenuRadioItemElement extends HTMLElement {
  value?: string;
  closeOnClick?: boolean;
}

function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'light' || value === 'dark' || value === 'system';
}

function getStorage() {
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

function applyTheme(pref: ThemePreference, groups: readonly MenuRadioGroupElement[]) {
  const root = document.documentElement;

  if (pref === 'light' || pref === 'dark') {
    root.dataset.theme = pref;
  } else {
    delete root.dataset.theme;
  }

  const meta = document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');

  if (meta !== null) {
    meta.setAttribute('content', resolveMetaColorScheme(pref));
  }

  const triggers = document.querySelectorAll<HTMLButtonElement>('[data-theme-trigger]');

  for (const trigger of triggers) {
    trigger.dataset.themeMode = pref;
  }

  for (const group of groups) {
    if (group.value !== pref) {
      group.value = pref;
    }
  }
}

function initThemeController() {
  const groups = Array.from(
    document.querySelectorAll<MenuRadioGroupElement>('[data-theme-radio-group]'),
  );

  const items = document.querySelectorAll<MenuRadioItemElement>('[data-theme-value]');

  for (const item of items) {
    const value = item.dataset.themeValue;

    if (isThemePreference(value)) {
      item.value = value;

      item.closeOnClick = true;
    }
  }

  const initial = readThemePreference(getStorage());

  applyTheme(initial, groups);

  let syncing = false;

  for (const group of groups) {
    group.onValueChange = (nextValue) => {
      if (syncing || !isThemePreference(nextValue)) {
        return;
      }

      syncing = true;

      try {
        writeThemePreference(nextValue, getStorage());

        applyTheme(nextValue, groups);
      } finally {
        syncing = false;
      }
    };
  }

  window.addEventListener('storage', (event) => {
    if (event.key !== THEME_STORAGE_KEY && event.key !== null) {
      return;
    }

    syncing = true;

    try {
      applyTheme(readThemePreference(getStorage()), groups);
    } finally {
      syncing = false;
    }
  });
}

initThemeController();
